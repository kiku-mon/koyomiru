#!/usr/bin/env node
// 静的ページの来訪を数える（/koyomi-visit.js）の点検。2026-12-21〜
// 使い方：node tools/test-koyomi-visit.mjs （通れば 0、だめなら 1）
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(ROOT, 'koyomi-visit.js'), 'utf8');
const ctx = { URLSearchParams, URL, Intl, Date, Math, JSON, String, Promise, setTimeout: () => {}, console };
ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(src.replace("typeof window !== 'undefined' ? window : globalThis", 'globalThis'), ctx);
const V = ctx.koyomiPageVisit;

let fails = 0, n = 0;
const ok = (cond, name) => { n++; if (!cond) { fails++; console.log('NG ' + name); } };

function store(init) {
  const m = new Map(Object.entries(init || {}));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
}
function win(opt) {
  opt = opt || {};
  const w = {
    location: { hostname: opt.host || 'koyomiru.com', search: opt.search || '' },
    document: { referrer: opt.ref || '' },
    navigator: { userAgent: opt.ua || 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1', webdriver: !!opt.webdriver },
    crypto: { randomUUID: () => '11111111-2222-4333-8444-555555555555' }
  };
  w.self = w; w.top = opt.framed ? {} : w;
  return w;
}
const day = new Date(2026, 11, 21, 9, 0, 0);
const env = (o, ls) => ({ window: win(o), localStorage: ls || store(), now: day });

// ① 来た元
ok(V.sourceOf({ search: '?from=x' }, '', '') === 'x', 'from=x');
ok(V.sourceOf({ search: '?utm_source=note' }, '', '') === 'note', 'utm_source');
ok(V.sourceOf({ search: '?from=' + 'a'.repeat(60) }, '', '').length === 40, '長い値は40字で切る');
ok(V.sourceOf({ search: '' }, 'https://t.co/abc', '') === 'x', 't.co は x');
ok(V.sourceOf({ search: '' }, 'https://note.com/kikumon/n/1', '') === 'note', 'note.com');
ok(V.sourceOf({ search: '' }, 'https://koyomiru.com/', '') === 'inside', 'こよみるの中から');
ok(V.sourceOf({ search: '' }, 'https://example.com/', '') === 'other', 'ほかのサイト');
ok(V.sourceOf({ search: '' }, '', '') === 'direct', '参照元なし');
ok(V.sourceOf({ search: '' }, '', 'Mozilla/5.0 Discord/1.0') === 'discord', 'Discordの中のブラウザ');
ok(V.sourceOf({ search: '' }, 'https://notx.com.evil.jp/', '') === 'other', '名前が似ているだけのサイトは other');
ok(V.sourceOf({ search: '?from=x' }, 'https://note.com/', '') === 'x', 'from= を参照元より先に見る');

// ② 中身
let b = V.buildVisit('meikyoku', env({ search: '?from=x' }));
ok(b && b.row.page === 'meikyoku' && b.row.source === 'x' && b.row.visit_date === '2026-12-21', '名曲集・x・日付');
ok(b && b.row.user_id === null && b.row.is_logged_in === false && b.row.app_version === null, 'ログインの情報は送らない');
ok(b && b.row.is_dev === false && b.row.is_bot === false && b.row.is_first === true, '印の初期値');
ok(b && Object.keys(b.row).sort().join() === 'app_version,bot_reason,is_bot,is_dev,is_first,is_logged_in,page,source,tz,user_id,visit_date,visitor_id', '送る欄は決まったものだけ');

// ③ 端末の匿名IDは本体と共通。無ければ作って本体の場所に置く
let ls = store({ koyomiru_visitor_id: 'abc-123' });
ok(V.buildVisit('meikyoku', env({}, ls)).row.visitor_id === 'abc-123', '本体のIDを使う');
ls = store();
b = V.buildVisit('meikyoku', env({}, ls));
ok(b.row.visitor_id === '11111111-2222-4333-8444-555555555555' && ls.getItem('koyomiru_visitor_id') === b.row.visitor_id, '無ければ作って保存');

// ④ 開発者・機械
ok(V.buildVisit('meikyoku', env({}, store({ koyomiru_dev_visitor: '1' }))).row.is_dev === true, '開発者の端末');
b = V.buildVisit('meikyoku', env({ webdriver: true }));
ok(b.row.is_bot === true && b.row.bot_reason === '自動操作', '自動操作');
ok(V.buildVisit('meikyoku', env({ ua: 'Twitterbot/1.0' })).row.bot_reason === '巡回の名乗り', 'Twitterbot');

// ⑤ 送らないとき
ok(V.buildVisit('meikyoku', env({ host: 'localhost' })) === null, '本番でないと送らない');
ok(V.buildVisit('meikyoku', env({ framed: true })) === null, '埋め込みは送らない');
ok(V.buildVisit('app', env({})) === null, 'app は本体の名前なので使わない');
ok(V.buildVisit('Mei Kyoku', env({})) === null, 'ページ名の形がちがう');
ok(V.buildVisit('meikyoku', env({}, store({ 'koyomiru_visit_recorded_on:meikyoku': '2026-12-21' }))) === null, '今日もう数えた');
ok(V.buildVisit('meikyoku', env({}, store({ 'koyomiru_visit_recorded_on:meikyoku': '2026-12-20' }))) !== null, '昨日数えたなら今日は送る');
ok(V.buildVisit('meikyoku', env({}, store({ koyomiru_visit_recorded_on: '2026-12-21' }))) !== null, '本体を今日開いていても名曲集は別に数える');
ok(V.buildVisit('meikyoku', { window: win({}), localStorage: null, now: day }) === null, '保存できない端末では送らない');

// ⑥ 送ったあとの印
async function sendWith(status, throws) {
  const ls2 = store();
  let sent = null;
  const fetch = (url, opt) => { sent = { url, opt }; return throws ? Promise.reject(new Error('net')) : Promise.resolve({ ok: status >= 200 && status < 300, status }); };
  const r = await V.recordPageVisit('meikyoku', { window: win({ search: '?from=x' }), localStorage: ls2, now: day, fetch });
  return { r, ls2, sent };
}
let s = await sendWith(201);
ok(s.r === true && s.ls2.getItem('koyomiru_visit_recorded_on:meikyoku') === '2026-12-21', '記録できたら今日の印');
ok(/\/rest\/v1\/koyomiru_visits$/.test(s.sent.url) && JSON.parse(s.sent.opt.body).page === 'meikyoku', 'koyomiru_visits に page 付きで送る');
ok(s.ls2.getItem('koyomiru_visit_recorded_on') === null && s.ls2.getItem('koyomiru_first_visit_done') === null, '本体の印には触らない');
s = await sendWith(409);
ok(s.r === true && s.ls2.getItem('koyomiru_visit_recorded_on:meikyoku') === '2026-12-21', 'もう記録があった（409）も印');
s = await sendWith(500);
ok(s.r === false && s.ls2.getItem('koyomiru_visit_recorded_on:meikyoku') === null, '失敗は印を付けない（次に送り直す）');
s = await sendWith(0, true);
ok(s.r === false && s.ls2.getItem('koyomiru_visit_recorded_on:meikyoku') === null, 'つながらないときも黙って印なし');

// ⑦ 機械の見分けは本体と同じ答え
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const m = html.match(/function _koyomiVisitMachineHint\(nav\) \{[\s\S]*?\n\}/);
ok(!!m, '本体の機械の見分けが見つかる');
if (m) {
  const appHint = vm.runInNewContext('(' + m[0] + ')');
  const uas = [{ webdriver: true, userAgent: 'Mozilla/5.0' }, { userAgent: 'Twitterbot/1.0' }, { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' },
    { userAgent: 'Mozilla/5.0 (Linux; Android 10; CUBOT X19) Chrome/120' }, { userAgent: 'Mozilla/5.0 (iPhone) Safari/604.1' },
    { userAgent: 'HeadlessChrome/120' }, { userAgent: 'facebookexternalhit/1.1' }, {}];
  uas.forEach((u, i) => ok(appHint(u) === V.machineHint(u), '本体と同じ答え ' + i));
}

// ⑧ 名曲集ページが読み込んでいる・送り先を許している
const mk = fs.readFileSync(path.join(ROOT, 'meikyoku', 'index.html'), 'utf8');
ok(/<script src="\/koyomi-visit\.js[^"]*" data-page="meikyoku" defer><\/script>/.test(mk), '名曲集が読み込む');
ok(/connect-src 'self' https:\/\/xycuxzvejevyylwmkwsk\.supabase\.co/.test(mk), '名曲集の送り先の許可');

console.log((fails ? 'NG ' : 'OK ') + (n - fails) + '/' + n + ' 静的ページの来訪の数え方');
process.exit(fails ? 1 : 0);
