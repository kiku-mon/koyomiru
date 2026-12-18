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

// ---------- 日本語の読み上げ（v1.2、2026-12-18） ----------
// 【権威】2026-12-18 きくモンさん「こよみるで、MP3つくって、APIかURLでわたすんだろ？むりょうでつくれ」「2ねんごはどうなるの？おれにつくらせるの？じどうかできる？」
// 決めたこと：
//   ・その日の暦を1本の文にして、MP3を前もって作る（tools/build-koyomi-audio.mjs。GitHub Actions が毎週、先400日ぶんの足りない日だけ作る）
//   ・置き場は https://koyomiru.com/audio/ja/年/日付.mp3。作った日の一覧は audio/ja/manifest.json（日付→文のハッシュ）
//   ・APIは文のハッシュが一覧と合うときだけ audio_url を返す。無い日・合わない日・一覧が読めないときは null（読み上げは静かに飛ばしてもらう）
//   ・読みまちがいを避けるため、合成には読み（かな）を渡す。text は画面に出せる漢字まじりの同じ文
export const AUDIO_BASE = 'https://koyomiru.com/audio/ja/';
const WEEK_JA = ['日', '月', '火', '水', '木', '金', '土'];
const WEEK_KANA = ['にちようび', 'げつようび', 'かようび', 'すいようび', 'もくようび', 'きんようび', 'どようび'];
const MONTH_KANA = ['', 'いちがつ', 'にがつ', 'さんがつ', 'しがつ', 'ごがつ', 'ろくがつ', 'しちがつ', 'はちがつ', 'くがつ', 'じゅうがつ', 'じゅういちがつ', 'じゅうにがつ'];
// 日付の「〜日」と、日数の「〜日」（1だけちがう。日数の1日は使わない＝「あした」と言う）
const DAY_KANA = ['', 'ついたち', 'ふつか', 'みっか', 'よっか', 'いつか', 'むいか', 'なのか', 'ようか', 'ここのか', 'とおか',
  'じゅういちにち', 'じゅうににち', 'じゅうさんにち', 'じゅうよっか', 'じゅうごにち', 'じゅうろくにち', 'じゅうしちにち', 'じゅうはちにち', 'じゅうくにち', 'はつか',
  'にじゅういちにち', 'にじゅうににち', 'にじゅうさんにち', 'にじゅうよっか', 'にじゅうごにち', 'にじゅうろくにち', 'にじゅうしちにち', 'にじゅうはちにち', 'にじゅうくにち', 'さんじゅうにち', 'さんじゅういちにち'];
// 候の意味の文で、Open JTalk が読みまちがえる語（2026-12-18 に72件すべて読みを出して確かめた）
const SPEECH_FIX = [['燕', 'つばめ'], ['V字', 'ブイじ'], ['Ｖ字', 'ブイじ'], ['熟す', 'じゅくす'], ['蓮の花', 'はすのはな'], ['綿の実', 'わたのみ'], ['大鹿の角', 'おおしかのつの'], ['黄金色', 'こがねいろ'], ['紅葉', 'もみじ']];
function fixReading(s) { for (const [a, b] of SPEECH_FIX) s = s.split(a).join(b); return s; }

