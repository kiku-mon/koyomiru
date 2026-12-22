/* こよみる 試し：ブラウザで Open JTalk（東北大の声）を動かすための入口 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <emscripten.h>
#include "mecab.h"
#include "njd.h"
#include "jpcommon.h"
#include "HTS_engine.h"
#include "text2mecab.h"
#include "mecab2njd.h"
#include "njd_set_pronunciation.h"
#include "njd_set_digit.h"
#include "njd_set_accent_phrase.h"
#include "njd_set_accent_type.h"
#include "njd_set_unvoiced_vowel.h"
#include "njd_set_long_vowel.h"
#include "njd2jpcommon.h"

static Mecab mecab; static NJD njd; static JPCommon jpc; static HTS_Engine engine;
static int loaded = 0;
static double def_alpha = 0.55, def_gv = 1.0;
static void remember_defaults(void) { def_alpha = HTS_Engine_get_alpha(&engine); def_gv = HTS_Engine_get_gv_weight(&engine, 1); }
static short *pcm = NULL; static int pcm_len = 0;

EMSCRIPTEN_KEEPALIVE int ojt_load(char *dic, char *voice) {
  Mecab_initialize(&mecab); NJD_initialize(&njd); JPCommon_initialize(&jpc); HTS_Engine_initialize(&engine);
  if (Mecab_load(&mecab, dic) != TRUE) return -1;
  if (HTS_Engine_load(&engine, &voice, 1) != TRUE) return -2;
  loaded = 1; remember_defaults();
  return (int)HTS_Engine_get_sampling_frequency(&engine);
}
/* 声だけ取りかえる（辞書はそのまま） */
EMSCRIPTEN_KEEPALIVE int ojt_voice(char *voice) {
  HTS_Engine_clear(&engine); HTS_Engine_initialize(&engine);
  if (HTS_Engine_load(&engine, &voice, 1) != TRUE) { loaded = 0; return -2; }
  loaded = 1; remember_defaults();
  return (int)HTS_Engine_get_sampling_frequency(&engine);
}
EMSCRIPTEN_KEEPALIVE double ojt_default_alpha(void) { return def_alpha; }
/* 速さ（1＝そのまま）・高さ（半音）・太さ（声の元の値に足す。＋で細く若く、−で太く）・抑揚（1＝そのまま）・音量（dB） */
EMSCRIPTEN_KEEPALIVE void ojt_params(double speed, double halftone, double alpha_add, double intonation, double volume_db) {
  HTS_Engine_set_speed(&engine, speed);
  HTS_Engine_add_half_tone(&engine, halftone);
  HTS_Engine_set_alpha(&engine, def_alpha + alpha_add);
  HTS_Engine_set_gv_weight(&engine, 1, def_gv * intonation);
  HTS_Engine_set_volume(&engine, volume_db);
}
/* 1文を作る。戻り値＝サンプル数（0なら作れなかった）。音は ojt_pcm() の場所に16bitで入る */
EMSCRIPTEN_KEEPALIVE int ojt_synth(const char *txt) {
  char buff[8192];
  if (!loaded) return -1;
  if (strlen(txt) * 3 + 16 > sizeof(buff)) return -3;
  text2mecab(buff, txt);
  Mecab_analysis(&mecab, buff);
  mecab2njd(&njd, Mecab_get_feature(&mecab), Mecab_get_size(&mecab));
  njd_set_pronunciation(&njd); njd_set_digit(&njd); njd_set_accent_phrase(&njd);
  njd_set_accent_type(&njd); njd_set_unvoiced_vowel(&njd); njd_set_long_vowel(&njd);
  njd2jpcommon(&jpc, &njd);
  JPCommon_make_label(&jpc);
  int n = 0;
  if (JPCommon_get_label_size(&jpc) > 2 &&
      HTS_Engine_synthesize_from_strings(&engine, JPCommon_get_label_feature(&jpc), JPCommon_get_label_size(&jpc)) == TRUE) {
    n = (int)HTS_Engine_get_nsamples(&engine);
    free(pcm); pcm = (short *)malloc(sizeof(short) * (n ? n : 1)); pcm_len = n;
    for (int i = 0; i < n; i++) {
      double x = HTS_Engine_get_generated_speech(&engine, i);
      if (x > 32767.0) x = 32767.0; else if (x < -32768.0) x = -32768.0;
      pcm[i] = (short)x;
    }
    HTS_Engine_refresh(&engine);
  }
  JPCommon_refresh(&jpc); NJD_refresh(&njd); Mecab_refresh(&mecab);
  return n;
}
EMSCRIPTEN_KEEPALIVE short *ojt_pcm(void) { return pcm; }
