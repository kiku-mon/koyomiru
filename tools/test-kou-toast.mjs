#!/usr/bin/env node
// 「新しい候へ」の知らせの点検（v0.100.78〜）。候が変わってから最初に開いた1回だけ出るか。
// 【権威】2027-01-01 本人「光が変わった時に出るもんだと思ってるのに…4日目とかでも新しい候とか出ちゃう」
// 使い方：node tools/test-kou-toast.mjs （通れば 0、だめなら 1）
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// index.html から関数を1つ取り出す（かっこの対応で終わりを見つける）
function fnSrc(sig) {
  const i = html.indexOf(sig);
  if (i < 0) throw new Error('見つからない：' + sig);
  let d = 0, j = html.indexOf('{', i);
  for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}') { d--; if (d === 0) break; } }
  return html.slice(i, j + 1);
}
const waitLine = (html.match(/var KOYOMI_KOU_TOAST_WAIT_TRIES = \d+;/) || [])[0];
const src = [waitLine, fnSrc('function koyomiKouSeenMerge('), fnSrc('function checkShichijuniKouChangeAndShowToast(')].join('\n');

let fails = 0, n = 0;
const ok = (cond, name) => { n++; if (!cond) { fails++; console.log('NG ' + name); } };

// 候を決める：日付（YYYY-MM-DD）から候の id を返す。5日ごとに候が変わる見本
const KOUS = [['2027-01-01', '冬至_3'], ['2027-01-05', '小寒_1'], ['2027-01-10', '小寒_2'], ['2027-01-15', '小寒_3']];
function kouOf(d) { let k = KOUS[0][1]; KOUS.forEach(([from, id]) => { if (d >= from) k = id; }); return { id: k, icon: '🌱', name: '見本の候', reading: 'みほん' }; }

function env(opt) {
  opt = opt || {};
  const timers = [];
  const ctx = {
    Date, Math, JSON, String, console,
    toasts: [], saves: 0,
    today: opt.today || '2027-01-01',
    nowIso: opt.nowIso || '2027-01-01T01:00:00.000Z',
    allSettings: { season: Object.assign({ lastKouId: null, lastKouSeenAt: null, showKouToast: true }, opt.season || {}) },
  };
  ctx.window = {
    _cloudAuthInitialChecked: opt.authChecked !== false,
    _cloudIsLoggedIn: !!opt.loggedIn,
    _koyomiSettingsPulledOnce: !!opt.pulled,
    _koyomiTodayShownNow: !!opt.todayShown,
  };
  ctx.showToast = (t) => ctx.toasts.push(t);
  ctx.saveAllSettings = () => { ctx.saves++; };
  ctx.getCurrentShichijuniKou = () => kouOf(ctx.today);
  ctx.setTimeout = (f) => { timers.push(f); };
  ctx.runTimers = (max) => { let c = 0; while (timers.length && c < (max || 100)) { timers.shift()(); c++; } return c; };
  vm.createContext(ctx);
  vm.runInContext(src.replace(/new Date\(\)\.toISOString\(\)/g, 'nowIso'), ctx);
  ctx.open = () => vm.runInContext('checkShichijuniKouChangeAndShowToast()', ctx);
  return ctx;
}
const AT = '2027-01-01T01:00:00.000Z';

