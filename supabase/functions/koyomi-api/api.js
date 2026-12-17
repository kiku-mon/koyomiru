// こよみる 暦API（読むだけ）v1 の中身  2026-12-17
// 【権威】2026-12-17 きくモンさん「もう作っちゃえばいいんじゃないの？作って、相手が企業だと思った感じで作っとけよ」
// 決めたこと：
//   ・読むだけ。日付を渡すと、二十四節気・七十二候（読み・意味・期間）・旧暦・次の節気を返す
//   ・暦の計算は koyomi-core.gen.js（index.html から写した物。手で直さない）。暦の正は index.html の1か所
//   ・鍵（APIキー）がないと使えない。鍵は表に「ハッシュだけ」置く。回数の上限は鍵ごと（1分・1日）
//   ・止めるスイッチ：Supabaseの秘密 KOYOMI_API_MODE=closed で全部止まる（health も closed を返す）。鍵1本だけ止めるのは表の status
//   ・道（パス）は /v1/... で版を固定。v1 の中では、項目を足すことはあっても、消したり意味を変えたりしない
//   ・エラーは { error: { code, message, message_ja }, request_id } の形で返す
//   ・ログに鍵そのものは書かない（先頭12文字だけ。表の key_prefix と同じ）
import * as K from './koyomi-core.gen.js';

export const API_VERSION = '1';
export const MIN_DATE = '1900-01-01';
export const MAX_DATE = '2100-12-31';
export const MAX_RANGE_DAYS = 31;
const DEFAULT_TZ = 'Asia/Tokyo';
const DAY = 86400000;

const PHASE = { 1: ['初候', 'しょこう'], 2: ['次候', 'じこう'], 3: ['末候', 'まっこう'] };
const PHASE_ROMAJI = { 1: 'Shokō', 2: 'Jikō', 3: 'Makkō' };
const PHASE_ZH = { 1: ['一候', 'yī hòu'], 2: ['二候', 'èr hòu'], 3: ['三候', 'sān hòu'] };   // 中国での呼び方

// v1.1（2026-12-17）中国語名・ピンイン・ローマ字を足した。表は index.html の NIJUSHISEKKI_INTL・SHICHIJUNI_KOU_INTL（写し）
// 【権威】2026-12-17 きくモンさん「中国語で表記したら相手が自分に合わせてくれてるんだなって感じると思うし、ローマ字表記もあっても別にいいと思うね」
const asciiOf = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // ō→o（長音記号が出せない機械向け）
function sekkiIntl(name) {
  const t = K.NIJUSHISEKKI_INTL[name];
  if (!t) throw new Error('intl_missing ' + name);
  return { name_zh: t.zh, name_zh_pinyin: t.pinyin, reading_romaji: t.romaji, reading_romaji_ascii: asciiOf(t.romaji) };
}
function kouIntl(sekki, order) {
  const t = K.SHICHIJUNI_KOU_INTL.find((x) => x.sekki === sekki && x.order === order);
  if (!t) throw new Error('intl_missing ' + sekki + order);
  return t;
}
const MONTH_NAME = ['', '睦月', '如月', '弥生', '卯月', '皐月', '水無月', '文月', '葉月', '長月', '神無月', '霜月', '師走'];
const MONTH_NAME_READING = ['', 'むつき', 'きさらぎ', 'やよい', 'うづき', 'さつき', 'みなづき', 'ふみづき', 'はづき', 'ながつき', 'かんなづき', 'しもつき', 'しわす'];
const KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
function kanjiNum(n) {   // 1〜30
  if (n <= 10) return KANJI[n];
  if (n < 20) return '十' + KANJI[n - 10];
  return KANJI[Math.floor(n / 10)] + '十' + (n % 10 ? KANJI[n % 10] : '');
}

// ---------- 日付の道具（すべて「その日の暦の日付」。時刻は持たない） ----------
const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const msOf = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const addDays = (iso, n) => isoOf(msOf(iso) + n * DAY);
const diffDays = (a, b) => Math.round((msOf(b) - msOf(a)) / DAY);

export function parseDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;   // 2月30日など
  return s;
}
export function validTz(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(0); return true; } catch (e) { return false; }
}
export function todayIn(tz, nowMs) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(nowMs));
  const g = (t) => p.find((x) => x.type === t).value;
  return g('year') + '-' + g('month') + '-' + g('day');
}

