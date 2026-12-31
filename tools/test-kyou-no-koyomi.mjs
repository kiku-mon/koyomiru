// 今日の暦のページ（/kyou-no-koyomi/）の点検。node tools/test-kyou-no-koyomi.mjs（問題が無ければ 0、あれば 1 で終わる）
// 見ること：写した関数だけで（アプリの残りが無くても）、どの日・どの時刻でも、今日の暦の一文・読み・Xの文が作れる（足りない部品があれば、ここで落ちる）
'use strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { build } = require('./build-kyou-no-koyomi.js');
const out = build(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
const errors = [];
const ng = (s) => { if (errors.length < 20) errors.push(s); };

const box = { console, Intl, Date, Math, JSON, setTimeout, clearTimeout, navigator: { userAgent: 'node' }, allTasks: [], speechSynthesis: {}, SpeechSynthesisUtterance: function () {} };
box.window = box; box.self = box;
vm.createContext(box);
vm.runInContext(out.files['koyomi-today.gen.js'], box, { filename: 'koyomi-today.gen.js' });
const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

if (!/^https:\/\/koyomiru\.com\/[a-z0-9-]+\/$/.test(box.KOYOMI_KYOU_PAGE_URL)) ng('アドレス');
let n = 0;
for (let t = Date.UTC(2026, 11, 1, 3); t < Date.UTC(2028, 1, 1); t += 86400000 * 1.37) {
  const d = new Date(t);
  try {
    const v = box.koyomiTodayData(d), o = box.KOYOMI_ORDER_PUBLIC;
    const s = box.koyomiTodaySentence(v, o), h = box.koyomiTodaySentenceHtml(v, o, esc), x = box.koyomiXCaption(v, o, box.KOYOMI_KYOU_PAGE_URL);
    const day = d.toISOString().slice(0, 13);
    if (s.speechParts.map((p) => p[1]).join('') !== s.speech) ng(day + ' 行ごとの読みをつなぐと読みと違う');
    if (h.indexOf(box.KOYOMI_KOE_WORDS.concept) === -1 || h.indexOf('きょうもおつかれさま！') === -1 || h.indexOf('data-speech-parts') === -1) ng(day + ' 一文');
    if (!/（.+）/.test(h) || h.indexOf('undefined') !== -1 || h.indexOf('NaN') !== -1) ng(day + ' 振り仮名・中身');
    if (x.indexOf(box.KOYOMI_KYOU_PAGE_URL) === -1 || box.koyomiXWeight(x) > 280) ng(day + ' Xの文');
    const os = Object.assign({}, o, { sentenceLen: 'short' }), ss = box.koyomiTodaySentence(v, os), hs = box.koyomiTodaySentenceHtml(v, os, esc);
    if (ss.speechParts.map((p) => p[0]).join(',') !== 'main,season,sun,moon,koku,closing' || ss.speechParts.map((p) => p[1]).join('') !== ss.speech) ng(day + ' 短い版の行 ' + ss.speechParts.map((p) => p[0]).join(','));
    if (/旧暦でいうと|干支でいうと|西暦でいうと|の刻は、/.test(hs) || hs.indexOf('data-len="full" aria-pressed="false"') === -1 || hs.indexOf('きょうもおつかれさま！') === -1 || /。。/.test(ss.lines.join(''))) ng(day + ' 短い版の中身');
    if (h.indexOf('data-len="full" aria-pressed="true"') === -1 || !/約\d+分/.test(h)) ng(day + ' 全部版のタブ');
    for (const p of s.speechParts) if (!['main', 'season', 'sun', 'moon', 'seireki', 'wareki', 'kyureki', 'eto', 'nenga', 'koku', 'closing'].includes(p[0])) ng(day + ' 行の名前 ' + p[0]);
    n++;
  } catch (e) { ng(d.toISOString() + ' 例外：' + (e && e.message)); }
}
// 写した物と、ページの中の文が使う名前（koyomi…・KOYOMI_…）が、全部そろっているか（写し忘れがあると、押したときに止まる）
{
  const inline = (out.files['index.html'].match(/<script>([\s\S]*?)<\/script>/g) || []).join('\n');
  const src = (out.files['koyomi-today.gen.js'] + '\n' + inline).replace(/\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
  const inlineDecl = new Set([...inline.matchAll(/(?:function|var) ([\w$]+)/g)].map((m) => m[1]));
  const miss = new Set();
  for (const m of src.matchAll(/(?<![.\w$])(_?koyomi[A-Z]\w*|KOYOMI_\w+)(?![\w$])/g)) {
    if (typeof box[m[1]] === 'undefined' && !inlineDecl.has(m[1])) miss.add(m[1]);
  }
  if (miss.size) ng('写していない名前：' + [...miss].join('、'));
}
if (out.files['index.html'].indexOf('koyomi-today.gen.js?v=') === -1 || out.files['index.html'].indexOf('data-page="' + out.dir + '"') === -1) ng('ページの形');
if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(out.files['index.html'])) ng('ページにメールアドレス');   // 見本や初期値に個人の情報を入れない
if (errors.length) { console.error('今日の暦のページの点検：NG\n' + errors.join('\n')); process.exit(1); }
console.log('OK 今日の暦のページ：' + n + '日分の一文・読み・Xの文');