// ① 初めて開いた（見た候なし）→ 出さない・記録する
{ const e = env(); e.open(); ok(e.toasts.length === 0, '初めては出さない'); ok(e.allSettings.season.lastKouId === '冬至_3' && e.allSettings.season.lastKouSeenAt, '初めては記録する'); }
// ② 同じ日に何度も開く → 出さない・書かない
{ const e = env({ season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); e.open(); e.open(); ok(e.toasts.length === 0, '同じ日に3回開いても出さない'); ok(e.saves === 0, '同じ候なら書かない（クラウドへも送らない）'); }
// ③ 同じ候の4日目 → 出さない
{ const e = env({ today: '2027-01-04', season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); ok(e.toasts.length === 0, '同じ候の4日目は出さない'); }
// ④ 候が変わって最初に開く → 1回だけ。続けて開いても出ない
{ const e = env({ today: '2027-01-05', nowIso: '2027-01-05T00:30:00.000Z', season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); ok(e.toasts.length === 1, '候が変わった最初は1回出す'); e.open(); e.open(); ok(e.toasts.length === 1, '2回目からは出さない'); ok(e.allSettings.season.lastKouId === '小寒_1' && e.allSettings.season.lastKouSeenAt === '2027-01-05T00:30:00.000Z', '新しい候と時刻を記録'); }
// ⑤ 何日も開かず、候を2つ飛ばした → 1回だけ
{ const e = env({ today: '2027-01-12', season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); e.open(); ok(e.toasts.length === 1, '何日も空けても1回だけ'); }
// ⑥ 知らせを切っている → 出さないが記録は進む
{ const e = env({ today: '2027-01-05', season: { lastKouId: '冬至_3', lastKouSeenAt: AT, showKouToast: false } }); e.open(); ok(e.toasts.length === 0 && e.allSettings.season.lastKouId === '小寒_1', '切っているときは出さずに記録'); }
// ⑦ 前の版の記録（見た時刻なし）→ 出さずに記録だけ直す
{ const e = env({ today: '2027-01-04', season: { lastKouId: '大雪_1' } }); e.open(); ok(e.toasts.length === 0, '見た時刻の無い前の記録では出さない'); ok(e.allSettings.season.lastKouSeenAt, '前の記録に時刻を付ける'); }
// ⑧ 起動した瞬間に今日の一回が出ていた日 → 前と同じく控える（待っている間に出た分は数えない）
{ const e = env({ today: '2027-01-05', todayShown: true, season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); ok(e.toasts.length === 0, '今日の一回が先に出た日は控える'); }
{ const e = env({ today: '2027-01-05', authChecked: false, season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); e.window._koyomiTodayShownNow = true; e.window._cloudAuthInitialChecked = true; e.runTimers(); ok(e.toasts.length === 1, '待っている間に今日の一回が出ても、起動した瞬間の値で決める'); }
// ⑨ ログインしていない → ログインの確かめが終われば、手元の設定で決める
{ const e = env({ today: '2027-01-05', authChecked: false, season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); ok(e.toasts.length === 0, 'ログインの確かめ前は決めない'); e.window._cloudAuthInitialChecked = true; e.runTimers(); ok(e.toasts.length === 1, 'ログインしていなければ手元で決める'); }
// ⑩ ログインしている → クラウドの設定を取り込んでから決める（別の端末で見た候なら、この端末でも出さない）
{ const e = env({ today: '2027-01-05', loggedIn: true, pulled: false, season: { lastKouId: '冬至_3', lastKouSeenAt: AT } });
  e.open(); ok(e.toasts.length === 0 && e.saves === 0, '取り込み前は決めない・書かない');
  e.allSettings.season.lastKouId = '小寒_1'; e.allSettings.season.lastKouSeenAt = '2027-01-05T00:10:00.000Z'; e.window._koyomiSettingsPulledOnce = true;
  e.runTimers(); ok(e.toasts.length === 0, '別の端末で見た候は、この端末でも出さない'); }
// ⑪ ログインしているが取り込みが返らない → 15秒で手元の設定で決める（止まらない）
{ const e = env({ today: '2027-01-05', loggedIn: true, pulled: false, season: { lastKouId: '冬至_3', lastKouSeenAt: AT } }); e.open(); const c = e.runTimers(100); ok(c === 30 && e.toasts.length === 1, '取り込みが返らなくても15秒で決める'); }

// ⑫ 取り込みのとき：手元とクラウドで新しい方を残す
const M = vm.runInContext('koyomiKouSeenMerge', (() => { const c = { console }; vm.createContext(c); vm.runInContext(src, Object.assign(c, { window: {} })); return c; })());
const L = { id: '小寒_1', at: '2027-01-05T00:30:00.000Z' };
ok(M(L, { id: '冬至_3', at: '2027-01-01T01:00:00.000Z' })?.id === '小寒_1', 'クラウドの古い控えでは戻らない（今回の不具合）');
ok(M(L, { id: '冬至_3' })?.localWins === true, 'クラウドに時刻が無ければ手元を残す');
ok(M(L, null)?.localWins === true, 'クラウドに季節の設定が無ければ手元を残す');
ok(M(L, { id: '小寒_2', at: '2027-01-10T00:00:00.000Z' }) === null, 'クラウドの方が新しければクラウド');
ok(M(L, { id: '小寒_1', at: L.at }) === null, '同じならクラウドのまま（送り返さない）');
ok(M({ id: '冬至_3', at: null }, { id: '大雪_1' }) === null, '手元に時刻が無ければクラウドのまま');
ok(M({ id: '', at: L.at }, null) === null, '候の無い手元は使わない');

// ⑬ 取り込みの処理が、クラウド側を取り込んだ中身そのもので比べ、手元が新しければ送り返す
const pull = fnSrc('async function unifiedPullSettings(');
ok(/koyomiKouSeenMerge\(_localKouSeen, _cloudSeason/.test(pull) && /r\.data\.data\.season/.test(pull), '取り込みで見た候の新しい方を残す');
ok(/_kouSeenNewer && _kouSeenNewer\.localWins/.test(pull), '手元が新しければクラウドへ送り返す');
ok(pull.indexOf('var _localKouSeen') >= 0 && pull.indexOf('var _localKouSeen') < pull.indexOf('Object.assign(allSettings[topKey]'), '上書きの前に手元を控える');

console.log((fails ? 'だめ ' : 'OK ') + (n - fails) + '/' + n);
process.exit(fails ? 1 : 0);