// 節気・候の番号（立春の初候＝1 … 大寒の末候＝72、立春＝1 … 大寒＝24）
function sekkiNumber(name) { return ((K.NIJUSHISEKKI_ORDER.indexOf(name) - 2 + 24) % 24) + 1; }

// 節気に入る時刻（日本時間、分まで）。日付は計算の答えに合わせる（前後の年から、その日に当たるものを選ぶ）
function sekkiTime(name, dateIso) {
  const lon = K.NIJUSHISEKKI_SOLAR_LONGITUDE[name], y = +dateIso.slice(0, 4);
  for (const yy of [y - 1, y, y + 1]) {
    const ms = (K.calcNijushiSekkiJulianDate(yy, lon) - 2440587.5) * DAY + 9 * 3600000;
    if (isoOf(ms) === dateIso) {
      const t = new Date(Math.round(ms / 60000) * 60000);
      return t.toISOString().slice(0, 16) + '+09:00';
    }
  }
  return null;
}

const cache = new Map();
// 1日分の暦（日本の暦。日付の区切りは日本時間）
export function koyomiDay(iso) {
  if (cache.has(iso)) return cache.get(iso);
  const d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  const k = K.getCurrentShichijuniKou(d);
  const lu = K.koyomiLunarDate(d);
  if (!k || !lu) throw new Error('calc_failed');
  const sekkiStart = addDays(iso, -(k.sekkiDay - 1));
  const sekkiEnd = addDays(sekkiStart, k.sekkiTotalDays - 1);
  const kouStart = addDays(iso, -(k.dayInKou - 1));
  const kouEnd = addDays(kouStart, k.totalDays - 1);
  const nextName = K.NIJUSHISEKKI_ORDER[(K.NIJUSHISEKKI_ORDER.indexOf(k.sekkiName) + 1) % 24];
  const nextDate = addDays(sekkiEnd, 1);
  const sNo = sekkiNumber(k.sekkiName);
  const lunarLabel = '旧暦' + (lu.leap ? '閏' : '') + kanjiNum(lu.month) + '月' + kanjiNum(lu.day) + '日';
  const sI = sekkiIntl(k.sekkiName), kI = kouIntl(k.sekkiName, k.kouOrder), nI = sekkiIntl(nextName);
  const r = {
    date: iso,
    sekki: {
      number: sNo,
      name: k.sekkiName,
      reading: K.getNijushiSekkiReading(k.sekkiName),
      meaning: K.getNijushiSekkiDesc(k.sekkiName),
      start_date: sekkiStart,
      start_time: sekkiTime(k.sekkiName, sekkiStart),
      end_date: sekkiEnd,
      day: k.sekkiDay,
      days: k.sekkiTotalDays,
      name_zh: sI.name_zh,
      name_zh_pinyin: sI.name_zh_pinyin,
      reading_romaji: sI.reading_romaji,
      reading_romaji_ascii: sI.reading_romaji_ascii
    },
    kou: {
      number: (sNo - 1) * 3 + k.kouOrder,
      phase: PHASE[k.kouOrder][0],
      phase_reading: PHASE[k.kouOrder][1],
      name: k.name,
      reading: k.reading,
      meaning: k.desc,
      start_date: kouStart,
      end_date: kouEnd,
      day: k.dayInKou,
      days: k.totalDays,
      phase_romaji: PHASE_ROMAJI[k.kouOrder],
      reading_romaji: kI.romaji,
      reading_romaji_ascii: asciiOf(kI.romaji),
      // 中国の七十二候で、同じ節気・同じ順番に置かれている候（日本の候の訳ではない）
      china: {
        name: kI.zh,
        pinyin: kI.pinyin,
        sekki: sI.name_zh,
        phase: PHASE_ZH[k.kouOrder][0],
        phase_pinyin: PHASE_ZH[k.kouOrder][1],
        label: sI.name_zh + PHASE_ZH[k.kouOrder][0] + ' ' + kI.zh
      }
    },
    lunar: {
      year: lu.year,
      month: lu.month,
      day: lu.day,
      leap: !!lu.leap,
      month_name: MONTH_NAME[lu.month],
      month_name_reading: MONTH_NAME_READING[lu.month],
      label: lunarLabel,
      label_short: '旧' + (lu.leap ? '閏' : '') + lu.month + '/' + lu.day
    },
    next_sekki: {
      number: sekkiNumber(nextName),
      name: nextName,
      reading: K.getNijushiSekkiReading(nextName),
      date: nextDate,
      time: sekkiTime(nextName, nextDate),
      days_until: diffDays(iso, nextDate),
      name_zh: nI.name_zh,
      name_zh_pinyin: nI.name_zh_pinyin,
      reading_romaji: nI.reading_romaji,
      reading_romaji_ascii: nI.reading_romaji_ascii
    },
    display: {
      title: k.name + '（' + k.reading + '）',
      subtitle: k.desc,
      footnote: k.sekkiName + ' ' + PHASE[k.kouOrder][0] + '・' + lunarLabel,
      // そのまま画面に出せる、中国語とローマ字の見出し
      zh: {
        title: kI.zh + '（' + kI.pinyin + '）',
        subtitle: sI.name_zh + ' ' + PHASE_ZH[k.kouOrder][0] + '（' + sI.name_zh_pinyin + ' ' + PHASE_ZH[k.kouOrder][1] + '）'
      },
      romaji: {
        title: kI.romaji,
        subtitle: sI.reading_romaji + ', ' + PHASE_ROMAJI[k.kouOrder]
      }
    }
  };
  if (cache.size > 5000) cache.clear();
  cache.set(iso, r);
  return r;
}

