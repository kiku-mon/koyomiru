#!/usr/bin/env node
// 出す前の点検：お知らせ（news.json）
// 【権威】2026-12-15 きくモンさん「その形で進めて」（お知らせを別ファイルに・出すたびに必ず1件・抜けた分を埋める）。
// v0.99.470 のあと14版ぶん、お知らせを足さずに出し続けた。気をつけるだけでは足りないので、出す前に機械で止める。
//
// 使い方：node tools/check-news.js        （問題が無ければ 0、あれば 1 で終わる）
// push の前に必ず流す。clone したら一度だけ git config core.hooksPath .githooks で、push のたびに自動で流れる。
//
// 見ること：
//   ① news.json が読める配列で、空でない
//   ② 先頭の版が今の版（APP_VERSION・先頭の CURRENT VERSION と同じ）で、日付が APP_LAST_UPDATED と同じ
//      ＝版を上げたのにお知らせを足していなければ、ここで止まる
//   ③ index.html にお知らせの中身を書いていない（正は news.json の1か所）
//   ④ どの版も、版・日付・items がそろい、同じ版が2つ無く、新しい順に並んでいる
//   ⑤ 先頭の版の項目は、どれも t・before・after がある（第82条）
//   ⑥ 誰にでも見える所なので、仕事の言葉・勤め先の言葉が無い（第85条・ST-463・ST-464 と同じ言葉）
'use strict';
const fs = require('fs');
const path = require('path');

function verNum(v) {
  const m = String(v || '').match(/^v(\d+)\.(\d+)\.(\d+)$/);
  return m ? Number(m[1]) * 1e8 + Number(m[2]) * 1e4 + Number(m[3]) : NaN;
}

function checkNews(html, newsText) {
  const errors = [];
  const ng = (s) => errors.push(s);

  const ver = (html.match(/const APP_VERSION = '(v[0-9.]+)';/) || [])[1];
  const date = (html.match(/const APP_LAST_UPDATED = '([0-9-]+)';/) || [])[1];
  const head = (html.match(/<!-- ★ CURRENT VERSION: (v[0-9.]+) ★ -->/) || [])[1];
  if (!ver) ng('index.html に APP_VERSION が見つからない');
  if (!date) ng('index.html に APP_LAST_UPDATED が見つからない');
  if (!head) ng('index.html の先頭に CURRENT VERSION が見つからない');
  if (ver && head && ver !== head) ng('版の書き込みがそろっていない（先頭 ' + head + ' / APP_VERSION ' + ver + '）');

  // ③ 正は1か所
  if (/var _NEWS_DATA = \[\s*\{/.test(html)) ng('index.html にお知らせの中身が書いてある（news.json だけに書く）');

  // ①
  let list;
  try { list = JSON.parse(newsText); } catch (e) { ng('news.json が JSON として読めない：' + e.message); return errors; }
  if (!Array.isArray(list) || !list.length) { ng('news.json が空、または配列でない'); return errors; }

  // ②
  const top = list[0] || {};
  if (ver && top.ver !== ver) {
    ng('お知らせの先頭が ' + top.ver + ' のまま（いまは ' + ver + '）。news.json の先頭に ' + ver + ' のお知らせを1件足してください');
  }
  if (date && top.date !== date) ng('お知らせの先頭の日付 ' + top.date + ' が APP_LAST_UPDATED ' + date + ' と違う');

  // ④
  const seen = {};
  let prev = Infinity;
  list.forEach((n, i) => {
    const at = (n && n.ver) || ('#' + i);
    if (!n || typeof n !== 'object') { ng(at + '：形が違う'); return; }
    const num = verNum(n.ver);
    if (!isFinite(num)) ng(at + '：版の書き方が違う（vX.Y.Z）');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(n.date || ''))) ng(at + '：日付の書き方が違う（YYYY-MM-DD）');
    if (!Array.isArray(n.items) || !n.items.length) ng(at + '：items が空');
    if (seen[n.ver]) ng(at + '：同じ版が2つある');
    seen[n.ver] = true;
    if (isFinite(num)) {
      if (num >= prev) ng(at + '：新しい順に並んでいない');
      prev = num;
    }
  });

  // ⑤
  (top.items || []).forEach((it, i) => {
    if (!it || typeof it !== 'object' || !it.t || !it.before || !it.after) ng(top.ver + ' の ' + (i + 1) + ' 項目目に t・before・after がそろっていない（第82条）');
  });

  // ⑥（言葉は分けて書く。このファイルも誰でも覗ける）
  const words = ['決済', '金消', '売主', '買主', '抵当', '謄本', '抄本', '法務局', '依頼者', '押印', '受託', '家屋証明', '登記', '司法' + '書士'];
  list.forEach((n) => {
    if (!n || n.ver === 'v0.54.5') return;   // ST-463 と同じ例外（作者の経緯は別に判断済み）
    const txt = JSON.stringify(n);
    words.forEach((w) => { if (txt.indexOf(w) !== -1) ng(n.ver + '：誰にでも見えるお知らせに「' + w + '」がある（第85条）'); });
  });
  if (newsText.indexOf('司法' + '書士') !== -1) ng('news.json に勤め先の言葉がある（第85条）');

  return errors;
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  let news = '';
  try { news = fs.readFileSync(path.join(root, 'news.json'), 'utf8'); } catch (e) { news = ''; }
  const errors = checkNews(html, news);
  // v0.100.1 「更新を確認」は小さな version.json で版を知る（遅い回線で index.html 全部を読むと打ち切られ、新しい版が届かなかった）。版を上げたら version.json も同じにする
  const appVer = (html.match(/const APP_VERSION = '(v[0-9.]+)';/) || [])[1];
  try {
    const vj = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
    if (!vj || vj.v !== appVer) errors.push('version.json の版（' + (vj && vj.v) + '）が APP_VERSION（' + appVer + '）と違う');
  } catch (e) { errors.push('version.json が読めない（' + e.message + '）'); }
  if (errors.length) {
    console.error('✋ 出す前の点検（お知らせ）で止めました：');
    errors.forEach((e) => console.error('  - ' + e));
    process.exit(1);
  }
  const top = JSON.parse(news)[0];
  console.log('✅ お知らせの点検OK（先頭 ' + top.ver + ' / ' + top.date + '、' + top.items.length + '項目）');
}

module.exports = { checkNews, verNum };
