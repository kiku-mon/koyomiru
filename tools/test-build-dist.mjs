// 本番に出すもの（tools/build-dist.mjs）の点検（v0.100.3〜）。push の前と、本番に出す前に流す。
// 外すのは開発者パネルだけで、ほかは1文字も変えない・管理者が開いたら取りに行ける・古い端末が版を読める、を確かめる。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { transform, verify, findPanel, STUB, NOT_IN_PROD, DESC_NG } from './build-dist.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let pass = 0, failN = 0;
const ok = (c, name, why) => { if (c) pass++; else { failN++; console.error('❌ ' + name + (why ? ': ' + why : '')); } };
const throws = fn => { try { fn(); return ''; } catch (e) { return e.message; } };

// ① 本物の index.html で、変換と点検が通る
const built = transform(html);
const problems = verify(html, built);
ok(problems.length === 0, '① 本物の index.html の変換と点検', problems.join(' / '));
ok(Buffer.byteLength(built.out) < Buffer.byteLength(html) - 1024 * 1024, '① 1MB以上軽くなる');
ok(/^function showDebugLog\(_initOnly\) \{/.test(built.panel) && /\n\}\n$/.test(built.panel.split('// ===== v0.100.4: 暦の検算')[0]), '① パネルは showDebugLog で始まる（頭からおしりまで）');

