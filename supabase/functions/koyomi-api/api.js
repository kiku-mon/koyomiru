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

// ---------- 月（v1.4、2026-12-18） ----------
// 【権威】2026-12-18 きくモンさん「すごい計算手間かけたし、傾きも再現したじゃん」「ＡＰＩにたすし…りょうほうやってみて」
// 決めたこと：
//   ・計算はアプリ（index.html）の物を写して使う（koyomi-core.gen.js）。ここで新しく書き起こさない
//   ・月齢は国立天文台と同じ「その日の正午（日本時間）の月齢」。名前は旧暦の日（KOYOMI_MOON_DAY_NAMES、アプリと同じ）
//   ・光っている割合・傾き・高さは「月を見る時刻」の値。見る場所は東京（アプリで位置を許していない人と同じ）
//   ・見る時刻の決め方はアプリの _currentMoonTiltDeg と同じ：
//       日付の指定あり → その夜、空が暗く月がいちばん高い時刻（夜に出ないときはその日の昼のいちばん高い時刻）
//       日付の指定なし（今） → 今、月が5度以上出ていれば今。出ていなければ今日の夜の見る時刻
//   ・傾き tilt_deg は「明るい側がどちらを向いているか」。0＝右、90＝上、-90＝下、±180＝左（地平線から測る）
//   ・声の文（speechJa）は変えない（MP3のハッシュが変わるため）。月は koyomiDay の結果には入れず、外から足す
const MOON_PHASE_KEYS = ['new', 'waxing_crescent', 'first_quarter', 'waxing_gibbous', 'full', 'waning_gibbous', 'last_quarter', 'waning_crescent'];
const MOON_EMOJI_ORDER = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
const MOON_EVENT_KEYS = ['new', 'first_quarter', 'full', 'last_quarter'];
const HOUR = 3600000;
const jstIso = (ms) => new Date(Math.round(ms / 60000) * 60000 + 9 * HOUR).toISOString().slice(0, 16) + '+09:00';
const round = (x, n) => { const f = Math.pow(10, n); return Math.round(x * f) / f; };
export function jstDayStartMs(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - 9 * HOUR; }
const moonBaseCache = new Map();
function moonBase(iso) {
  if (moonBaseCache.has(iso)) return moonBaseCache.get(iso);
  const start = jstDayStartMs(iso);
  const noon = start + 12 * HOUR;
  const age = K.calcMoonAgeNAOJ(new Date(noon));
  const lunarDay = koyomiDay(iso).lunar.day;
  const nm = K.KOYOMI_MOON_DAY_NAMES[lunarDay] || null;
  const emoji = K.koyomiMoonEmoji(age);
  const ev = K.getMoonPhaseEvents(+iso.slice(0, 4)).find((e) => e.date === iso) || null;
  const viewNight = K._moonViewTime(null, K._TOKYO_GEO, start).getTime();
  const b = {
    age, age_time: jstIso(noon), lunar_day: lunarDay,
    name: nm ? nm[0] : null, reading: nm ? nm[1] : null, alts: nm && Array.isArray(nm[2]) ? nm[2].map((a) => ({ name: a[0], reading: a[1] })) : [],
    emoji, phase: MOON_PHASE_KEYS[MOON_EMOJI_ORDER.indexOf(emoji)],
    event: ev ? { type: MOON_EVENT_KEYS[ev.type], name: ev.name, time: jstIso(ev.ms) } : null,
    viewNight
  };
  if (moonBaseCache.size > 5000) moonBaseCache.clear();
  moonBaseCache.set(iso, b);
  return b;
}
export function moonOf(iso, nowMs) {
  const b = moonBase(iso);
  const g = K._TOKYO_GEO;
  let when = b.viewNight;
  if (typeof nowMs === 'number' && K._moonSunAltDeg(new Date(nowMs), g).moon >= 5) when = nowMs;
  const a = K._moonSunAltDeg(new Date(when), g);
  const basis = when === nowMs ? 'now' : (a.sun <= -6 && a.moon >= 5 ? 'night' : 'daytime');
  const sky = K.koyomiSkyBodies(when, g.lat, g.lng).moon;
  return {
    age: b.age,
    age_time: b.age_time,
    lunar_day: b.lunar_day,
    name: b.name,
    reading: b.reading,
    emoji: b.emoji,
    phase: b.phase,
    event: b.event,
    view: {
      at: jstIso(when),
      basis,
      place: { name: '東京', lat: g.lat, lng: g.lng },
      illumination: round(sky.lit, 3),
      waxing: sky.waxing,
      tilt_deg: round(K._calcMoonTiltDeg(new Date(when), g), 1),
      altitude_deg: round(sky.alt, 1),
      azimuth_deg: round(sky.az, 1),
      direction: K.koyomiDirName(sky.az)
    },
    display: { line: '月齢' + b.age.toFixed(1) + (b.name ? '・' + b.name : '') + (b.event ? '・' + b.event.name : '') }
  };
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

// 1月1日〜立春の前日だけ：年の干支の替わり目は2つ（新暦は1月1日、節切りは立春）
// 【権威】2027-01-01 きくモンさん「羊年じゃないの？」→ 暦の窓と同じ3行を「音声でも聞きたい」（index.html の koyomiTodaySentence と同じ文）
const ETO_STEM = '甲乙丙丁戊己庚辛壬癸', ETO_BRANCH = '子丑寅卯辰巳午未申酉戌亥';
const ETO_STEM_KANA = ['きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ', 'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと'];
const ETO_BRANCH_KANA = ['ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い'];
export function etoOfYear(y) { const s = ((y - 4) % 10 + 10) % 10, b = ((y - 4) % 12 + 12) % 12; return { name: ETO_STEM[s] + ETO_BRANCH[b], reading: ETO_STEM_KANA[s] + ETO_BRANCH_KANA[b] }; }
// 日数（あと◯日）の読み。32〜35日は DAY_KANA に無いので足す
const DAYS_TENS_KANA = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
const DAYS_ONES_KANA = ['にち', 'いちにち', 'ににち', 'さんにち', 'よっか', 'ごにち', 'ろくにち', 'しちにち', 'はちにち', 'くにち'];
const daysKana = (n) => n <= 31 ? (n === 1 ? 'いちにち' : DAY_KANA[n]) : (n < 100 ? DAYS_TENS_KANA[Math.floor(n / 10)] + DAYS_ONES_KANA[n % 10] : n + 'にち');
// 1月1日〜旧正月の前日だけ：旧暦の年が替わる日（旧正月）と、その決まり（index.html の koyomiTodaySentence と同じ文）
// 【権威】2027-01-01 きくモンさん「旧暦の行にも足して」「立春に近い新月？理由を書けば？」。旧正月は日本時間で、雨水を含む月が始まる新月の日
export function lunarNewYearJa(r) {
  const y = +r.date.slice(0, 4), m = +r.date.slice(5, 7), dd = +r.date.slice(8, 10);
  if (!r.lunar || r.lunar.year >= y) return null;
  let left = 0, ny = null;
  for (let i = 1; i <= 70 && !ny; i++) { const x = new Date(y, m - 1, dd + i); const l = K.koyomiLunarDate(x); if (l && l.year > r.lunar.year) { ny = x; left = i; } }
  if (!ny) return null;
  const ly = r.lunar.year + 1, nm = ny.getMonth() + 1, nd = ny.getDate();
  let era = ly + '年', eraKana = '';
  const eo = eraOf(ny.getFullYear(), ny.getMonth() + 1, ny.getDate());
  if (eo) { const n = ly - eo.startYear + 1; era = eo.name + (n === 1 ? '元' : n) + '年'; eraKana = eo.reading + yearKana(n) + 'ねん'; }
  const e = etoOfYear(ly);
  return {
    text: '旧暦で' + era + '、' + e.name + '（' + e.reading + '）の年になるのは、旧正月（きゅうしょうがつ）の' + nm + '月' + nd + '日、あと' + left + '日。旧暦の1月は、雨水（うすい）を含む月。その月が始まる新月の日が、旧正月。',
    kana: 'きゅうれきで、' + (eraKana || ly + 'ねん') + '、' + e.reading + 'のとしになるのは、きゅうしょうがつの、' + MONTH_KANA[nm] + '、' + DAY_KANA[nd] + '、あと、' + daysKana(left) + '。きゅうれきのいちがつは、うすいをふくむつき。そのつきがはじまる、しんげつのひが、きゅうしょうがつ。'
  };
}
export function etoTurnJa(r) {
  const y = +r.date.slice(0, 4), m = +r.date.slice(5, 7);
  if (m > 2) return null;
  let rs = null;
  for (let d = 1; d <= 10 && !rs; d++) { const iso = y + '-02-' + String(d).padStart(2, '0'); const k = koyomiDay(iso); if (k && k.sekki.name === '立春' && k.sekki.day === 1) rs = iso; }
  if (!rs || r.date >= rs) return null;
  const e = etoOfYear(y), rd = +rs.slice(8, 10), left = Math.round((msOf(rs) - msOf(r.date)) / 86400000);
  return {
    text: '年の干支の替わり目は、2つ。新暦（しんれき）でいうと、1月1日から。今年は' + e.name + '（' + e.reading + '）。節切り（せつぎり）でいうと、立春（りっしゅん）から。暦の上で' + e.name + '（' + e.reading + '）になるのは2月' + rd + '日、あと' + left + '日。',
    kana: 'としのえとのかわりめは、ふたつ。しんれきでいうと、いちがつ、ついたちから。ことしは、' + e.reading + '。せつぎりでいうと、りっしゅんから。こよみのうえで、' + e.reading + 'になるのは、にがつ、' + DAY_KANA[rd] + '、あと、' + daysKana(left) + '。'
  };
}

// 和暦（今の暦の元号と年）。【権威】2027-01-01 きくモンさん「令和9年がどこにもないのは変だよ」「音声にも足して」
// index.html の _WAREKI_ERAS と同じ替わり目（元号の年は1月1日、改元の日で替わる）
const WAREKI_ERAS = [['令和', 'れいわ', 2019, 5, 1], ['平成', 'へいせい', 1989, 1, 8], ['昭和', 'しょうわ', 1926, 12, 25], ['大正', 'たいしょう', 1912, 7, 30], ['明治', 'めいじ', 1868, 1, 25]];
const YEAR_ONES_KANA = ['', 'いち', 'に', 'さん', 'よ', 'ご', 'ろく', 'しち', 'はち', 'く'];
const YEAR_TENS_KANA = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう', 'ななじゅう', 'はちじゅう', 'きゅうじゅう'];
const yearKana = (n) => n === 1 ? 'がん' : YEAR_TENS_KANA[Math.floor(n / 10) % 10] + YEAR_ONES_KANA[n % 10];
// 2027-01-01 きくモンさん「自分が死んだら元号取って来れなくなる？」→「替えて」。元号は実行する所の暦（Intl の ja-JP-u-ca-japanese）から読む。
//   新しい元号は Node（GitHub の作業）が新しくなれば入る。表（WAREKI_ERAS）は読めないとき・1873年より前だけの予備。表に無い新しい元号の読みは漢字のまま渡す
let eraIntl = null;
export function eraOf(y, m, d) {
  try {
    if (y >= 1873) {
      if (eraIntl === null) { eraIntl = false; const f = new Intl.DateTimeFormat('ja-JP-u-ca-japanese', { era: 'long', year: 'numeric', timeZone: 'Asia/Tokyo' }); if (f.resolvedOptions().calendar === 'japanese') eraIntl = f; }
      if (eraIntl) {
        let era = '', yr = '';
        for (const p of eraIntl.formatToParts(new Date(Date.UTC(y, m - 1, d, 3)))) { if (p.type === 'era') era = p.value; else if (p.type === 'year') yr = p.value; }
        const n = yr === '元' ? 1 : parseInt(yr, 10);
        if (/^[\u4e00-\u9fff]{1,4}$/.test(era) && n >= 1 && n < 200) { const t = WAREKI_ERAS.find((e) => e[0] === era); return { name: era, reading: t ? t[1] : era, year: n, startYear: y - n + 1, src: 'intl' }; }
      }
    }
  } catch (e) { /* 表へ */ }
  for (const [name, reading, ey, em, ed] of WAREKI_ERAS) {
    if (y > ey || (y === ey && (m > em || (m === em && d >= ed)))) return { name, reading, year: y - ey + 1, startYear: ey, src: 'table' };
  }
  return null;
}
export function warekiJa(r) {
  const y = +r.date.slice(0, 4), m = +r.date.slice(5, 7), d = +r.date.slice(8, 10);
  const e = eraOf(y, m, d);
  if (!e) return null;
  const n = e.year, name = e.name, reading = e.reading;
  return { year: name + (n === 1 ? '元' : n) + '年', yearKana: reading + yearKana(n) + 'ねん',
    text: '和暦でいうと、' + name + (n === 1 ? '元' : n) + '年' + m + '月' + d + '日。', kana: 'われきでいうと、' + reading + yearKana(n) + 'ねん、' + MONTH_KANA[m] + '、' + DAY_KANA[d] + '。' };
}

// 月の行（2027-01-01 きくモンさん「月齢が知りたいんだよ。弓張月とかはなぜ入らないの？」）。月齢は正午、形の名前は風だよりと同じ moonShapeInfo
const AGE_DIGIT_KANA = ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const ageKana = (a) => { const t = a.toFixed(1).split('.'); const n = +t[0]; const ip = n === 0 ? 'ぜろ' : (n >= 20 ? 'にじゅう' : n >= 10 ? 'じゅう' : '') + (n % 10 ? AGE_DIGIT_KANA[n % 10] : ''); return ip + 'てん' + AGE_DIGIT_KANA[+t[1]]; };
// 2027-01-01 きくモンさん「118度ってすごい分かりやすいね。その118度っていう数字を入れといてもらいたいな」
//   → 東京の日の出の時刻と方角（度数つき）。計算は index.html の koyomiSunriseOf（今の空の日の出と同じ）の写し
export function sunLineJa(r) {
  const s = K.koyomiSunriseOf(r.date);
  if (!s) return null;
  const nm = s.first ? '初日の出' : '日の出';
  return {
    text: '東京の' + nm + 'は' + s.time + '、' + s.dir + '（' + s.dirYomi + '）の' + s.deg + '度から。',
    kana: 'とうきょうの' + (s.first ? 'はつひので' : 'ひので') + 'は、' + clockKana(s.ms) + '、' + s.dirYomi + 'の、' + numKana(s.deg) + 'どから。'
  };
}
// 数・時刻のよみ（日の出の文の合成用）。0〜999
const NUM1_KANA = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const NUM100_KANA = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
export const numKana = (n) => { n = Math.round(n); if (n === 0) return 'ぜろ'; const h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10; return NUM100_KANA[h] + (t ? (t === 1 ? '' : NUM1_KANA[t]) + 'じゅう' : '') + NUM1_KANA[o]; };
const HOUR_KANA = ['れい', 'いち', 'に', 'さん', 'よ', 'ご', 'ろく', 'しち', 'はち', 'く', 'じゅう', 'じゅういち'];
const MIN1_KANA = ['', 'いっぷん', 'にふん', 'さんぷん', 'よんぷん', 'ごふん', 'ろっぷん', 'ななふん', 'はっぷん', 'きゅうふん'];
const MIN10_KANA = ['', 'じゅっぷん', 'にじゅっぷん', 'さんじゅっぷん', 'よんじゅっぷん', 'ごじゅっぷん'];
export const clockKana = (ms) => {
  const j = new Date(ms + 9 * 3600000), h = j.getUTCHours(), mi = j.getUTCMinutes(), t = Math.floor(mi / 10), o = mi % 10;
  const mk = mi === 0 ? 'ちょうど' : o === 0 ? MIN10_KANA[t] : (t ? NUM1_KANA[t].replace('いち', '') + 'じゅう' : '') + MIN1_KANA[o];
  return (h < 12 ? 'ごぜん' : 'ごご') + HOUR_KANA[h % 12] + 'じ' + mk;
};

export function moonLineJa(r) {
  const b = moonBase(r.date);
  if (!b || typeof b.age !== 'number') return null;
  const sh = K.moonShapeInfo(b.age);
  if (!sh || !sh.name) return null;
  const note = String(sh.note || ''), pw = note.match(/^※(上弦|下弦)$/), alt = note.match(/^([^（]+)（([^）]*)）$/);
  const pwR = pw ? (pw[1] === '上弦' ? 'じょうげん' : 'かげん') : '';
  // 旧暦の日の呼び名と別名は全部（2027-01-01 きくモンさん「全部出しちゃえよ。網羅しろよ」）
  const names = b.name ? [{ name: b.name, reading: b.reading }].concat(b.alts || []) : [];
  return {
    text: '今日の月は、正午の月齢' + b.age.toFixed(1) + '、' + sh.name + '（' + sh.reading + '）' + (alt ? '・' + alt[1] + '（' + alt[2] + '）' : '') + (pw ? '、' + pw[1] + '（' + pwR + '）のころ' : '') + '。' + (names.length ? '旧暦の呼び名は、' + names.map((x) => x.name + '（' + x.reading + '）').join('、') + '。' : ''),
    kana: 'きょうのつきは、しょうごのげつれい、' + ageKana(b.age) + '、' + sh.reading + (alt ? '、' + alt[2] : '') + (pw ? '、' + pwR + 'のころ' : '') + '。' + (names.length ? 'きゅうれきのよびなは、' + names.map((x) => x.reading).join('、') + '。' : '')
  };
}

// r は koyomiDay の答え。{ text: 画面向けの文, kana: 合成に渡す文 }
export function speechJa(r) {
  const m = +r.date.slice(5, 7), d = +r.date.slice(8, 10), w = new Date(msOf(r.date)).getUTCDay();
  const T = [], S = [];
  // 2027-01-01 きくモンさん「令和を1行目に」→ 日付の頭に和暦の年（令和9年1月1日、金曜日。）。前の「和暦でいうと」の文はやめた
  const wk = warekiJa(r);
  T.push((wk ? wk.year : '') + m + '月' + d + '日、' + WEEK_JA[w] + '曜日。'); S.push((wk ? wk.yearKana + '、' : '') + MONTH_KANA[m] + '、' + DAY_KANA[d] + '、' + WEEK_KANA[w] + '。');
  if (r.sekki.day === 1) { T.push('今日から' + r.sekki.name + '。'); S.push('きょうから、' + r.sekki.reading + '。'); }
  else { T.push('二十四節気は' + r.sekki.name + '。'); S.push('にじゅうしせっきは、' + r.sekki.reading + '。'); }
  T.push('七十二候は' + r.kou.phase + '、' + r.kou.name + '（' + r.kou.reading + '）。'); S.push('しちじゅうにこうは、' + r.kou.phase_reading + '、' + r.kou.reading + '。');
  const mean = r.kou.meaning.replace(/[。．]$/, '');
  T.push(mean + 'です。'); S.push(fixReading(mean) + 'です。');
  const sl = sunLineJa(r);
  if (sl) { T.push(sl.text); S.push(sl.kana); }
  const ml = moonLineJa(r);
  if (ml) { T.push(ml.text); S.push(ml.kana); }
  const lu = r.lunar;
  if (lu.leap) { T.push('旧暦では閏' + kanjiNum(lu.month) + '月' + kanjiNum(lu.day) + '日。'); S.push('きゅうれきでは、うるう' + MONTH_KANA[lu.month] + '、' + DAY_KANA[lu.day] + '。'); }
  else { T.push('旧暦では' + lu.month_name + kanjiNum(lu.day) + '日。'); S.push('きゅうれきでは、' + lu.month_name_reading + '、' + DAY_KANA[lu.day] + '。'); }
  const lny = lunarNewYearJa(r);
  if (lny) { T.push(lny.text); S.push(lny.kana); }
  const et = etoTurnJa(r);
  if (et) { T.push(et.text); S.push(et.kana); }
  const n = r.next_sekki;
  if (n.days_until === 1) { T.push('明日は' + n.name + '。'); S.push('あしたは、' + n.reading + '。'); }
  else { T.push(n.name + 'まで、あと' + n.days_until + '日。'); S.push(n.reading + 'まで、あと、' + DAY_KANA[n.days_until] + '。'); }
  // 2027-01-01 きくモンさん「全部入れます。儀式だから朝だろうが関係ない」→ 締めの言葉（暦の窓と同じ）
  T.push('きょうもおつかれさま！'); S.push('きょうもおつかれさま！');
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
  capacity_exceeded: [429, 'The keyless endpoint has reached its total daily limit. It resets at 00:00 JST. Use an API key, or retry later.', '鍵なしの入口は、今日の全体の上限に達しました。日本時間の0時に戻ります。鍵を使うか、あとでもう一度お試しください。'],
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
  'Access-Control-Allow-Headers': 'X-API-Key, Authorization, Content-Type, X-Koyomiru-Client',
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

// ---------- 鍵なしの入口（/v1/public/day、2026-12-18〜） ----------
// 【権威】2026-12-18 きくモンさん「それで作って」（最高峰会議の結論）＋条件「全体上限はIP制限より優先」「日次上限の超過時は429」
//   「停止スイッチによる停止は503」「識別ヘッダーは認証ではありません」
// 目的：Rokid などのアプリのコードに秘密の鍵を入れずに済むようにする。中身は /v1/day と同じ（暦を2か所で作らない）。1日分だけ。
// 守り方：IPごとの1分・1日の回数と、入口全体の1日の回数。数えるのも上限の値も DB（koyomiru_api_public_check・表 koyomiru_api_public_config）。
// 止める：Supabaseの秘密 KOYOMI_PUBLIC_MODE=closed で、この入口だけ 503。KOYOMI_API_MODE=closed は全部止める。
export const PUBLIC_DAY_PATH = '/v1/public/day';

// IPv6 は /64 にまとめる（1つの家や携帯は /64 をまるごと持つのがふつう。末尾を変えて上限をすり抜けられないように）。
// IPv4 に包んだ形（::ffff:1.2.3.4）は IPv4 に戻す。読めないものは ''。
export function ipBucket(ip) {
  let s = String(ip || '').trim().toLowerCase();
  if (!s || s.length > 100) return '';
  const br = /^\[([^\]]+)\](?::\d+)?$/.exec(s); if (br) s = br[1];   // [2001:db8::1]:443
  const pct = s.indexOf('%'); if (pct >= 0) s = s.slice(0, pct);         // fe80::1%eth0
  const v4 = (x) => { const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(x); return m && m.slice(1).every((n) => +n <= 255) ? m.slice(1).map(Number) : null; };
  const hp = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(s); if (hp) s = hp[1];   // 1.2.3.4:5678
  const a4 = v4(s); if (a4) return a4.join('.');
  if (s.indexOf(':') < 0 || !/^[0-9a-f:.]+$/.test(s)) return '';
  // 末尾が IPv4 の形（::ffff:1.2.3.4 など）は16進の2組に直す
  const tm = /:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(s);
  if (tm) { const q = v4(tm[1]); if (!q) return ''; s = s.slice(0, -tm[1].length) + ((q[0] << 8) | q[1]).toString(16) + ':' + ((q[2] << 8) | q[3]).toString(16); }
  const halves = s.split('::'); if (halves.length > 2) return '';
  const L = halves[0] ? halves[0].split(':') : [], R = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  let g;
  if (halves.length === 2) { const fill = 8 - L.length - R.length; if (fill < 1) return ''; g = L.concat(Array(fill).fill('0'), R); }
  else g = L;
  if (g.length !== 8 || g.some((x) => !/^[0-9a-f]{1,4}$/.test(x))) return '';
  const n = g.map((x) => parseInt(x, 16));
  if (n.slice(0, 5).every((x) => x === 0) && n[5] === 0xffff) return [n[6] >> 8, n[6] & 255, n[7] >> 8, n[7] & 255].join('.');   // IPv4 に包んだ形
  return n.slice(0, 4).map((x) => x.toString(16)).join(':') + '::/64';
}
// 呼んできた人のIP。Supabase の前に立つ仕組みが付ける見出しを使う（cf-connecting-ip → x-real-ip → x-forwarded-for の先頭）。
// 数えるためだけに使い、DB には日替わりで伏せた値しか置かない。ログにも書かない。
export function clientIp(headers) {
  const get = (n) => String((headers && typeof headers.get === 'function' ? headers.get(n) : (headers || {})[n]) || '').trim();
  for (const v of [get('cf-connecting-ip'), get('x-real-ip'), get('x-forwarded-for').split(',')[0]]) {
    const b = ipBucket(v); if (b) return b;
  }
  return '';
}
// 名札（X-Koyomiru-Client、無ければ ?client=）。数える・見分けるためだけ。まねできるので認証には使わない。
// 英小文字・数字・. _ - の40文字まで。無い・形が違うときは unknown（断らない）。
export function clientTag(headers, params) {
  const get = (n) => String((headers && typeof headers.get === 'function' ? headers.get(n) : (headers || {})[n]) || '').trim();
  const v = (get('x-koyomiru-client') || (params && params.get && params.get('client')) || '').trim().toLowerCase();
  return /^[a-z0-9][a-z0-9._-]{0,39}$/.test(v) ? v : 'unknown';
}

// deps: { mode():string, publicMode():string, checkKey(hash, origin):Promise<object>, checkPublic(ip, client):Promise<object>,
//         now():number, log(obj), audioManifest():Promise<object|null> }
export function createHandler(deps) {
  const now = deps.now || (() => Date.now());
  const log = deps.log || (() => {});
  // 読み上げの一覧。失敗しても暦の答えは止めない（null＝読み上げなし）
  const loadManifest = async () => { try { return deps.audioManifest ? await deps.audioManifest() : null; } catch (e) { log({ at: 'audioManifest', e: String(e && e.message || e) }); return null; } };
  // 1日分の問い合わせ（date・tz）。/v1/day と /v1/public/day で同じ決まり
  const parseDayQuery = (q) => {
    const tz = q.get('tz') || DEFAULT_TZ;
    if (!validTz(tz)) return { error: 'invalid_timezone' };
    const raw = q.get('date');
    const d = raw == null || raw === '' ? todayIn(tz, now()) : parseDate(raw);
    if (!d) return { error: 'invalid_date' };
    if (d < MIN_DATE || d > MAX_DATE) return { error: 'date_out_of_range' };
    return { date: d, tz, fixed: !(raw == null || raw === '') };
  };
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
        const pub = !deps.checkPublic ? 'unavailable' : ((deps.publicMode && deps.publicMode()) || 'open') === 'closed' ? 'closed' : 'open';
        res = json(200, { status: 'ok', api_version: API_VERSION, data_version: K.DATA_VERSION, audio_ja_until: until, audio_ja_ahead_days: ahead, public_day: pub }, { 'X-Request-Id': rid, 'Cache-Control': 'no-store' }); return res;
      }
      if (p === PUBLIC_DAY_PATH) {
        // 鍵なしの入口。X-API-Key が付いていても見ない（鍵の回数も減らさない）
        if (!deps.checkPublic || ((deps.publicMode && deps.publicMode()) || 'open') === 'closed') { res = err('service_unavailable', rid, { 'Retry-After': '3600' }); return res; }
        const q = url.searchParams;
        const day = parseDayQuery(q);
        if (day.error) { res = err(day.error, rid); return res; }
        const client = clientTag(req.headers, q);
        keyPrefix = 'public:' + client;
        if (req.headers.get('x-koyomiru-debug-ip') === '1') {
          // 見出しの形だけを残す（IPの値そのものは書かない）
          const xff = String(req.headers.get('x-forwarded-for') || '').split(',').map((x) => x.trim()).filter(Boolean);
          const cf = String(req.headers.get('cf-connecting-ip') || '').trim(), xr = String(req.headers.get('x-real-ip') || '').trim();
          log({ rid, at: 'ipdebug', xff_n: xff.length, has_cf: !!cf, has_xr: !!xr, cf_first: !!cf && cf === xff[0], cf_last: !!cf && cf === xff[xff.length - 1],
            xr_first: !!xr && xr === xff[0], xr_last: !!xr && xr === xff[xff.length - 1], cf_xr: !!cf && cf === xr });
        }
        let c;
        try { c = await deps.checkPublic(clientIp(req.headers), client); }
        catch (e) { log({ rid, at: 'checkPublic', e: String(e && e.message || e) }); res = err('service_unavailable', rid, { 'Retry-After': '60' }); return res; }
        const rl = {};
        if (c && c.limit_min != null) {
          rl['X-RateLimit-Limit'] = String(c.limit_min);
          rl['X-RateLimit-Remaining'] = String(Math.max(0, c.remaining_min));
          rl['X-RateLimit-Reset'] = String(c.reset_min_sec);
          rl['X-Quota-Limit'] = String(c.limit_day);
          rl['X-Quota-Remaining'] = String(Math.max(0, c.remaining_day));
        }
        if (!c || !c.ok) {
          const code = c && ['rate_limited', 'quota_exceeded', 'capacity_exceeded'].includes(c.code) ? c.code : 'service_unavailable';
          if (code === 'rate_limited') rl['Retry-After'] = String(c.reset_min_sec || 60);
          else if (code === 'quota_exceeded' || code === 'capacity_exceeded') rl['Retry-After'] = String(c.reset_day_sec || 3600);
          else rl['Retry-After'] = '60';
          res = err(code, rid, rl); return res;
        }
        const meta = { api_version: API_VERSION, data_version: K.DATA_VERSION, calendar: 'ja', tz: day.tz, access: 'public' };
        const headers = Object.assign({ 'X-Request-Id': rid, 'Cache-Control': day.fixed ? 'public, max-age=3600' : 'public, max-age=300' }, rl);
        const man = await loadManifest();
        const r = koyomiDay(day.date);
        res = json(200, Object.assign({}, r, await audioFor(r, man), { moon: moonOf(day.date, day.fixed ? null : now()) }, { meta }), headers);
        return res;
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
        const day = parseDayQuery(q);
        if (day.error) { res = err(day.error, rid); return res; }
        dates = [day.date];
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
      const nowForMoon = fixed ? null : now();   // 日付の指定がないときだけ「今の月」
      const withAudio = async (d) => { const r = koyomiDay(d); return Object.assign({}, r, await audioFor(r, man), { moon: moonOf(d, nowForMoon) }); };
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
