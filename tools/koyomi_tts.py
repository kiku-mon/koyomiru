# 暦の読み上げの合成（Open JTalk / pyopenjtalk）。
# 声は tools/voices/ の HTS voice（2026-12-21〜 東北大 tohoku-f01 の happy）。声を渡さないときは pyopenjtalk 付属の Mei。
# tools/build-koyomi-audio.mjs から呼ぶ：python3 tools/koyomi_tts.py jobs.json [声.htsvoice]
# jobs.json = [{"kana": "...", "wav": "/tmp/.../2027-01-01.wav"}, ...]
import json, os, sys, wave
import numpy as np
import pyopenjtalk
from pyopenjtalk.htsengine import HTSEngine

def main(path, voice=None):
    jobs = json.load(open(path, encoding='utf-8'))
    engine = None
    if voice:
        if not os.path.isfile(voice):
            sys.exit('声のファイルが無い：' + voice)
        engine = HTSEngine(voice.encode('utf-8'))
    for j in jobs:
        if engine is None:
            x, sr = pyopenjtalk.tts(j['kana'])
        else:
            sr = engine.get_sampling_frequency()
            x = engine.synthesize(pyopenjtalk.extract_fullcontext(j['kana']))
        y = np.clip(x, -32768, 32767).astype(np.int16)
        if y.size < sr // 2:
            sys.exit('音が短すぎる：' + j['wav'])
        with wave.open(j['wav'], 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
    print('tts', len(jobs))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
