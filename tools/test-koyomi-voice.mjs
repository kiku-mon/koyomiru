// こよみるの声（/voice/v1/）の点検。node tools/test-koyomi-voice.mjs（問題が無ければ 0、あれば 1 で終わる）
// 見ること：① 置いてあるファイルがそろい、大きさが worker.js の記載と同じ
//           ② worker.js の文の区切り（。！？で切る・長い文は、で切る・空は0件）
//           ③ 本物の辞書と声で、配役ぜんぶ（index.html の KOYOMI_VOICE_CAST）が音を作れる・音が割れすぎない
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'voice', 'v1');
const errors = [];
const ng = (s) => errors.push(s);

// worker.js を、作業場のふりをした入れ物で読む（中の決まりごとを取り出す）
const wsrc = fs.readFileSync(path.join(DIR, 'worker.js'), 'utf8');
const box = { self: {}, importScripts() {}, setTimeout, Blob, Promise };
box.self = box;
vm.runInNewContext(wsrc + '\n;self.__DIC = DIC; self.__VOICES = VOICES;', box);
const split = box.koyomiVoiceSplit, DIC = box.__DIC, VOICES = box.__VOICES;

// ① ファイル
const gzSize = (f) => fs.statSync(path.join(DIR, f.url)).size;
for (const f of [...DIC, ...Object.values(VOICES)]) {
  if (!fs.existsSync(path.join(DIR, f.url))) { ng('ファイルが無い：' + f.url); continue; }
  if (gzSize(f) !== f.gz) ng('大きさが違う（記載 ' + f.gz + '）：' + f.url);
  const raw = /\.gz$/.test(f.url) ? zlib.gunzipSync(fs.readFileSync(path.join(DIR, f.url))) : fs.readFileSync(path.join(DIR, f.url));
  if (raw.length !== f.size) ng('ほどいた大きさが違う：' + f.url);
}
for (const f of ['ojt.js', 'ojt.wasm', 'CREDITS.txt']) if (!fs.existsSync(path.join(DIR, f))) ng('ファイルが無い：' + f);

// ② 文の区切り
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (!eq(split('一つ目。二つ目！三つ目？'), ['一つ目。', '二つ目！', '三つ目？'])) ng('区切り：。！？');
if (!eq(split(''), []) || !eq(split('   '), [])) ng('区切り：空');
if (!eq(split('終わりに句点がない'), ['終わりに句点がない'])) ng('区切り：句点なし');
const long = 'あ'.repeat(70) + '、' + 'い'.repeat(70) + '。';
const lp = split(long);
if (!(lp.length === 2 && lp.every((x) => x.length <= 120) && lp.join('') === long)) ng('区切り：長い文は、で切る');
const veryLong = 'う'.repeat(300);
if (!(split(veryLong).every((x) => x.length <= 120) && split(veryLong).join('') === veryLong)) ng('区切り：、が無い長い文');

// ③ 本物で音を作る
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const castSrc = (html.match(/var KOYOMI_VOICE_CAST = (\{[\s\S]*?\n\});/) || [])[1];
let CAST = null;
try { CAST = vm.runInNewContext('(' + castSrc + ')'); } catch (e) { ng('配役が読めない'); }
if (CAST) {
  const require = createRequire(import.meta.url);
  const OJT = require(path.join(DIR, 'ojt.js'));
  const M = await OJT({ print() {}, printErr() {}, locateFile: (p) => path.join(DIR, p) });
  M.FS.mkdir('/dic');
  for (const f of DIC) {
    const b = fs.readFileSync(path.join(DIR, f.url));
    M.FS.writeFile(f.to, /\.gz$/.test(f.url) ? zlib.gunzipSync(b) : b);
  }
  for (const k of Object.keys(VOICES)) M.FS.writeFile('/v_' + k, zlib.gunzipSync(fs.readFileSync(path.join(DIR, VOICES[k].url))));
  const sr = M.ccall('ojt_load', 'number', ['string', 'string'], ['/dic', '/v_th']);
  if (sr !== 48000) ng('辞書か声が読めない：' + sr);
  const text = '12月22日、火曜日。二十四節気はとうじの1日目。そして今は、日本時間午前10時5分。';
  for (const who of Object.keys(CAST)) {
    const c = CAST[who];
    if (!VOICES[c.v]) { ng('声が無い：' + who + ' ' + c.v); continue; }
    if (M.ccall('ojt_voice', 'number', ['string'], ['/v_' + c.v]) !== 48000) { ng('声を読めない：' + who); continue; }
    M.ccall('ojt_params', null, ['number', 'number', 'number', 'number', 'number'], c.p);
    let samples = 0, clipped = 0;
    for (const part of split(text)) {
      const n = M.ccall('ojt_synth', 'number', ['string'], [part]);
      if (!(n > 0)) { ng('音が作れない：' + who + ' ' + part); continue; }
      const ptr = M.ccall('ojt_pcm', 'number', [], []);
      const a = M.HEAP16.subarray(ptr >> 1, (ptr >> 1) + n);
      for (let i = 0; i < a.length; i++) if (a[i] >= 32767 || a[i] <= -32768) clipped++;
      samples += n;
    }
    if (samples / sr < 3) ng('音が短すぎる：' + who);
    if (clipped > samples * 0.001) ng('音が割れすぎ：' + who + ' ' + clipped);
  }
}

if (errors.length) { console.log('NG\n- ' + errors.join('\n- ')); process.exit(1); }
console.log('OK こよみるの声：ファイル・区切り・配役' + (CAST ? Object.keys(CAST).length : 0) + '人');