// ---------- HTTP ----------
const MSG = {
  missing_api_key: [401, 'API key is required. Send it in the X-API-Key header.', 'APIキーがありません。X-API-Key ヘッダーで送ってください。'],
  invalid_api_key: [401, 'API key is not valid.', 'APIキーが正しくありません。'],
  key_revoked: [403, 'This API key has been revoked.', 'このAPIキーは止められています。'],
  key_expired: [403, 'This API key has expired.', 'このAPIキーは期限が切れています。'],
  rate_limited: [429, 'Too many requests per minute. Retry after the time in the Retry-After header.', '1分あたりの回数の上限です。Retry-After の秒数のあとで、もう一度送ってください。'],
  quota_exceeded: [429, 'Daily request quota exceeded. It resets at 00:00 JST.', '1日の回数の上限です。日本時間の0時に戻ります。'],
  invalid_date: [400, 'date must be a real calendar date in YYYY-MM-DD format.', 'date は YYYY-MM-DD の形の、ある日付にしてください。'],
  date_out_of_range: [400, 'date must be between ' + MIN_DATE + ' and ' + MAX_DATE + '.', 'date は ' + MIN_DATE + ' から ' + MAX_DATE + ' までです。'],
  invalid_timezone: [400, 'tz must be an IANA time zone name such as Asia/Tokyo.', 'tz は Asia/Tokyo のような名前にしてください。'],
  invalid_range: [400, 'from must be on or before to.', 'from は to と同じか、それより前の日にしてください。'],
  range_too_large: [400, 'The range can be at most ' + MAX_RANGE_DAYS + ' days.', '期間は ' + MAX_RANGE_DAYS + ' 日までです。'],
  missing_parameter: [400, 'from and to are required.', 'from と to が要ります。'],
  not_found: [404, 'Not found. See the documentation for available endpoints.', 'その道（パス）はありません。'],
  method_not_allowed: [405, 'Only GET is supported.', 'GET だけ使えます。'],
  service_unavailable: [503, 'The service is temporarily unavailable.', 'ただいま止めています。しばらくしてから、もう一度お試しください。'],
  internal_error: [500, 'Internal error.', '中で失敗しました。']
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'X-API-Key, Authorization, Content-Type',
  'Access-Control-Expose-Headers': 'X-Request-Id, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, X-Quota-Limit, X-Quota-Remaining, Retry-After',
  'Access-Control-Max-Age': '86400'
};

function json(status, body, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }, CORS, extra || {})
  });
}
function err(code, rid, extra) {
  const m = MSG[code] || MSG.internal_error;
  return json(m[0], { error: { code, message: m[1], message_ja: m[2] }, request_id: rid }, Object.assign({ 'X-Request-Id': rid, 'Cache-Control': 'no-store' }, extra || {}));
}

