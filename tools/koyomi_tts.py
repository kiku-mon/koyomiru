# 暦の読み上げの合成（Open JTalk / pyopenjtalk、声は HTS Voice "Mei"）。
# tools/build-koyomi-audio.mjs から呼ぶ：python3 tools/koyomi_tts.py jobs.json
# jobs.json = [{"kana": "...", "wav": "/tmp/.../2027-01-01.wav"}, ...]
import json, sys, wave
import numpy as np
import pyopenjtalk

def main(path):
    jobs = json.load(open(path, encoding='utf-8'))
    for j in jobs:
        x, sr = pyopenjtalk.tts(j['kana'])
        y = np.clip(x, -32768, 32767).astype(np.int16)
        with wave.open(j['wav'], 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.tobytes())
    print('tts', len(jobs))

if __name__ == '__main__':
    main(sys.argv[1])
