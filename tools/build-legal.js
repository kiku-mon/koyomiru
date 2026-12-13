#!/usr/bin/env node
// v0.99.421: 特商法・利用規約・プライバシーポリシーの直接開けるページ（/tokushoho/ ・ /terms/ ・ /privacy/）を書き出す
// 文書の正は index.html の中（legalView）の1か所だけ。ここの3ページは、そこから書き出した写しで、手で直さない。
// 文書を変えたら、リポジトリの一番上で  node tools/build-legal.js  を実行して、3ページも一緒に入れる。
// 写しがずれたら、アプリの全体テスト（ST-812）が「違う」と知らせる。
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const A = html.indexOf('<' + 'div id="legalView"'), B = html.indexOf('<!-- ===== legalView ここまで ===== -->');
if (A < 0 || B < A) throw new Error('legalView の目印が見つかりません');
const view = html.slice(A, B);
// 名札のついた div を、入れ子を数えて丸ごと切り出す
function cut(id) {
  const open = '<' + 'div id="' + id + '"';
  const s = view.indexOf(open);
  if (s < 0) throw new Error(id + ' が見つかりません');
  const re = /<div\b|<\/div>/g; re.lastIndex = s; let depth = 0, m;
  while ((m = re.exec(view))) {
    depth += m[0] === '</div>' ? -1 : 1;
    if (depth === 0) return view.slice(s, re.lastIndex);
  }
  throw new Error(id + ' の終わりが見つかりません');
}
const PAGES = [
  ['privacy', 'legalSecPrivacy', 'プライバシーポリシー', 'プライバシー'],
  ['terms', 'legalSecTerms', '利用規約', '利用規約'],
  ['tokushoho', 'legalSecTokushoho', '特定商取引法に基づく表記', '特商法表記'],
];
const BODY = "margin:0;background:#faf6ee;color:#5a4520;font-family:-apple-system,BlinkMacSystemFont,'Hiragino Sans','Hiragino Kaku Gothic ProN',Meiryo,sans-serif;line-height:1.85;font-size:15px;-webkit-text-size-adjust:100%;";
for (const [dir, id, title] of PAGES) {
  let sec = cut(id);
  if (/<script\b|\son[a-z]+\s*=|javascript:/i.test(sec)) throw new Error(id + ' に動く部品があります（書き出しません）');
  sec = sec.replace('<' + 'div id="' + id + '" style="display:none;">', '<' + 'div data-legal-sec="' + dir + '">')
           .replace('<' + 'div id="' + id + '" style="display:block;">', '<' + 'div data-legal-sec="' + dir + '">');
  if (sec.indexOf('data-legal-sec="' + dir + '"') < 0) throw new Error(id + ' の書き出しに失敗');
  const nav = PAGES.map(([d, , , label]) => {
    const on = d === dir;
    return '<a href="/' + d + '/"' + (on ? ' aria-current="page"' : '') + ' style="padding:8px 16px;border-radius:20px;font-size:0.82em;font-weight:600;text-decoration:none;border:1px solid ' + (on ? '#7a6540;background:#7a6540;color:#fff' : '#d9c9a8;background:transparent;color:#7a6540') + ';">' + label + '</a>';
  }).join('\n      ');
  const out = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- このページは tools/build-legal.js が index.html の文書から書き出したもの。手で直さない（文書の正は index.html の中） -->
  <title>${title}｜こよみる</title>
  <meta name="description" content="こよみるの${title}です。">
  <link rel="canonical" href="https://koyomiru.com/${dir}/">
</head>
<body style="${BODY}">
  <div style="max-width:720px;margin:0 auto;padding:24px 20px 80px;box-sizing:border-box;">
    <div style="text-align:center;font-size:0.85em;font-weight:700;letter-spacing:0.05em;margin-bottom:18px;"><a href="/" style="color:#9a7a50;text-decoration:none;">🌙 こよみる</a></div>
    <nav style="display:flex;gap:6px;justify-content:center;margin-bottom:24px;flex-wrap:wrap;">
      ${nav}
    </nav>
    <main id="legalBody">
${sec}
    </main>
  </div>
</body>
</html>
`;
  fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
  fs.writeFileSync(path.join(ROOT, dir, 'index.html'), out);
  console.log('書き出し: /' + dir + '/');
}
