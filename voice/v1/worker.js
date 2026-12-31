// こよみるの声（キャラの読み上げ）を作る係。画面とは別の裏の作業場（Web Worker）で動く（v0.99.566〜）
// 【権威】2026-12-22 きくモンさん「明るい声そのままってやつがすごいいい感じ」「全部仮決めでやっちゃっていいよ」「もう全部実装しちゃっていいよ、本番に」
// しくみ：Open JTalk（文 → 読みと抑揚）＋ hts_engine（声のデータ → 音）を WebAssembly にしたもの（ojt.js / ojt.wasm、作り方は tools/voice/）。
//   文はスマホの中だけで音になる。どこにも送らない・保存しない。
//   辞書（sys.dic など）と声は、はじめて読み上げたときに1回だけ読み込み、この端末の置き場（Cache Storage）に取っておく。
// やりとり（画面 → ここ）：
//   {t:'init'}                                   準備（辞書と、うさっぴーたちの声）
//   {t:'speak', id, text, v, p:[速さ,半音,太さ,抑揚,音量dB]}   1文ずつ音にして返す（{t:'pcm', id, i, last, sr, pcm, txt}）
//   {t:'stop', id}                               その id の残りを作らない
// やりとり（ここ → 画面）：{t:'prog', got, total} / {t:'ready', sr} / {t:'err', msg} / {t:'pcm', id, i, last, sr, pcm} / {t:'done', id}
'use strict';
var CACHE = 'koyomi-voice-v1';
var DIC = [
  { url: 'sys.dic.gz', to: '/dic/sys.dic', size: 103073776, gz: 21671439 },
  { url: 'matrix.bin.gz', to: '/dic/matrix.bin', size: 3792262, gz: 1837745 },
  { url: 'char.bin', to: '/dic/char.bin', size: 262496, gz: 262496 },
  { url: 'unk.dic', to: '/dic/unk.dic', size: 5690, gz: 5690 }
];
var VOICES = {
  th: { url: 'v-tohoku-happy.gz', size: 1636831, gz: 1176667 },
  kh: { url: 'v-takumi-happy.gz', size: 3005414, gz: 2482832 }
};
var M = null, ready = null, cur = null, sr = 48000, stopped = {}, loaded = {}, queue = Promise.resolve();

function post(m, tr) { self.postMessage(m, tr || []); }

// 取っておいた物があればそれを、無ければ取ってきて取っておく。gz は中でほどく（サーバーが先にほどいて渡しても動く）
async function bytes(f, onChunk) {
  var res = null, cache = null;
  try { cache = await caches.open(CACHE); res = await cache.match(f.url); } catch (e) { cache = null; }
  if (!res) {
    res = await fetch(f.url);
    if (!res.ok) throw new Error(f.url + ' ' + res.status);
    if (cache) { try { await cache.put(f.url, res.clone()); } catch (e) {} }
  }
  var rd = res.body.getReader(), parts = [], n = 0;
  for (;;) { var r = await rd.read(); if (r.done) break; parts.push(r.value); n += r.value.length; if (onChunk) onChunk(r.value.length); }
  var buf = new Uint8Array(n), o = 0;
  for (var i = 0; i < parts.length; i++) { buf.set(parts[i], o); o += parts[i].length; }
  parts = null;
  if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) {
    var out = new Uint8Array(f.size), w = 0;
    var r2 = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    buf = null;
    for (;;) { var x = await r2.read(); if (x.done) break; if (w + x.value.length > out.length) throw new Error(f.url + ' size'); out.set(x.value, w); w += x.value.length; }
    if (w !== f.size) throw new Error(f.url + ' size');
    return out;
  }
  if (buf.length !== f.size) throw new Error(f.url + ' size');
  return buf;
}

// 前の版の置き場は消す（版を変えたら名前を変える）
async function dropOldCaches() {
  try { var ks = await caches.keys(); for (var i = 0; i < ks.length; i++) if (/^koyomi-voice-/.test(ks[i]) && ks[i] !== CACHE) await caches.delete(ks[i]); } catch (e) {}
}

