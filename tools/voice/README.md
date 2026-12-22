# こよみるの声：作り方（voice/v1/ojt.js・ojt.wasm）
2026-12-22（v0.99.566）。Open JTalk 1.11 と hts_engine API 1.10 を Emscripten 3.1.74 で WebAssembly にしたもの。入口は ojt.c。

1. 材料：`git clone --depth 1 https://github.com/r9y9/open_jtalk` と `https://github.com/r9y9/hts_engine_API`
2. 直す所（2か所）
   - hts_engine_API/src/lib/HTS_misc.c の HTS_ftell：Emscripten では `ftell` を使う（fpos_t の中身が違うため）
   - open_jtalk の mecab/src/config.h（cmake のあとにできる）から `HAVE_MMAP` を外す（辞書をメモリに読み込む形にする）
3. 組み立て（docker の emscripten/emsdk:3.1.74 の中）
   - `emcmake cmake -S hts_engine_API/src -B b-hts && emmake make -C b-hts`
   - `emcmake cmake -S open_jtalk/src -B b-ojt && emmake make -C b-ojt`
   - `emcc -O3 ojt.c（open_jtalk の各ディレクトリと hts_engine の include を -I で） b-ojt/libopenjtalk.a b-hts/lib/libhts_engine_API.a -o ojt.js -sMODULARIZE=1 -sEXPORT_NAME=OJT -sENVIRONMENT=web,worker,node -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=32MB -sMAXIMUM_MEMORY=1GB -sEXPORTED_FUNCTIONS=_ojt_load,_ojt_voice,_ojt_default_alpha,_ojt_params,_ojt_synth,_ojt_pcm,_malloc,_free -sEXPORTED_RUNTIME_METHODS=FS,ccall,cwrap,HEAP16,HEAPU8 -sFORCE_FILESYSTEM=1 -lstdc++`
4. 辞書：https://github.com/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz の sys.dic・matrix.bin（gzip -9）・char.bin・unk.dic
5. 声：tohoku-f01-happy（tools/voices/ と同じ）、takumi_happy（MMDAgent_Example-1.8）を gzip -9
6. 点検：`node tools/test-koyomi-voice.mjs`

ファイルや声を変えるときは、置き場を voice/v2/ にして、worker.js の CACHE の名前も変える（古い置き場は端末から自動で消える）。