// r は koyomiDay の答え。{ text: 画面向けの文, kana: 合成に渡す文 }
export function speechJa(r) {
  const m = +r.date.slice(5, 7), d = +r.date.slice(8, 10), w = new Date(msOf(r.date)).getUTCDay();
  const T = [], S = [];
  T.push(m + '月' + d + '日、' + WEEK_JA[w] + '曜日。'); S.push(MONTH_KANA[m] + '、' + DAY_KANA[d] + '、' + WEEK_KANA[w] + '。');
  if (r.sekki.day === 1) { T.push('今日から' + r.sekki.name + '。'); S.push('きょうから、' + r.sekki.reading + '。'); }
  else { T.push('二十四節気は' + r.sekki.name + '。'); S.push('にじゅうしせっきは、' + r.sekki.reading + '。'); }
  T.push('七十二候は' + r.kou.phase + '、' + r.kou.name + '（' + r.kou.reading + '）。'); S.push('しちじゅうにこうは、' + r.kou.phase_reading + '、' + r.kou.reading + '。');
  const mean = r.kou.meaning.replace(/[。．]$/, '');
  T.push(mean + 'です。'); S.push(fixReading(mean) + 'です。');
  const lu = r.lunar;
  if (lu.leap) { T.push('旧暦では閏' + kanjiNum(lu.month) + '月' + kanjiNum(lu.day) + '日。'); S.push('きゅうれきでは、うるう' + MONTH_KANA[lu.month] + '、' + DAY_KANA[lu.day] + '。'); }
  else { T.push('旧暦では' + lu.month_name + kanjiNum(lu.day) + '日。'); S.push('きゅうれきでは、' + lu.month_name_reading + '、' + DAY_KANA[lu.day] + '。'); }
  const n = r.next_sekki;
  if (n.days_until === 1) { T.push('明日は' + n.name + '。'); S.push('あしたは、' + n.reading + '。'); }
  else { T.push(n.name + 'まで、あと' + n.days_until + '日。'); S.push(n.reading + 'まで、あと、' + DAY_KANA[n.days_until] + '。'); }
  return { text: T.join(''), kana: S.join(''), parts: speechPartsJa(r) };
}

// セクション別の短い文（Rokid などで、選んだ欄だけを読むため）。2026-12-18 追加
//   kou：七十二候、lunar：旧暦、next_sekki：次の節気。ファイルは文のハッシュで1つ（同じ文の日は同じファイル）
export function speechPartsJa(r) {
  const mean = r.kou.meaning.replace(/[。．]$/, '');
  const kou = { text: '七十二候は' + r.kou.phase + '、' + r.kou.name + '（' + r.kou.reading + '）。' + mean + 'です。',
    kana: 'しちじゅうにこうは、' + r.kou.phase_reading + '、' + r.kou.reading + '。' + fixReading(mean) + 'です。' };
  const lu = r.lunar;
  const lunar = lu.leap
    ? { text: '旧暦は閏' + kanjiNum(lu.month) + '月' + kanjiNum(lu.day) + '日です。', kana: 'きゅうれきは、うるう' + MONTH_KANA[lu.month] + '、' + DAY_KANA[lu.day] + 'です。' }
    : { text: '旧暦は' + lu.month_name + kanjiNum(lu.day) + '日です。', kana: 'きゅうれきは、' + lu.month_name_reading + '、' + DAY_KANA[lu.day] + 'です。' };
  const n = r.next_sekki, nm = +n.date.slice(5, 7), nd = +n.date.slice(8, 10);
  const next_sekki = n.days_until === 1
    ? { text: '次の節気は' + n.name + '。あした、' + nm + '月' + nd + '日です。', kana: 'つぎのせっきは、' + n.reading + '。あした、' + MONTH_KANA[nm] + '、' + DAY_KANA[nd] + 'です。' }
    : { text: '次の節気は' + n.name + '。' + nm + '月' + nd + '日、あと' + n.days_until + '日です。', kana: 'つぎのせっきは、' + n.reading + '。' + MONTH_KANA[nm] + '、' + DAY_KANA[nd] + '、あと、' + DAY_KANA[n.days_until] + 'です。' };
  return { kou, lunar, next_sekki };
}
export const SPEECH_PARTS = ['kou', 'lunar', 'next_sekki'];
// セクション別のファイルの置き場：audio/ja/parts/ハッシュ.mp3（一覧の parts にハッシュが載っているものだけ出す）
const partSets = new WeakMap();
function partSet(man) {
  if (!man || !Array.isArray(man.parts)) return null;
  let s = partSets.get(man); if (!s) { s = new Set(man.parts); partSets.set(man, s); }
  return s;
}
// 一覧（manifest）の値と同じ作り方。声が変わればハッシュも変わる＝作り直しの印になる
export async function speechHash(kana, voiceId) { return (await sha256Hex(voiceId + '\n' + kana)).slice(0, 12); }