function init() {
  if (ready) return ready;
  ready = (async function () {
    if (typeof WebAssembly === 'undefined' || typeof DecompressionStream === 'undefined') throw new Error('unsupported');
    dropOldCaches();
    importScripts('ojt.js');
    M = await self.OJT({ locateFile: function (p) { return p; }, print: function () {}, printErr: function () {} });
    var total = 0, got = 0, last = 0;
    DIC.forEach(function (f) { total += f.gz; }); total += VOICES.th.gz;
    var tick = function (n) { got += n; if (got - last > 300000 || got >= total) { last = got; post({ t: 'prog', got: got, total: total }); } };
    M.FS.mkdir('/dic');
    for (var i = 0; i < DIC.length; i++) M.FS.writeFile(DIC[i].to, await bytes(DIC[i], tick), { canOwn: true });
    M.FS.writeFile('/v_th', await bytes(VOICES.th, tick), { canOwn: true });
    loaded.th = true;
    sr = M.ccall('ojt_load', 'number', ['string', 'string'], ['/dic', '/v_th']);
    if (!(sr > 0)) throw new Error('load ' + sr);
    cur = 'th';
    for (var j = 0; j < DIC.length; j++) { try { M.FS.unlink(DIC[j].to); } catch (e) {} }   // 中に取り込んだので外の写しは捨てる（メモリを空ける）
    return sr;
  })();
  ready.catch(function () {});
  return ready;
}

async function voice(v) {
  if (!VOICES[v]) v = 'th';
  if (cur === v) return;
  if (!loaded[v]) { M.FS.writeFile('/v_' + v, await bytes(VOICES[v]), { canOwn: true }); loaded[v] = true; }
  if (!(M.ccall('ojt_voice', 'number', ['string'], ['/v_' + v]) > 0)) throw new Error('voice ' + v);
  cur = v;
}

// 文を区切る（純粋）：。！？で切り、長すぎる文は、で切る。1つは長くても120字まで
function split(text) {
  var s = String(text || '').replace(/[\s\u3000]+/g, ' ').trim();
  if (!s) return [];
  var out = [];
  s.split(/(?<=[。！？!?])/).forEach(function (a) {
    a = a.trim(); if (!a) return;
    while (a.length > 120) {
      var cut = a.lastIndexOf('、', 120); if (cut < 20) cut = 120; else cut += 1;
      out.push(a.slice(0, cut)); a = a.slice(cut).trim();
    }
    if (a) out.push(a);
  });
  return out;
}

async function speak(m) {
  var id = m.id;
  await init();
  if (stopped[id]) return;
  await voice(m.v);
  var p = m.p || [];
  M.ccall('ojt_params', null, ['number', 'number', 'number', 'number', 'number'], [+p[0] || 1, +p[1] || 0, +p[2] || 0, p[3] == null ? 1 : +p[3], +p[4] || 0]);
  var parts = split(m.text);
  for (var i = 0; i < parts.length; i++) {
    await new Promise(function (r) { setTimeout(r, 0); });   // 止める知らせを受け取れるように、1文ごとに手をあける
    if (stopped[id]) return;
    var n = M.ccall('ojt_synth', 'number', ['string'], [parts[i]]);
    var pcm = new Int16Array(0);
    if (n > 0) { var ptr = M.ccall('ojt_pcm', 'number', [], []); pcm = M.HEAP16.slice(ptr >> 1, (ptr >> 1) + n); }
    post({ t: 'pcm', id: id, i: i, last: i === parts.length - 1, sr: sr, pcm: pcm, txt: parts[i] }, [pcm.buffer]);   // txt：読んでいる所を画面で追うため（2027-01-01）
  }
  post({ t: 'done', id: id });
}

self.onmessage = function (e) {
  var m = e.data || {};
  if (m.t === 'stop') { stopped[m.id] = true; return; }
  if (m.t === 'init') { init().then(function (s) { post({ t: 'ready', sr: s }); }, function (err) { post({ t: 'err', msg: String(err && err.message || err) }); }); return; }
  if (m.t === 'speak') {
    // 1つずつ順に作る（前の読み上げを作り終えてから次へ）
    queue = queue.then(function () { return speak(m); }).catch(function (err) { post({ t: 'err', id: m.id, msg: String(err && err.message || err) }); });
  }
};
self.koyomiVoiceSplit = split;   // テスト用
