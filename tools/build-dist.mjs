// 本番に出すものを作る（v0.100.3〜）。書くのは今まで通り index.html 1枚。本番に出すときだけ、ここで軽くする。
// 【権威】2026-12-23 きくモンさん「index.html 1枚で書けることが開発速度の強み」→ 案「書くのは1枚のまま、本番に出すときだけ使わない部分を外す」に
//   「それの方でやってもらえて最高」。開発者パネル（ログ・点検・開発ルール）は「1（残す）」＝管理者が開いたときだけ取りに行く。
//
// 段階1でしていること：
//   index.html の「// @@DEV-PANEL-START」と「// @@DEV-PANEL-END」の行の間（showDebugLog、約3MB）を
//   dist/dev/panel-<版>.js に移し、間には「管理者が開いたら取りに行く」小さな代わり（STUB）を置く。
//   それ以外のファイルは、そのまま dist/ に写す。
//
// 守ること（ここが崩れると壊れる。下の点検で毎回確かめる）：
//   ・目印の間をパネルの文に戻すと、もとの index.html と1文字も違わない（組み直しの点検 _stAllSrc も同じやり方で戻す）
//   ・古い端末は index.html の「APP_VERSION = 'v…'」の書き方で新しい版を知る。この書き方を変えない
//   ・どの <script> も文法として正しい
//
// 使い方：
//   node tools/build-dist.mjs          … dist/ を作る（本番の配信が使う）
//   node tools/build-dist.mjs --check  … ファイルは作らず、変換と点検だけ（push の前の点検）
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const CHECK_ONLY = process.argv.includes('--check');

// 写さないもの（Git の中身、GitHub の設定、作ったものの置き場）
const SKIP = new Set(['.git', '.github', '.githooks', 'dist', 'node_modules']);

const RE_START = /^[ \t]*\/\/ @@DEV-PANEL-START[ \t]*\n/gm;
const RE_END = /^[ \t]*\/\/ @@DEV-PANEL-END[ \t]*$/gm;
const RE_VERSION = /APP_VERSION = '(v[0-9.]+)'/;
// 本番の index.html に残してはいけない文（暦の検算の中身。手元の index.html では目印の間にある）
export const NOT_IN_PROD = ['KOYOMI_NAOJ_REF', 'eco.mtk.nao.ac.jp', 'astronomy-engine@', 'function runKoyomiCalendarCheck(', 'function runKoyomiWorldCheck(', 'id="adminKoyomiCheckBtn"'];
export const DESC_NG = ['国立天文台', 'Astronomy Engine', 'astronomy-engine', 'NAOJ'];

// 管理者が開発者パネルを開いたときだけ、パネルの文を取りに行って、もとの位置のすぐ後ろに差し込む。
// 差し込んだ <script> の function showDebugLog が、この代わりを上書きする（どちらも最上位の関数なので同じ名前の入れ物）。
export const STUB = `// （本番用の代わり：tools/build-dist.mjs が置いた。もとの文は /dev/panel-版.js。書くのは index.html の目印の間）
function showDebugLog(_initOnly) {
  if (_initOnly) return;
  try { if (typeof isKoyomiruAdminMode === 'function' && !isKoyomiruAdminMode()) return; } catch (e) { return; }
  var _stub = showDebugLog;
  koyomiDevPanelLoad().then(function () {
    if (window.showDebugLog === _stub) throw new Error('パネルに入れ替わりません');
    window.showDebugLog();
  }).catch(function (e) {
    try { showToast('🛠 開発者パネルを読み込めませんでした（' + ((e && e.message) || e) + '）。電波を確かめて、もう一度開いてください', { type: 'error', duration: 6000 }); } catch (e2) {}
  });
}
function koyomiDevPanelLoad() {
  if (window._koyomiDevPanelP) return window._koyomiDevPanelP;
  try { showToast('🛠 開発者パネルを読み込んでいます…'); } catch (e) {}
  var p = fetch('/dev/panel-' + APP_VERSION + '.js', { cache: 'no-cache' }).then(function (r) {
    if (!r.ok) throw new Error('サーバーの返事 ' + r.status);
    return r.text();
  }).then(function (src) {
    if (src.indexOf('function showDebugLog(') === -1) throw new Error('中身が違います');
    window._koyomiDevPanelSrc = src;
    var me = Array.prototype.filter.call(document.querySelectorAll('script'), function (s) {
      return (s.textContent || '').indexOf('function koyomiDevPanel' + 'Load(') !== -1;
    })[0];
    var el = document.createElement('script');
    el.setAttribute('data-koyomi-dev-panel', '1');
    el.textContent = src;
    if (me && me.parentNode) me.parentNode.insertBefore(el, me.nextSibling); else document.body.appendChild(el);
  });
  window._koyomiDevPanelP = p;
  p.catch(function () { window._koyomiDevPanelP = null; });   // 失敗したら、次に開いたときにもう一度取りに行く
  return p;
}
`;

function fail(msg) { throw new Error(msg); }

function onlyOne(re, text, label) {
  const all = [...text.matchAll(re)];
  if (all.length !== 1) fail(label + ' の行がちょうど1つではありません（' + all.length + '個）');
  return all[0];
}

// 目印の間を見つける。from＝START の行の次の文字、to＝END の行の頭
export function findPanel(html) {
  const a = onlyOne(RE_START, html, '// @@DEV-PANEL-START');
  const b = onlyOne(RE_END, html, '// @@DEV-PANEL-END');
  const from = a.index + a[0].length, to = b.index;
  if (!(to > from)) fail('目印の順番が逆です');
  return { from, to };
}

