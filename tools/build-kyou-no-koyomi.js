#!/usr/bin/env node
// 今日の暦のページ（ログインなしで誰でも開ける。noteなどに貼って、そこで声といっしょに読む儀式）を作る（v0.100.67〜）
// 【権威】2027-01-01 本人「ノートとかにこのまま貼って、このページに飛ばして…読み上げさせるっていう儀式にしたらどうか」「やって」
//   「一緒に読み上げてみように全部コンセプトを直して」「今日の暦いいんじゃないの？」
// 暦の正（SSOT）は index.html の1か所。ここは index.html から、今日の暦の一文を作る関数をそのまま写すだけ（手では直さない）。
//   アドレス：index.html の KOYOMI_KYOU_PAGE_URL（ここを直して、このスクリプトを流すと、置き場も変わる）
//   ページの形：tools/kyou-no-koyomi.html（{{...}} を埋めて置く）。貼ったときの絵：tools/kyou-no-koyomi-og.png
//
// 使い方：
//   node tools/build-kyou-no-koyomi.js          写し直す（index.html の暦の一文・ボタン・声を直したら流す）
//   node tools/build-kyou-no-koyomi.js --check  写しが index.html と同じか確かめるだけ（違えば 1 で終わる。本番に出す前に流れる）
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { extractNames } = require('./build-koyomi-core.js');

const ROOT = path.join(__dirname, '..');