// ①b v0.100.4：暦の検算の中身はパネルの側にあり、本番の index.html には入口だけが残る
ok(NOT_IN_PROD.every(k => built.panel.indexOf(k) !== -1), '①b 検算の中身はパネルの側にある');
ok(NOT_IN_PROD.every(k => built.out.indexOf(k) === -1), '①b 本番の index.html に検算の中身が無い');
ok(/function koyomiCheckOpen\(/.test(built.out) && /function koyomiAutoSelfCheckLater\(/.test(built.out) && /onclick="koyomiCheckOpen\(\)"/.test(built.out), '①b 本番の index.html に検算の入口がある');
ok(/function koyomiCheckAreaRender\(/.test(built.panel) && !/function koyomiCheckAreaRender\(/.test(built.out), '①b 検算の画面を描く部品はパネルの側');
{ // 検算の中身が目印の外に戻ったら止まる
  const leaked = html.replace('// @@DEV-PANEL-START\n', "var KOYOMI_NAOJ_REF = {};\n// @@DEV-PANEL-START\n");
  ok(verify(leaked, transform(leaked)).some(p => /検算の中身/.test(p)), '①b 検算の中身が本番に出そうなら止まる');
  const bad = html.replace('雑節などの暦が、月間カレンダー', '雑節など、国立天文台の暦が、月間カレンダー');
  ok(bad !== html && verify(bad, transform(bad)).some(p => /照らし合わせ先/.test(p)), '①b 説明文に照らし合わせ先の名前が戻ったら止まる');
}

// ② 古い端末の読み方（_checkForNewVersion と同じ正規表現）で、本番の index.html から同じ版が読める
const oldWay = built.out.match(/APP_VERSION = '(v[0-9.]+)'/);
ok(oldWay && oldWay[1] === built.version, '② 古い端末の読み方で版が読める');

// ③ 目印が無い・2つある・順番が逆・間に別のものがある → 止まる（本番に出さない）
const S = '// @@DEV-PANEL-START\n', E = '// @@DEV-PANEL-END';
ok(/ちょうど1つ/.test(throws(() => transform(html.replace(S, '')))), '③ START が無いと止まる');
ok(/ちょうど1つ/.test(throws(() => transform(html.replace(E, '')))), '③ END が無いと止まる');
ok(/ちょうど1つ/.test(throws(() => transform(html + '\n' + S))), '③ START が2つあると止まる');
ok(/showDebugLog/.test(throws(() => transform(html.replace(S + 'function showDebugLog', S + 'function x(){}\nfunction showDebugLog')))), '③ 間に別の関数があると止まる');
ok(/APP_VERSION/.test(throws(() => transform(html.replace(/APP_VERSION = '(v[0-9.]+)'/, "APP_VERSION = \"$1\"")))), '③ 版の書き方が変わると止まる');
{ // 文法の誤りは verify で見つかる
  const broken = html.replace('function _koyomiNotifyOpenTask(', 'function _koyomiNotifyOpenTask(( ');
  if (broken !== html) { const b = transform(broken); ok(verify(broken, b).some(p => /文法/.test(p)), '③ 文法の誤りを見つける'); }
}

// ④ 点検の組み直し（index.html の _stAllSrc）が、build-dist と同じやり方で目印の間を戻す
{
  const m = /function _stAllSrc\(\) \{[\s\S]*?\n\}\n/.exec(built.panel);
  ok(!!m, '④ パネルの中に _stAllSrc がある');
  if (m) {
    // 本番の画面をまねる：index.html の <script> の本文たち＋差し込んだパネル
    const scripts = [];
    const re = /<script([^>]*)>([\s\S]*?)<\/script>/g; let x;
    while ((x = re.exec(built.out))) scripts.push({ textContent: x[2], hasAttribute: () => false });
    scripts.push({ textContent: built.panel, hasAttribute: a => a === 'data-koyomi-dev-panel' });
    const ctx = vm.createContext({ window: { _koyomiDevPanelSrc: built.panel }, document: { querySelectorAll: () => scripts }, Array, RegExp });
    vm.runInContext(m[0] + ';this.r = _stAllSrc();', ctx);
    const want = []; const re2 = /<script([^>]*)>([\s\S]*?)<\/script>/g;
    while ((x = re2.exec(html))) want.push(x[2]);
    ok(ctx.r === want.join('\n'), '④ 本番で組み直した文が、もとの index.html の文と1文字も違わない');
    // 手元（パネルを後から読まない）では、今までどおり全部をそのままつなぐ
    const ctx2 = vm.createContext({ window: {}, document: { querySelectorAll: () => want.map(t => ({ textContent: t, hasAttribute: () => false })) }, Array, RegExp });
    vm.runInContext(m[0] + ';this.r = _stAllSrc();', ctx2);
    ok(ctx2.r === want.join('\n'), '④ 手元では今までどおり');
  }
}

// ⑤ 代わり（STUB）の動き：管理者でなければ何もしない／管理者なら取りに行き、差し込み、本物のパネルが開く／失敗したら次にまた取りに行く
async function stubRun({ admin, responses }) {
  const log = { fetches: [], toasts: [], opened: 0 };
  const scripts = [{ textContent: STUB, parentNode: null, nextSibling: null }];
  const parent = { insertBefore(el) { scripts.push(el); vm.runInContext(el.textContent, ctx); } };
  scripts[0].parentNode = parent;
  const win = {};
  const ctx = vm.createContext({
    APP_VERSION: 'v9.9.9', window: win, Array, Error, Promise,
    isKoyomiruAdminMode: () => admin,
    showToast: (m) => log.toasts.push(m),
    fetch: (u) => { log.fetches.push(u); const r = responses.shift(); return r instanceof Error ? Promise.reject(r) : Promise.resolve(r); },
    document: { querySelectorAll: () => scripts, createElement: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, textContent: '' }), body: { appendChild(el) { parent.insertBefore(el); } } },
    __open: () => { log.opened++; }
  });
  vm.runInContext(STUB + ';window.showDebugLog = showDebugLog; this.__getShow = function(){ return showDebugLog; };', ctx);
  // 本物のパネルの代わり：開いたら数える（最上位の関数として、代わりを上書きする）
  return { ctx, log, open: async () => { vm.runInContext('showDebugLog()', ctx); await new Promise(r => setTimeout(r, 20)); } };
}
const fakePanel = { ok: true, status: 200, text: async () => 'function showDebugLog(_initOnly) { if (!_initOnly) __open(); }\nwindow.showDebugLog = showDebugLog;\n' };
{
  const t = await stubRun({ admin: false, responses: [fakePanel] });
  await t.open();
  ok(t.log.fetches.length === 0 && t.log.opened === 0, '⑤ 管理者でなければ取りに行かない・何も出さない');
  vm.runInContext('showDebugLog(true)', t.ctx);
  ok(t.log.fetches.length === 0, '⑤ 起動時の showDebugLog(true) では取りに行かない');
}
{
  const t = await stubRun({ admin: true, responses: [fakePanel] });
  await t.open();
  ok(t.log.fetches.length === 1 && t.log.fetches[0] === '/dev/panel-v9.9.9.js', '⑤ 管理者なら今の版のパネルを取りに行く', JSON.stringify(t.log.fetches));
  ok(t.log.opened === 1, '⑤ 取ってきた本物のパネルが開く');
  await t.open();
  ok(t.log.fetches.length === 1 && t.log.opened === 2, '⑤ 2回目からは取りに行かずにすぐ開く');
}
{
  const t = await stubRun({ admin: true, responses: [new Error('電波なし'), fakePanel] });
  await t.open();
  ok(t.log.opened === 0 && t.log.toasts.some(m => /読み込めませんでした/.test(m)), '⑤ 取れなければ、そう伝える');
  await t.open();
  ok(t.log.fetches.length === 2 && t.log.opened === 1, '⑤ 次に開いたときに取りに行き直す');
}
{
  const t = await stubRun({ admin: true, responses: [{ ok: false, status: 404, text: async () => '' }] });
  await t.open();
  ok(t.log.opened === 0 && t.log.toasts.some(m => /404/.test(m)), '⑤ ファイルが無い（404）ときも、そう伝える');
}
{
  const t = await stubRun({ admin: true, responses: [{ ok: true, status: 200, text: async () => '<html>別のページ</html>' }] });
  await t.open();
  ok(t.log.opened === 0 && t.log.toasts.some(m => /中身が違います/.test(m)), '⑤ 別のページが返ってきたら差し込まない');
}

// ⑥ 目印は index.html の showDebugLog を正しく挟んでいる（行の頭から）
{
  const { from, to } = findPanel(html);
  ok(html.slice(from - S.length, from) === S && html.slice(to, to + E.length) === E, '⑥ 目印の位置');
}

console.log((failN ? '❌' : '✅') + ' test-build-dist: ' + pass + '/' + (pass + failN));
process.exit(failN ? 1 : 0);