// man は audio/ja/manifest.json（読めないときは null）
export async function audioFor(r, man) {
  const sp = speechJa(r);
  let url = null;
  try {
    const h = man && man.files && man.voice && man.files[r.date];
    if (h && h === await speechHash(sp.kana, man.voice.id)) url = AUDIO_BASE + r.date.slice(0, 4) + '/' + r.date + '.mp3?v=' + h;
  } catch (e) { url = null; }
  const sections = {};
  let anyPart = false;
  for (const k of SPEECH_PARTS) {
    const p = sp.parts[k];
    let u = null;
    try {
      const set = man && man.voice && partSet(man);
      if (set) { const h = await speechHash(p.kana, man.voice.id); if (set.has(h)) u = AUDIO_BASE + 'parts/' + h + '.mp3'; }
    } catch (e) { u = null; }
    if (u) anyPart = true;
    sections[k] = { url: u, text: p.text };
  }
  const v = ((url || anyPart) && man.voice) || {};
  return { audio_url: url, audio: { ja: { url, format: (url || anyPart) ? 'audio/mpeg' : null, text: sp.text, voice: v.name || null, credit: v.credit || null, sections } } };
}

// ---------- HTTP ----------
const MSG = {
  missing_api_key: [401, 'API key is required. Send it in the X-API-Key header.', 'APIキーがありません。X-API-Key ヘッダーで送ってください。'],
  invalid_api_key: [401, 'API key is not valid.', 'APIキーが正しくありません。'],
  key_revoked: [403, 'This API key has been revoked.', 'このAPIキーは止められています。'],
  key_expired: [403, 'This API key has expired.', 'このAPIキーは期限が切れています。'],
  origin_not_allowed: [403, 'This API key cannot be used from this site. Add the site to the key\'s allowed sites.', 'このAPIキーは、このサイトからは使えません（鍵の「使えるサイト」に登録されていません）。'],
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

// v0.99.524 呼んできたサイト。Origin を先に、無ければ Referer の頭（https://host:port）。"null" や読めないものは ''。
// 鍵に「使えるサイト」があるときだけ DB が見る。ブラウザでの盗用を防ぐもので、サーバーからは名乗りを変えられる（上限と停止で守る）。
export function requestOrigin(headers) {
  const get = (n) => (headers && typeof headers.get === 'function' ? headers.get(n) : (headers || {})[n]) || '';
  const o = String(get('origin')).trim();
  if (o && o.toLowerCase() !== 'null') return o.slice(0, 300);
  const r = String(get('referer')).trim();
  if (!r) return '';
  try { const u = new URL(r); return (u.protocol === 'http:' || u.protocol === 'https:') ? u.origin : ''; } catch (e) { return ''; }
}

// deps: { mode():string, checkKey(hash, origin):Promise<object>, now():number, log(obj), audioManifest():Promise<object|null> }
export function createHandler(deps) {
  const now = deps.now || (() => Date.now());
  const log = deps.log || (() => {});
  // 読み上げの一覧。失敗しても暦の答えは止めない（null＝読み上げなし）
  const loadManifest = async () => { try { return deps.audioManifest ? await deps.audioManifest() : null; } catch (e) { log({ at: 'audioManifest', e: String(e && e.message || e) }); return null; } };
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
      if (p === '/v1/health') {
        const man = await loadManifest();
        // 読み上げが先の何日ぶん揃っているか（見張り用。揃っていない・読めないときは null）
        const until = man && man.until || null;
        const ahead = until ? diffDays(todayIn(DEFAULT_TZ, now()), until) : null;
        res = json(200, { status: 'ok', api_version: API_VERSION, data_version: K.DATA_VERSION, audio_ja_until: until, audio_ja_ahead_days: ahead }, { 'X-Request-Id': rid, 'Cache-Control': 'no-store' }); return res;
      }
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
      try { c = await deps.checkKey(await sha256Hex(key), requestOrigin(req.headers)); }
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
      const man = await loadManifest();
      const withAudio = async (d) => { const r = koyomiDay(d); return Object.assign({}, r, await audioFor(r, man)); };
      if (p === '/v1/day') res = json(200, Object.assign(await withAudio(dates[0]), { meta }), headers);
      else res = json(200, { from: dates[0], to: dates[dates.length - 1], days: await Promise.all(dates.map(withAudio)), meta }, headers);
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