// 写す物（index.html の一番外の宣言）。今日の暦の一文・ボタン・声・速さ・画像・Xの文と、その下で使う暦の計算
// アプリの中だけのもの（予定の表 allTasks・設定 allSettings・日誌）は写さない（ページの側で空の入れ物を置く）
const NAMES = [
  'KOYOMI_KYOU_PAGE_URL', 'KOYOMI_KOE_WORDS', 'KOYOMI_ORDER_PUBLIC', 'koyomiTodayData', 'koyomiTodaySentence', 'koyomiTodaySentenceHtml',
  'bindKoyomiTodaySentence', 'drawKoyomiTodayCanvas', 'shareKoyomiCanvas', 'postKoyomiTodayToX', 'koyomiXCaption', 'speakKoyomiText',
  'koyomiReadHighlight', 'koyomiSpeechRate', 'koyomiSpeechRateSet', 'koyomiOrderWithLen', 'koyomiSentenceLen', 'koyomiSentenceLenSet',
  'koyomiReadStopAll', 'koyomiKyouPageUrl', 'KOYOMI_ORDER_DEFAULT', 'getLocalDateStr', 'getCurrentShichijuniKou', 'calcMoonAgeNAOJ',
  '_dayKanshiIndex', 'getNijushiSekkiReading', 'koyomiMoonOfDay', 'moonShapeName', '_koyomiMoonEvents', '_toKoki', 'getRokuyo',
  'getZassetsuOnDate', '_JIKKAN', 'koyomiEtoSet', 'WAFU_MONTHS', 'koyomiBlueEraLabel', '_toWareki', '_koyomiEtoPart', '_koyomiRisshunDay',
  'koyomiSunriseOf', 'koyomiMoonPhaseMoment', '_koyomiTimeJaAP', 'moonShapeInfo', 'koyomiLunarDate', 'koyomiEraOf', '_KOYOMI_JIKKAN_YOMI',
  '_KOYOMI_JUNISHI_YOMI', 'koyomiKoku', 'koyomiKokuRangeText', 'koyomiKokuRangeSpoken', 'koyomiNowPhrase', 'KOYOMI_SPEECH_CLOSING',
  'koyomiVoice', 'koyomiSpeechSeconds', 'koyomiFullInvite', 'koyomiSpeechSecondsText', '_koyomiReadInline', '_koyomiNowPhraseHtml',
  '_koyomiReadFollow', 'koyomiReadPointer', '_koyomiSpeechRateClamp', '_koyomiMp3', '_koyomiSpeechRatePage', 'KOYOMI_VOICE_CREDIT',
  'getShichijuniKouColor', '_drawMoonCanvas', '_currentMoonTiltDeg', 'qrGenerateMatrix', 'koyomiXWeight', '_koyomiDeviceSpeakGen',
  '_koyomiPlayMp3', 'koyomiVoiceWhoNow', 'koyomiReadPointerFinish', 'koyomiReadStar', '_koyomiPtr', '_koyomiPtrStop', '_koyomiPtrRepaint',
  '_koyomiReadStyle', '_koyomiSentenceLenPage', 'convertDateToJulianDateForKou', 'NIJUSHISEKKI_ORDER', 'calcNijushiSekkiJulianDate',
  'NIJUSHISEKKI_SOLAR_LONGITUDE', 'SHICHIJUNI_KOU', '_naojGetNearestNewMoon', '_jdnFromYMD', 'NIJUSHISEKKI_READING',
  'KOYOMI_MOON_DAY_NAMES', 'getMoonPhaseEvents', 'ROKUYO_NAMES', 'getZassetsuForYear', '_KOYOMI_SEKKI_BRANCH', '_toButsureki',
  '_toMinkoku', '_toHijriLabel', '_toHebrewLabel', '_KOYOMI_JIKKAN_YOMI0', '_KOYOMI_JUNISHI_YOMI0', 'koyomiNextCrossing', '_koyomiSiderealDeg', 'koyomiSunH0', 'koyomiRoundMinuteMs', '_koyomiSunHorizonMs', '_TOKYO_GEO',
  '_koyomiSunriseCache', 'koyomiDirName', 'KOYOMI_DIR_YOMI', 'getMoonPhaseOnDate', 'MOON_PHASE_NAMES_JA', '_koyomiLunarCache',
  '_koyomiDayNum', '_koyomiMonth11K', '_koyomiNewMoonDay', '_koyomiSunLonAtDayStart', '_koyomiEraFromIntl', '_WAREKI_ERAS',
  '_userGeoLocation', 'koyomiSunEvents', 'KOYOMI_MUTSU_H0', 'KOYOMI_KOKU_NAMES', 'koyomiVoiceWav', 'KOYOMI_VOICE_BASE',
  'KOYOMI_VOICE_CAST', 'koyomiReadTogetherDays', '_koyomiPtrCan', '_koyomiPtrSentences', '_koyomiPtrStyle', '_koyomiPtrRange',
  'KOYOMI_SPEECH_RATE_MIN', 'SHICHIJUNI_KOU_COLORS', 'koyomiMoonSunElongation', '_moonViewTime', '_moonSunAltDeg', '_calcMoonTiltDeg',
  '_qrBytes', '_qrPickVersion', '_qrBuildData', '_qrMakeMatrix', '_qrPenalty', '_sekkiJdCache', 'calcSolarLongitudeForShichijuniKou',
  '_rkNewMoonJD', '_koyomiDeltaTDays', '_moonPhaseCache', '_moonPhaseJDE', '_deltaTSeconds', '_jstDateTime', 'MOON_PHASE_NAMES',
  'MOON_PHASE_ICONS', '_zassetsuCache', '_solarTermInYear', '_ymdAdd', '_toHijri', '_toHebrew', 'koyomiSkyBodies', '_rkToJD',
  '_koyomiWinterSolsticeDay', '_koyomiSunApparentLon', '_koyomiEraIntl', '_koyomiMoonLonTT', '_moonGeoPosition', '_QR_CAP', '_qrRsEncode',
  '_QR_ALIGN', '_VSOP_L', '_VSOP_R', '_NUT_Y', '_NUT_AB', '_DT_TABLE', '_p2z', '_gregorianToJDN', '_HIJRI_EPOCH_JDN', '_hijriYearStartJDN',
  '_hijriIsLeap', '_HIJRI_MONTHS', '_hebrewRoshHashanaJDN', '_hebrewIsLeap', '_HEBREW_LEAP_MONTHS', '_HEBREW_COMMON_MONTHS',
  '_hebrewYearDays', '_hebrewMonthDays', '_koyomiEclToHorizon', '_koyomiMoonLatDistTT', '_koyomiRefract', '_rkSunLon',
  '_KOYOMI_MOON_L_TERMS', '_qrRsPoly', '_qrMul', '_HIJRI_LEAP_SET', '_hebrewMoladTishrei', '_hebrewEdiv', '_HEBREW_PARTS_PER_DAY',
  '_hebrewEmod', '_HEBREW_PARTS_PER_HOUR', '_KOYOMI_MOON_B_TERMS', '_QR_EXP', '_QR_LOG', '_hebrewMonthsBeforeYear', '_HEBREW_MONTH_PARTS',
  '_hebrewLeapInCycle'
];