export function transform(html) {
  const { from, to } = findPanel(html);
  const panel = html.slice(from, to);
  // 間は showDebugLog だけ（ほかの関数を巻き込まない）
  if (!/^function showDebugLog\(_initOnly\) \{/.test(panel)) fail('目印の間が function showDebugLog(_initOnly) { で始まっていません');
  try { new vm.Script(panel, { filename: 'panel.js' }); } catch (e) { fail('パネルの文が文法として正しくありません: ' + e.message); }
  const out = html.slice(0, from) + STUB + html.slice(to);
  const m = RE_VERSION.exec(html);
  if (!m) fail("index.html に APP_VERSION = 'v…' が見つかりません");
  return { out, panel, version: m[1] };
}

export function verify(html, built) {
  const { out, panel, version } = built;
  const problems = [];
  // 1) 組み直すと、もとと1文字も違わない
  const p2 = findPanel(out);
  const back = out.slice(0, p2.from) + panel + out.slice(p2.to);
  if (back !== html) problems.push('目印の間をパネルに戻しても、もとの index.html と同じになりません');
  // 2) 古い端末が版を読める（同じ版の書き方が残っている）
  const mv = RE_VERSION.exec(out);
  if (!mv || mv[1] !== version) problems.push("本番の index.html から APP_VERSION = 'v…' が読めません（古い端末が更新に気づけなくなる）");
  // 3) パネルの中身が本番の index.html に残っていない
  if (out.indexOf('_RULES_DATA = [{"num"') !== -1) problems.push('開発ルールの中身が本番の index.html に残っています');
  if (out.indexOf('function showDebugLog(_initOnly) {\n  // _initOnly=true') !== -1) problems.push('もとのパネルが本番の index.html に残っています');
  // 3b) v0.100.4：暦の検算の中身（説明・照らし合わせ先の答え・外の部品の住所）は、パネルと一緒に外す
  //   【権威】2026-12-25 きくモンさん「1で進めて」。照らし合わせ先の名前を koyomiru.com の配信から読めないようにする
  for (const k of NOT_IN_PROD) if (out.indexOf(k) !== -1) problems.push('暦の検算の中身が本番の index.html に残っています（' + k.slice(0, 12) + '…）');
  // 3c) 説明文（検索・SNS・構造化データ）は「独自の天文計算」を言い、照らし合わせ先の名前を出さない
  const descs = [...out.matchAll(/<meta (?:name|property)="(?:description|og:description|twitter:description)" content="([^"]*)"/g)].map(m => m[1])
  const ldDescs = [...out.matchAll(/"description": "([^"]*)"/g)].map(m => m[1]);
  const mainDescs = descs.concat(ldDescs.filter(d => d.indexOf('二十四節気') !== -1));   // 暦の中身を説明している4つ（構造化データはアプリの説明）
  if (mainDescs.length !== 4) problems.push('説明文（description・og・twitter・構造化データのアプリ）が4つそろっていません（' + mainDescs.length + '）');
  for (const d of mainDescs) if (d.indexOf('独自の天文計算') === -1) problems.push('説明文に「独自の天文計算」がありません: ' + d.slice(0, 30));
  for (const d of descs.concat(ldDescs)) if (DESC_NG.some(k => d.indexOf(k) !== -1)) problems.push('説明文に照らし合わせ先の名前があります: ' + d.slice(0, 30));
  // 4) どの <script> も文法として正しい（JSON などの型つきは除く）
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
  let m, n = 0;
  while ((m = re.exec(out))) {
    const attrs = m[1];
    if (/\bsrc=/.test(attrs)) continue;
    const t = /\btype="([^"]*)"/.exec(attrs);
    if (t && !/^(text\/javascript|module)$/.test(t[1])) continue;
    n++;
    try { new vm.Script(m[2], { filename: 'script#' + n }); } catch (e) { problems.push('<script> ' + n + ' 個目が文法として正しくありません: ' + e.message); }
  }
  return problems;
}

function copySite(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (src === ROOT && SKIP.has(ent.name)) continue;
    const s = path.join(src, ent.name), d = path.join(dst, ent.name);
    if (ent.isDirectory()) copySite(s, d);
    else if (ent.isFile()) fs.copyFileSync(s, d);
    else if (ent.isSymbolicLink()) fs.symlinkSync(fs.readlinkSync(s), d);
  }
}

const kb = n => Math.round(n / 1024).toLocaleString('en-US') + 'KB';

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  let built;
  try {
    built = transform(html);
    const problems = verify(html, built);
    if (problems.length) fail('\n  ・' + problems.join('\n  ・'));
  } catch (e) {
    console.error('✖ build-dist: ' + e.message + '\n  本番には出しません。index.html を直してから、もう一度。');
    process.exit(1);
  }
  const before = Buffer.byteLength(html), after = Buffer.byteLength(built.out), panel = Buffer.byteLength(built.panel);
  if (!CHECK_ONLY) {
    fs.rmSync(DIST, { recursive: true, force: true });
    copySite(ROOT, DIST);
    fs.writeFileSync(path.join(DIST, 'index.html'), built.out);
    fs.mkdirSync(path.join(DIST, 'dev'), { recursive: true });
    fs.writeFileSync(path.join(DIST, 'dev', 'panel-' + built.version + '.js'), built.panel);
    fs.writeFileSync(path.join(DIST, '.nojekyll'), '');
  }
  console.log('✔ build-dist' + (CHECK_ONLY ? '（点検だけ）' : '') + ': ' + built.version +
    ' index.html ' + kb(before) + ' → ' + kb(after) + '（開発者パネル ' + kb(panel) + ' は dev/panel-' + built.version + '.js へ）');
}