export async function sha256Hex(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// deps: { mode():string, checkKey(hash):Promise<object>, now():number, log(obj) }
export function createHandler(deps) {
  const now = deps.now || (() => Date.now());
  const log = deps.log || (() => {});
  return async function handle(req) {
    const rid = crypto.randomUUID();
    const url = new URL(req.url);
    // Supabase では /koyomi-api/v1/... で届く（/functions/v1 は前で外れる）
    const p = url.pathname.replace(/^\/functions\/v1/, '').replace(/^\/koyomi-api/, '').replace(/\/+$/, '') || '/';
    const t0 = now();
    let res, keyPrefix = '';
    try {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      if ((deps.mode() || 'open') === 'closed') { res = err('service_unavailable', rid, { 'Retry-After': '3600' }); return res; }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res = err('method_not_allowed', rid, { Allow: 'GET, OPTIONS' }); return res; }
      if (p === '/v1/health') { res = json(200, { status: 'ok', api_version: API_VERSION, data_version: K.DATA_VERSION }, { 'X-Request-Id': rid, 'Cache-Control': 'no-store' }); return res; }
      if (p !== '/v1/day' && p !== '/v1/days') { res = err('not_found', rid); return res; }

      // 鍵
      let key = req.headers.get('x-api-key') || '';
      const auth = req.headers.get('authorization') || '';
      if (!key && /^Bearer\s+/i.test(auth)) key = auth.replace(/^Bearer\s+/i, '').trim();
      if (!key) { res = err('missing_api_key', rid, { 'WWW-Authenticate': 'ApiKey' }); return res; }
      keyPrefix = key.slice(0, 12);
      if (key.length > 200 || !/^[A-Za-z0-9_\-]+$/.test(key)) { res = err('invalid_api_key', rid); return res; }

      // 入力を先に確かめる（まちがった呼び出しで回数を減らさない）
      const q = url.searchParams;
      const tz = q.get('tz') || DEFAULT_TZ;
      if (!validTz(tz)) { res = err('invalid_timezone', rid); return res; }
      let dates;
      if (p === '/v1/day') {
        const raw = q.get('date');
        const d = raw == null || raw === '' ? todayIn(tz, now()) : parseDate(raw);
        if (!d) { res = err('invalid_date', rid); return res; }
        if (d < MIN_DATE || d > MAX_DATE) { res = err('date_out_of_range', rid); return res; }
        dates = [d];
      } else {
        const f = q.get('from'), t = q.get('to');
        if (!f || !t) { res = err('missing_parameter', rid); return res; }
        const a = parseDate(f), b = parseDate(t);
        if (!a || !b) { res = err('invalid_date', rid); return res; }
        if (a < MIN_DATE || b > MAX_DATE) { res = err('date_out_of_range', rid); return res; }
        if (a > b) { res = err('invalid_range', rid); return res; }
        if (diffDays(a, b) + 1 > MAX_RANGE_DAYS) { res = err('range_too_large', rid); return res; }
        dates = []; for (let x = a; x <= b; x = addDays(x, 1)) dates.push(x);
      }

      let c;
      try { c = await deps.checkKey(await sha256Hex(key)); }
      catch (e) { log({ rid, at: 'checkKey', e: String(e && e.message || e) }); res = err('service_unavailable', rid, { 'Retry-After': '60' }); return res; }
      const rl = {};
      if (c && c.limit_min != null) {
        rl['X-RateLimit-Limit'] = String(c.limit_min);
        rl['X-RateLimit-Remaining'] = String(Math.max(0, c.remaining_min));
        rl['X-RateLimit-Reset'] = String(c.reset_min_sec);
        rl['X-Quota-Limit'] = String(c.limit_day);
        rl['X-Quota-Remaining'] = String(Math.max(0, c.remaining_day));
      }
      if (!c || !c.ok) {
        const code = (c && MSG[c.code]) ? c.code : 'invalid_api_key';
        if (code === 'rate_limited') rl['Retry-After'] = String(c.reset_min_sec || 60);
        if (code === 'quota_exceeded') rl['Retry-After'] = String(c.reset_day_sec || 3600);
        res = err(code, rid, rl); return res;
      }

      const meta = { api_version: API_VERSION, data_version: K.DATA_VERSION, calendar: 'ja', tz };
      const fixed = p === '/v1/days' || (q.get('date') || '') !== '';
      const headers = Object.assign({ 'X-Request-Id': rid, 'Cache-Control': fixed ? 'private, max-age=86400' : 'private, max-age=300' }, rl);
      if (p === '/v1/day') res = json(200, Object.assign({}, koyomiDay(dates[0]), { meta }), headers);
      else res = json(200, { from: dates[0], to: dates[dates.length - 1], days: dates.map(koyomiDay), meta }, headers);
      return res;
    } catch (e) {
      log({ rid, at: 'handle', e: String(e && e.message || e) });
      res = err('internal_error', rid);
      return res;
    } finally {
      if (res) log({ rid, path: p, status: res.status, key: keyPrefix, ms: now() - t0 });
    }
  };
}