function pageDir(html) {
  const m = html.match(/^var KOYOMI_KYOU_PAGE_URL = '(https:\/\/koyomiru\.com\/([a-z0-9-]+)\/)';/m);
  if (!m) throw new Error('index.html に KOYOMI_KYOU_PAGE_URL が見つからない');
  return { url: m[1], dir: m[2] };
}

function build(html) {
  const { url, dir } = pageDir(html);
  // index.html の中と同じ並びで写す（上で作った値を下で使う宣言があるので）
  const pos = (n) => { const m = new RegExp('^[ \\t]*(var ' + n.replace(/\$/g, '\\$') + '\\s*=|function ' + n.replace(/\$/g, '\\$') + '\\s*\\()', 'm').exec(html); return m ? m.index : -1; };
  const code = extractNames(html, NAMES.slice().sort((a, b) => pos(a) - pos(b)));
  // 宣言の終わりの見つけ損ね（文字列の読み違い）で、関係のない所まで写していないか
  if (code.length > 400000) throw new Error('写した量が多すぎる（' + code.length + '字）。宣言の終わりを読み違えている');
  const hash = crypto.createHash('sha256').update(code).digest('hex').slice(0, 12);
  const js = '// 自動で作ったファイル。手で直さない。\n' +
    '// 元：index.html（node tools/build-kyou-no-koyomi.js で写す）。暦の正は index.html の1か所。\n' +
    '/* eslint-disable */\n' + code + '\n\nvar KOYOMI_KYOU_GEN = \'' + hash + '\';\n';
  const tpl = fs.readFileSync(path.join(__dirname, 'kyou-no-koyomi.html'), 'utf8');
  const page = tpl.split('{{URL}}').join(url).split('{{DIR}}').join(dir).split('{{GEN}}').join(hash);
  const og = fs.readFileSync(path.join(__dirname, 'kyou-no-koyomi-og.png'));   // 貼ったときの絵（形の元は tools/）
  return { dir, files: { 'index.html': page, 'koyomi-today.gen.js': js, 'og.png': og } };
}

if (require.main === module) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const out = build(html);
  const base = path.join(ROOT, out.dir);
  if (process.argv.includes('--check')) {
    const bad = Object.keys(out.files).filter((f) => !fs.existsSync(path.join(base, f)) || !Buffer.from(fs.readFileSync(path.join(base, f))).equals(Buffer.from(out.files[f])));
    if (bad.length) {
      console.error('今日の暦のページ（' + out.dir + '/）が index.html と違います：' + bad.join('、') + '。node tools/build-kyou-no-koyomi.js で写し直してください。');
      process.exit(1);
    }
    console.log('今日の暦のページ：index.html と同じ（/' + out.dir + '/）');
  } else {
    fs.mkdirSync(base, { recursive: true });
    for (const f of Object.keys(out.files)) fs.writeFileSync(path.join(base, f), out.files[f]);
    console.log('写しました：/' + out.dir + '/');
  }
}
module.exports = { build, NAMES };
