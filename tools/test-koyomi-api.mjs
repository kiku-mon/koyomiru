// 暦API（supabase/functions/koyomi-api）の点検。node tools/test-koyomi-api.mjs
// 外には出ない（鍵の確かめは見せかけ）。暦の値・入力の確かめ・エラーの形・回数の上限・止めるスイッチを見る
import assert from 'node:assert/strict';
const A = await import('../supabase/functions/koyomi-api/api.js');
let n = 0; const t = async (name, f) => { await f(); n++; };

// ---- 暦の値 ----
await t('2026-12-17', () => {
  const r = A.koyomiDay('2026-12-17');
  assert.equal(r.sekki.name, '大雪'); assert.equal(r.sekki.reading, 'たいせつ');
  assert.equal(r.sekki.start_date, '2026-12-07'); assert.equal(r.sekki.end_date, '2026-12-21'); assert.equal(r.sekki.day, 11);
  assert.equal(r.kou.name, '鱖魚群'); assert.equal(r.kou.reading, 'さけのうおむらがる'); assert.equal(r.kou.phase, '末候'); assert.equal(r.kou.number, 63);
  assert.equal(r.kou.start_date, '2026-12-17'); assert.equal(r.kou.end_date, '2026-12-21');
  assert.deepEqual([r.lunar.month, r.lunar.day, r.lunar.leap], [11, 9, false]); assert.equal(r.lunar.label, '旧暦十一月九日'); assert.equal(r.lunar.month_name, '霜月');
  assert.equal(r.next_sekki.name, '冬至'); assert.equal(r.next_sekki.date, '2026-12-22'); assert.equal(r.next_sekki.days_until, 5);
  assert.match(r.next_sekki.time, /^2026-12-22T\d\d:\d\d\+09:00$/);
  assert.equal(r.display.title, '鱖魚群（さけのうおむらがる）');
});
await t('2026-12-22 冬至・旧暦十一月十四日', () => { const r = A.koyomiDay('2026-12-22'); assert.equal(r.sekki.name, '冬至'); assert.equal(r.sekki.day, 1); assert.equal(r.kou.name, '乃東生'); assert.equal(r.lunar.label, '旧暦十一月十四日'); });
await t('節気のさかい 2026-12-06/07', () => { assert.equal(A.koyomiDay('2026-12-06').sekki.name, '小雪'); assert.equal(A.koyomiDay('2026-12-07').sekki.name, '大雪'); });
await t('立春は1番 2027-02-04', () => { const r = A.koyomiDay('2027-02-04'); assert.equal(r.sekki.number, 1); assert.equal(r.kou.number, 1); assert.equal(r.kou.name, '東風解凍'); assert.equal(A.koyomiDay('2027-02-03').kou.number, 72); });
await t('閏月 2025-07-25 閏六月一日', () => { const r = A.koyomiDay('2025-07-25'); assert.deepEqual([r.lunar.month, r.lunar.day, r.lunar.leap], [6, 1, true]); assert.equal(r.lunar.label, '旧暦閏六月一日'); });
await t('閏月 2023-03-22 閏二月一日', () => { const r = A.koyomiDay('2023-03-22'); assert.deepEqual([r.lunar.month, r.lunar.day, r.lunar.leap], [2, 1, true]); });
await t('旧正月 2026-02-17', () => { const r = A.koyomiDay('2026-02-17'); assert.deepEqual([r.lunar.year, r.lunar.month, r.lunar.day], [2026, 1, 1]); assert.equal(A.koyomiDay('2026-02-16').lunar.year, 2025); });
await t('2033年 閏十一月', () => { const r = A.koyomiDay('2033-12-22'); assert.deepEqual([r.lunar.month, r.lunar.day, r.lunar.leap], [11, 1, true]); });
// ---- 中国語名・ピンイン・ローマ字（v0.99.522〜。v1 に足しただけ） ----
const G = await import('../supabase/functions/koyomi-api/koyomi-core.gen.js');
const HAN = /[\u3400-\u9fff]/g;
const TONED = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;
await t('2026-12-17 中国語とローマ字', () => {
  const r = A.koyomiDay('2026-12-17');
  assert.equal(r.sekki.name_zh, '大雪'); assert.equal(r.sekki.name_zh_pinyin, 'dàxuě'); assert.equal(r.sekki.reading_romaji, 'Taisetsu');
  assert.equal(r.kou.reading_romaji, 'Sake no uo muragaru'); assert.equal(r.kou.phase_romaji, 'Makkō');
  assert.deepEqual(r.kou.china, { name: '荔挺出', pinyin: 'lì tǐng chū', sekki: '大雪', phase: '三候', phase_pinyin: 'sān hòu', label: '大雪三候 荔挺出' });
  assert.equal(r.next_sekki.name_zh, '冬至'); assert.equal(r.next_sekki.reading_romaji, 'Tōji'); assert.equal(r.next_sekki.reading_romaji_ascii, 'Toji');
  assert.equal(r.display.zh.title, '荔挺出（lì tǐng chū）'); assert.equal(r.display.romaji.title, 'Sake no uo muragaru');
  assert.equal(r.display.title, '鱖魚群（さけのうおむらがる）', '前からの項目は変えない');
});
await t('簡体字にする節気 啓蟄→惊蛰・穀雨→谷雨・処暑→处暑', () => {
  assert.equal(A.koyomiDay('2027-03-06').sekki.name_zh, '惊蛰'); assert.equal(A.koyomiDay('2027-04-20').sekki.name_zh, '谷雨'); assert.equal(A.koyomiDay('2027-08-23').sekki.name_zh, '处暑');
  assert.equal(A.koyomiDay('2027-02-04').kou.china.name, '东风解冻'); assert.equal(A.koyomiDay('2027-02-04').kou.reading_romaji, 'Harukaze kōri o toku');
});
await t('表：24節気そろい、字とピンインの数が合う', () => {
  assert.equal(Object.keys(G.NIJUSHISEKKI_INTL).length, 24);
  for (const name of G.NIJUSHISEKKI_ORDER) {
    const x = G.NIJUSHISEKKI_INTL[name]; assert.ok(x, name);
    assert.equal(x.zh.match(HAN).length, 2, name); assert.match(x.pinyin, TONED, name); assert.match(x.romaji, /^[A-ZŌŪ][a-zōū]+$/, name);
  }
});
await t('表：72候が日本の表と同じ並び、1字に1音', () => {
  assert.equal(G.SHICHIJUNI_KOU_INTL.length, 72);
  G.SHICHIJUNI_KOU.forEach((k, i) => {
    const x = G.SHICHIJUNI_KOU_INTL[i], at = k.sekki + k.order;
    assert.equal(x.sekki, k.sekki, at); assert.equal(x.order, k.order, at);
    assert.equal(x.zh.match(HAN).length, x.zh.length, at + ' 簡体字だけ');
    assert.equal(x.pinyin.split(' ').length, x.zh.length, at + ' ピンインの数');
    for (const sy of x.pinyin.split(' ')) assert.match(sy, /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/, at + ' ' + sy);
    assert.match(x.romaji, /^[A-ZŌŪ][a-zōū]*( [a-zōū]+)*$/, at + ' ローマ字');
  });
  const zh = new Set(G.SHICHIJUNI_KOU_INTL.map((x) => x.zh)); assert.equal(zh.size, 71, '同じ名前は 鸿雁来（雨水・白露）の1組だけ');
});
await t('2026年の毎日、足した項目がそろう', () => {
  for (let ms = Date.UTC(2026, 0, 1); ms <= Date.UTC(2026, 11, 31); ms += 86400000) {
    const r = A.koyomiDay(new Date(ms).toISOString().slice(0, 10));
    for (const o of [r.sekki, r.next_sekki]) { assert.ok(o.name_zh && o.name_zh_pinyin && o.reading_romaji); assert.match(o.reading_romaji_ascii, /^[\x20-\x7e]+$/); }
    assert.ok(r.kou.reading_romaji && r.kou.china.name && r.kou.china.pinyin && r.display.zh.title && r.display.romaji.title);
    assert.match(r.kou.reading_romaji_ascii, /^[\x20-\x7e]+$/);
  }
});
await t('2000〜2100 毎日のつじつま', () => {
  let prev = null;
  for (let ms = Date.UTC(2000, 0, 1); ms <= Date.UTC(2100, 11, 31); ms += 86400000) {
    const d = new Date(ms).toISOString().slice(0, 10), r = A.koyomiDay(d);
    assert.ok(r.sekki.start_date <= d && d <= r.sekki.end_date, d);
    assert.ok(r.kou.start_date >= r.sekki.start_date && r.kou.end_date <= r.sekki.end_date, d);
    assert.ok(r.sekki.days >= 14 && r.sekki.days <= 16, d + ' days ' + r.sekki.days);
    assert.ok(r.kou.days >= 4 && r.kou.days <= 6, d);
    assert.ok(r.next_sekki.days_until >= 1 && r.next_sekki.days_until <= 16, d);
    if (prev) {
      assert.ok(r.kou.number === prev.kou.number || r.kou.number === prev.kou.number % 72 + 1, d);
      assert.ok(r.lunar.day === prev.lunar.day + 1 || r.lunar.day === 1, d);
      if (r.lunar.day === 1) assert.ok(prev.lunar.day === 29 || prev.lunar.day === 30, d);
    }
    prev = r;
  }
});
await t('はしの日付が計算できる', () => { A.koyomiDay('1900-01-01'); A.koyomiDay('2100-12-31'); });

// ---- HTTP ----
const keys = { good: { ok: true, limit_min: 60, remaining_min: 59, reset_min_sec: 30, limit_day: 10000, remaining_day: 9999, reset_day_sec: 3600 } };
let mode = 'open', checks = 0, fail = false, lastOrigin = null;
const H = A.createHandler({
  mode: () => mode,
  now: () => Date.UTC(2026, 11, 17, 3, 0),   // 日本時間 12:00、ロサンゼルスは 12/16
  checkKey: async (h, origin) => {
    checks++; lastOrigin = origin; if (fail) throw new Error('db down');
    if (h === await A.sha256Hex('kym_site')) return origin === 'https://ok.example' ? keys.good : { ok: false, code: 'origin_not_allowed' };
    if (h === await A.sha256Hex('kym_good')) return keys.good;
    if (h === await A.sha256Hex('kym_revoked')) return { ok: false, code: 'key_revoked' };
    if (h === await A.sha256Hex('kym_limited')) return { ok: false, code: 'rate_limited', limit_min: 3, remaining_min: 0, reset_min_sec: 12, limit_day: 100, remaining_day: 90, reset_day_sec: 999 };
    if (h === await A.sha256Hex('kym_quota')) return { ok: false, code: 'quota_exceeded', limit_min: 3, remaining_min: 2, reset_min_sec: 12, limit_day: 100, remaining_day: 0, reset_day_sec: 999 };
    return { ok: false, code: 'invalid_api_key' };
  }
});
const call = async (path, key, method = 'GET', bearer = false, extra = {}) => {
  const headers = Object.assign(key ? (bearer ? { authorization: 'Bearer ' + key } : { 'x-api-key': key }) : {}, extra);
  const r = await H(new Request('https://ref.supabase.co/koyomi-api' + path, { method, headers }));
  const tx = await r.text(); return { s: r.status, h: r.headers, j: tx ? JSON.parse(tx) : null };
};
const isErr = (r, s, code) => { assert.equal(r.s, s); assert.equal(r.j.error.code, code); assert.ok(r.j.error.message && r.j.error.message_ja && r.j.request_id); assert.equal(r.h.get('access-control-allow-origin'), '*'); };
await t('鍵なし 401', async () => isErr(await call('/v1/day?date=2026-12-17'), 401, 'missing_api_key'));
await t('鍵ちがい 401', async () => isErr(await call('/v1/day?date=2026-12-17', 'kym_bad'), 401, 'invalid_api_key'));
await t('変な文字の鍵は DB に聞かない', async () => { const c = checks; isErr(await call('/v1/day', 'kym bad!'), 401, 'invalid_api_key'); assert.equal(checks, c); });
await t('止めた鍵 403', async () => isErr(await call('/v1/day', 'kym_revoked'), 403, 'key_revoked'));
await t('正しい鍵 200', async () => {
  const r = await call('/v1/day?date=2026-12-17', 'kym_good'); assert.equal(r.s, 200);
  assert.equal(r.j.kou.name, '鱖魚群'); assert.equal(r.j.meta.api_version, '1'); assert.equal(r.j.meta.tz, 'Asia/Tokyo'); assert.ok(r.j.meta.data_version);
  assert.equal(r.h.get('x-ratelimit-limit'), '60'); assert.equal(r.h.get('x-ratelimit-remaining'), '59'); assert.equal(r.h.get('x-quota-remaining'), '9999');
  assert.match(r.h.get('content-type'), /application\/json/); assert.match(r.h.get('cache-control'), /max-age=86400/);
  assert.ok(!('meta' in A.koyomiDay('2026-12-17')), '覚えている答えを汚さない');
});
await t('Bearer でも使える', async () => assert.equal((await call('/v1/day?date=2026-12-17', 'kym_good', 'GET', true)).s, 200));
await t('日付なし＝その地域の今日', async () => {
  assert.equal((await call('/v1/day', 'kym_good')).j.date, '2026-12-17');
  assert.equal((await call('/v1/day?tz=America/Los_Angeles', 'kym_good')).j.date, '2026-12-16');
  assert.match((await call('/v1/day', 'kym_good')).h.get('cache-control'), /max-age=300/);
});
for (const bad of ['2026-13-01', '2026/12/17', '2026-02-30', '20261217', 'x'])
  await t('日付の形 ' + bad, async () => isErr(await call('/v1/day?date=' + bad, 'kym_good'), 400, 'invalid_date'));
await t('範囲外の日付', async () => { isErr(await call('/v1/day?date=1899-12-31', 'kym_good'), 400, 'date_out_of_range'); isErr(await call('/v1/day?date=2101-01-01', 'kym_good'), 400, 'date_out_of_range'); });
await t('地域名ちがい', async () => isErr(await call('/v1/day?tz=Mars/Base', 'kym_good'), 400, 'invalid_timezone'));
await t('まちがった呼び出しは回数を数えない', async () => { const c = checks; await call('/v1/day?date=2026-02-30', 'kym_good'); assert.equal(checks, c); });
await t('期間 31日まで', async () => {
  const r = await call('/v1/days?from=2026-12-01&to=2026-12-31', 'kym_good'); assert.equal(r.s, 200); assert.equal(r.j.days.length, 31); assert.equal(r.j.days[16].kou.name, '鱖魚群');
  isErr(await call('/v1/days?from=2026-12-01&to=2027-01-01', 'kym_good'), 400, 'range_too_large');
  isErr(await call('/v1/days?from=2026-12-02&to=2026-12-01', 'kym_good'), 400, 'invalid_range');
  isErr(await call('/v1/days?from=2026-12-01', 'kym_good'), 400, 'missing_parameter');
});
await t('回数の上限 429', async () => { const r = await call('/v1/day', 'kym_limited'); isErr(r, 429, 'rate_limited'); assert.equal(r.h.get('retry-after'), '12'); assert.equal(r.h.get('x-ratelimit-remaining'), '0'); });
await t('1日の上限 429', async () => { const r = await call('/v1/day', 'kym_quota'); isErr(r, 429, 'quota_exceeded'); assert.equal(r.h.get('retry-after'), '999'); });
await t('ない道 404・POST 405・OPTIONS 204', async () => {
  isErr(await call('/v2/day', 'kym_good'), 404, 'not_found');
  isErr(await call('/v1/day', 'kym_good', 'POST'), 405, 'method_not_allowed');
  const o = await H(new Request('https://ref.supabase.co/koyomi-api/v1/day', { method: 'OPTIONS' })); assert.equal(o.status, 204); assert.match(o.headers.get('access-control-allow-headers'), /X-API-Key/);
});
// v0.99.524 使えるサイト（Origin／Referer）
await t('呼んできたサイトの読み方', () => {
  assert.equal(A.requestOrigin({ origin: 'https://ok.example' }), 'https://ok.example');
  assert.equal(A.requestOrigin({ referer: 'https://ok.example:8443/a/b?c=1#d' }), 'https://ok.example:8443');
  assert.equal(A.requestOrigin({ origin: 'null', referer: 'https://ok.example/x' }), 'https://ok.example');
  assert.equal(A.requestOrigin({ origin: 'null' }), '');
  assert.equal(A.requestOrigin({ referer: 'javascript:alert(1)' }), '');
  assert.equal(A.requestOrigin({ referer: 'not a url' }), '');
  assert.equal(A.requestOrigin({}), '');
  assert.equal(A.requestOrigin(new Headers({ Origin: 'http://localhost:5173' })), 'http://localhost:5173');
});
await t('使えるサイトの鍵：登録したサイトからは 200', async () => {
  const r = await call('/v1/day?date=2026-12-17', 'kym_site', 'GET', false, { origin: 'https://ok.example' }); assert.equal(r.s, 200); assert.equal(lastOrigin, 'https://ok.example');
  assert.equal((await call('/v1/day?date=2026-12-17', 'kym_site', 'GET', false, { referer: 'https://ok.example/page' })).s, 200);
});
await t('使えるサイトの鍵：ほかのサイト・サイト不明は 403', async () => {
  isErr(await call('/v1/day?date=2026-12-17', 'kym_site', 'GET', false, { origin: 'https://evil.example' }), 403, 'origin_not_allowed');
  isErr(await call('/v1/day?date=2026-12-17', 'kym_site'), 403, 'origin_not_allowed'); assert.equal(lastOrigin, '');
});
await t('サイト制限のない鍵は、サイトが無くても 200', async () => assert.equal((await call('/v1/day?date=2026-12-17', 'kym_good')).s, 200));
await t('health は鍵なしで 200', async () => { const r = await call('/v1/health'); assert.equal(r.s, 200); assert.equal(r.j.status, 'ok'); });
await t('DB が落ちたら 503', async () => { fail = true; const r = await call('/v1/day', 'kym_good'); fail = false; isErr(r, 503, 'service_unavailable'); });
await t('止めるスイッチ 503', async () => { mode = 'closed'; isErr(await call('/v1/day', 'kym_good'), 503, 'service_unavailable'); isErr(await call('/v1/health'), 503, 'service_unavailable'); mode = 'open'; });
// ---- 日本語の読み上げ（v1.2、2026-12-18〜。v1 に足しただけ） ----
await t('読み上げの文 2026-12-18', () => {
  const sp = A.speechJa(A.koyomiDay('2026-12-18'));
  assert.equal(sp.text, '令和8年12月18日、金曜日。二十四節気は大雪。七十二候は末候、鱖魚群（さけのうおむらがる）。鮭が川を遡る頃です。東京の日の出は午前6時45分、東南東（とうなんとう）の119度から。今日の月は、正午の月齢9.1、十日月（とおかづき）。旧暦の呼び名は、十日月（とおかづき）。旧暦では霜月十日。冬至まで、あと4日。きょうもおつかれさま！');
  assert.equal(sp.kana, 'れいわはちねん、じゅうにがつ、じゅうはちにち、きんようび。にじゅうしせっきは、たいせつ。しちじゅうにこうは、まっこう、さけのうおむらがる。鮭が川を遡る頃です。とうきょうのひのでは、ごぜんろくじよんじゅうごふん、とうなんとうの、ひゃくじゅうきゅうどから。きょうのつきは、しょうごのげつれい、きゅうてんいち、とおかづき。きゅうれきのよびなは、とおかづき。きゅうれきでは、しもつき、とおか。とうじまで、あと、よっか。きょうもおつかれさま！');
});
await t('読み上げ：節気の初日・あした・閏月・ついたち', () => {
  assert.match(A.speechJa(A.koyomiDay('2026-12-22')).text, /今日から冬至。/);
  assert.match(A.speechJa(A.koyomiDay('2026-12-22')).kana, /きょうから、とうじ。/);
  assert.match(A.speechJa(A.koyomiDay('2026-12-21')).kana, /あしたは、とうじ。きょうもおつかれさま！$/);
  const lp = A.speechJa(A.koyomiDay('2025-07-25')); assert.match(lp.text, /旧暦では閏六月一日。/); assert.match(lp.kana, /きゅうれきでは、うるうろくがつ、ついたち。/);
  assert.match(A.speechJa(A.koyomiDay('2027-01-01')).text, /^令和9年1月1日、金曜日。二十四節気は/);
  assert.match(A.speechJa(A.koyomiDay('2027-01-01')).kana, /^れいわくねん、いちがつ、ついたち、きんようび。/);
  // 旧暦の年が替わる日（旧正月）：1月1日〜旧正月の前日だけ
  assert.match(A.speechJa(A.koyomiDay('2027-01-01')).text, /今日の月は、正午の月齢23\.1、弓張月（ゆみはりづき）、下弦（かげん）のころ。旧暦の呼び名は、二十四日月（にじゅうよっかづき）。/);
  assert.match(A.speechJa(A.koyomiDay('2027-01-22')).kana, /きょうのつきは、しょうごのげつれい、じゅうよんてんさん、まんげつ、もちづき。きゅうれきのよびなは、じゅうごや、もちづき、さんごのつき。/);
  assert.match(A.speechJa(A.koyomiDay('2027-01-01')).text, /旧暦では霜月二十四日。旧暦で令和9年、丁未（ひのとひつじ）の年になるのは、旧正月（きゅうしょうがつ）の2月7日、あと37日。旧暦の1月は、雨水（うすい）を含む月。その月が始まる新月の日が、旧正月。/);
  assert.match(A.speechJa(A.koyomiDay('2027-01-01')).kana, /きゅうしょうがつの、にがつ、なのか、あと、さんじゅうしちにち。/);
  assert.match(A.speechJa(A.koyomiDay('2027-02-06')).kana, /あと、いちにち。きゅうれきのいちがつは/);
  for (const d of ['2027-02-07', '2026-12-31', '2027-06-01']) assert.doesNotMatch(A.speechJa(A.koyomiDay(d)).text, /旧正月/);
  assert.equal(A.warekiJa(A.koyomiDay('2019-04-30')).text, '和暦でいうと、平成31年4月30日。');
  assert.equal(A.warekiJa(A.koyomiDay('2019-05-01')).kana, 'われきでいうと、れいわがんねん、ごがつ、ついたち。');
  assert.match(A.warekiJa(A.koyomiDay('2033-01-01')).kana, /れいわじゅうごねん/);
  // 元号は Intl の和暦から（読めないときだけ表）
  assert.equal(A.eraOf(2027, 1, 1).src, 'intl'); assert.equal(A.eraOf(2027, 1, 1).name, '令和'); assert.equal(A.eraOf(2027, 1, 1).year, 9);
  assert.equal(A.eraOf(1989, 1, 7).name + A.eraOf(1989, 1, 7).year, '昭和64'); assert.equal(A.eraOf(1989, 1, 8).name + A.eraOf(1989, 1, 8).year, '平成1');
  assert.equal(A.eraOf(1868, 3, 1).src, 'table');
  assert.match(A.warekiJa(A.koyomiDay('2040-01-01')).kana, /れいわにじゅうにねん/);
  // 2027-01-01〜：1月1日〜立春の前日だけ、年の干支の替わり目（新暦・節切り）の3行
  assert.match(A.speechJa(A.koyomiDay('2027-01-01')).text, /年の干支の替わり目は、2つ。新暦（しんれき）でいうと、1月1日から。今年は丁未（ひのとひつじ）。節切り（せつぎり）でいうと、立春（りっしゅん）から。暦の上で丁未（ひのとひつじ）になるのは2月4日、あと34日。/);
  assert.match(A.speechJa(A.koyomiDay('2027-01-01')).kana, /しんれきでいうと、いちがつ、ついたちから。ことしは、ひのとひつじ。せつぎりでいうと、りっしゅんから。こよみのうえで、ひのとひつじになるのは、にがつ、よっか、あと、さんじゅうよっか。/);
  assert.match(A.speechJa(A.koyomiDay('2027-02-03')).kana, /あと、いちにち。あしたは、りっしゅん。きょうもおつかれさま！$/);
  for (const d of ['2027-02-04', '2026-12-31', '2027-03-01']) assert.doesNotMatch(A.speechJa(A.koyomiDay(d)).text, /替わり目/);
  for (let y = 2026; y < 2086; y++) { const e = A.etoOfYear(y); assert.ok(e.name.length === 2 && e.reading && !/undefined/.test(e.reading), String(y)); }
  assert.match(A.speechJa(A.koyomiDay('2028-02-29')).kana, /^れいわじゅうねん、にがつ、にじゅうくにち、/);
  assert.match(A.speechJa(A.koyomiDay('2027-02-04')).kana, /しちじゅうにこうは、しょこう、はるかぜこおりをとく。/);
});
await t('読み上げ：読みまちがえる語を直してある（72候すべて）', () => {
  for (let i = 0; i < 366; i++) {
    const d = new Date(Date.UTC(2027, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const k = A.speechJa(A.koyomiDay(d)).kana;
    for (const w of ['燕', 'V字', '熟す', '蓮の花', '綿の実', '大鹿の角', '黄金色', '紅葉']) assert.ok(!k.includes(w), d + ' ' + w);
  }
});
await t('読み上げ：1900〜2100年の全日で文が欠けない', () => {
  for (let ms = Date.UTC(1900, 0, 1); ms <= Date.UTC(2100, 11, 31); ms += 86400000) {
    const d = new Date(ms).toISOString().slice(0, 10), sp = A.speechJa(A.koyomiDay(d));
    if (/undefined|NaN|null/.test(sp.text + sp.kana) || /、、|、。/.test(sp.kana)) throw new Error(d + ' ' + sp.kana);
    if (/[0-9]/.test(sp.kana)) throw new Error(d + ' 数字が残る ' + sp.kana);
  }
});
const V = { id: 'test-voice', name: 'テストの声', credit: 'テストの表記' };
const manOf = async (dates, voiceId = V.id) => { const files = {}; for (const d of dates) files[d] = await A.speechHash(A.speechJa(A.koyomiDay(d)).kana, voiceId); return { version: 1, voice: V, until: dates[dates.length - 1], files }; };
await t('audio：一覧と合えば URL、合わなければ null', async () => {
  const r = A.koyomiDay('2026-12-18'), m = await manOf(['2026-12-18']);
  const a = await A.audioFor(r, m);
  assert.equal(a.audio_url, 'https://koyomiru.com/audio/ja/2026/2026-12-18.mp3?v=' + m.files['2026-12-18']);
  const { sections: _s, ...ja0 } = a.audio.ja; assert.deepEqual(ja0, { url: a.audio_url, format: 'audio/mpeg', text: A.speechJa(r).text, voice: 'テストの声', credit: 'テストの表記' });
  assert.equal((await A.audioFor(r, Object.assign({}, m, { files: { '2026-12-18': 'aaaaaaaaaaaa' } }))).audio_url, null, '文が変わった日');
  assert.equal((await A.audioFor(r, await manOf(['2026-12-18'], 'other-voice'))).audio_url, null, '声が変わった日');
  assert.equal((await A.audioFor(A.koyomiDay('2026-12-19'), m)).audio_url, null, '一覧に無い日');
  const z = await A.audioFor(r, null); assert.equal(z.audio_url, null); assert.equal(z.audio.ja.text, A.speechJa(r).text); assert.equal(z.audio.ja.credit, null);
  assert.equal((await A.audioFor(r, { files: 'x' })).audio_url, null, '壊れた一覧');
});
{
  let manMode = 'ok';
  const man = await manOf(['2026-12-17', '2026-12-18']);
  const H2 = A.createHandler({ mode: () => 'open', now: () => Date.UTC(2026, 11, 17, 3, 0), checkKey: async () => keys.good,
    audioManifest: async () => { if (manMode === 'fail') throw new Error('down'); return manMode === 'none' ? null : man; } });
  const call2 = async (path) => { const r = await H2(new Request('https://ref.supabase.co/koyomi-api' + path, { headers: { 'x-api-key': 'kym_good' } })); return { s: r.status, j: await r.json() }; };
  await t('HTTP：/v1/day に audio_url', async () => {
    const r = await call2('/v1/day?date=2026-12-18'); assert.equal(r.s, 200); assert.match(r.j.audio_url, /^https:\/\/koyomiru\.com\/audio\/ja\/2026\/2026-12-18\.mp3\?v=[0-9a-f]{12}$/);
    assert.equal(r.j.audio.ja.voice, 'テストの声'); assert.equal(r.j.kou.name, '鱖魚群', '前からの項目はそのまま');
    assert.equal((await call2('/v1/day?date=2026-12-25')).j.audio_url, null);
  });
  await t('HTTP：一覧が読めなくても暦は返す（audio_url は null）', async () => {
    manMode = 'fail'; const r = await call2('/v1/day?date=2026-12-18'); manMode = 'ok';
    assert.equal(r.s, 200); assert.equal(r.j.audio_url, null); assert.equal(r.j.sekki.name, '大雪'); assert.ok(r.j.audio.ja.text);
  });
  await t('HTTP：/v1/days も1日ずつ audio', async () => {
    const r = await call2('/v1/days?from=2026-12-17&to=2026-12-19'); assert.equal(r.j.days.length, 3);
    assert.ok(r.j.days[0].audio_url && r.j.days[1].audio_url); assert.equal(r.j.days[2].audio_url, null);
  });
  await t('HTTP：health に読み上げの残り日数', async () => {
    const r = await call2('/v1/health'); assert.equal(r.j.audio_ja_until, '2026-12-18'); assert.equal(r.j.audio_ja_ahead_days, 1);
    manMode = 'none'; const z = await call2('/v1/health'); manMode = 'ok'; assert.equal(z.j.audio_ja_until, null); assert.equal(z.j.audio_ja_ahead_days, null);
  });
  await t('HTTP：一覧なし（前の版と同じ呼び方）でも audio_url は null', async () => { const r = await call('/v1/day?date=2026-12-18', 'kym_good'); assert.equal(r.s, 200); assert.equal(r.j.audio_url, null); });
  await t('audio：セクション別（七十二候・旧暦・次の節気）', async () => {
  const r = A.koyomiDay('2026-12-18'), p = A.speechJa(r).parts;
  assert.equal(p.kou.text, '七十二候は末候、鱖魚群（さけのうおむらがる）。鮭が川を遡る頃です。');
  assert.equal(p.lunar.text, '旧暦は霜月十日です。'); assert.equal(p.lunar.kana, 'きゅうれきは、しもつき、とおかです。');
  assert.equal(p.next_sekki.text, '次の節気は冬至。12月22日、あと4日です。');
  assert.equal(A.speechJa(A.koyomiDay('2026-12-21')).parts.next_sekki.kana, 'つぎのせっきは、とうじ。あした、じゅうにがつ、にじゅうににちです。');
  assert.equal(A.speechJa(A.koyomiDay('2025-07-25')).parts.lunar.text, '旧暦は閏六月一日です。');
  assert.equal(A.speechJa(A.koyomiDay('2026-12-18')).parts.kou.kana, A.speechJa(A.koyomiDay('2026-12-20')).parts.kou.kana, '同じ候の日は同じ文');
  const m = await manOf(['2026-12-18']);
  const hk = await A.speechHash(p.kou.kana, V.id), hn = await A.speechHash(p.next_sekki.kana, V.id);
  const a = await A.audioFor(r, Object.assign({}, m, { parts: [hk, hn] }));
  assert.equal(a.audio.ja.sections.kou.url, 'https://koyomiru.com/audio/ja/parts/' + hk + '.mp3');
  assert.equal(a.audio.ja.sections.lunar.url, null, '一覧に無いセクションは null'); assert.equal(a.audio.ja.sections.lunar.text, p.lunar.text);
  assert.equal(a.audio.ja.sections.next_sekki.url, 'https://koyomiru.com/audio/ja/parts/' + hn + '.mp3');
  assert.equal(a.audio_url, 'https://koyomiru.com/audio/ja/2026/2026-12-18.mp3?v=' + m.files['2026-12-18'], '1本の方はそのまま');
  const old = await A.audioFor(r, m); assert.deepEqual(Object.keys(old.audio.ja.sections), ['kou', 'lunar', 'next_sekki']); assert.equal(old.audio.ja.sections.kou.url, null, 'parts の無い古い一覧');
  const z = await A.audioFor(r, null); assert.equal(z.audio.ja.sections.kou.url, null); assert.equal(z.audio.ja.format, null);
  const ov = await A.audioFor(r, Object.assign({}, m, { voice: Object.assign({}, V, { id: 'other-voice' }), parts: [hk] })); assert.equal(ov.audio.ja.sections.kou.url, null, '声が変わったら出さない');
  for (let ms = Date.UTC(2027, 0, 1); ms < Date.UTC(2028, 0, 1); ms += 86400000) {
    const q = A.speechJa(A.koyomiDay(new Date(ms).toISOString().slice(0, 10))).parts;
    for (const k of A.SPEECH_PARTS) { assert.ok(!/undefined|NaN|[0-9]/.test(q[k].kana), k + ' ' + q[k].kana); assert.ok(!/undefined|NaN/.test(q[k].text)); }
  }
});
await t('覚えている暦の答えに audio を混ぜない', () => assert.ok(!('audio' in A.koyomiDay('2026-12-18')) && !('audio_url' in A.koyomiDay('2026-12-18'))));
}
// ---- 鍵なしの入口 /v1/public/day（2026-12-18〜） ----
await t('IPのまとめ方（IPv4・IPv6は/64・包んだ形・読めないもの）', () => {
  const c = { '1.2.3.4': '1.2.3.4', '1.2.3.4:80': '1.2.3.4', '256.1.1.1': '', '::ffff:1.2.3.4': '1.2.3.4', '::FFFF:0102:0304': '1.2.3.4',
    '2001:db8::1': '2001:db8:0:0::/64', '2001:db8:0:0:ffff::9': '2001:db8:0:0::/64', '[2001:db8::1]:443': '2001:db8:0:0::/64', 'fe80::1%eth0': 'fe80:0:0:0::/64',
    '1::2::3': '', 'abc': '', '': '', '2001:db8:1:2:3:4:5:6:7': '' };
  for (const [k, v] of Object.entries(c)) assert.equal(A.ipBucket(k), v, k);
  const h = (o) => new Headers(o);
  assert.equal(A.clientIp(h({ 'x-forwarded-for': '9.9.9.9, 1.1.1.1', 'cf-connecting-ip': '2.2.2.2' })), '2.2.2.2');
  assert.equal(A.clientIp(h({ 'x-forwarded-for': '3.3.3.3, 1.1.1.1' })), '3.3.3.3');
  assert.equal(A.clientIp(h({})), '');
});
await t('名札：小文字にそろえる・形が違えば unknown・?client= でも', () => {
  const h = (o) => new Headers(o);
  assert.equal(A.clientTag(h({ 'x-koyomiru-client': 'Rokid-Glasses' })), 'rokid-glasses');
  assert.equal(A.clientTag(h({}), new URLSearchParams('client=web.app')), 'web.app');
  assert.equal(A.clientTag(h({ 'x-koyomiru-client': 'bad tag' })), 'unknown');
  assert.equal(A.clientTag(h({})), 'unknown');
  assert.equal(A.clientTag(h({ 'x-koyomiru-client': 'a'.repeat(41) })), 'unknown');
});
{
  let pmode = 'open', amode = 'open', pub = { ok: true, limit_min: 60, remaining_min: 59, reset_min_sec: 20, limit_day: 2000, remaining_day: 1999, reset_day_sec: 5000 }, pubCalls = [], keyCalls = 0, pfail = false;
  const HP = A.createHandler({ mode: () => amode, publicMode: () => pmode, now: () => Date.UTC(2026, 11, 17, 3, 0),
    checkKey: async () => { keyCalls++; return keys.good; },
    checkPublic: async (ip, client) => { pubCalls.push([ip, client]); if (pfail) throw new Error('db down'); return pub; } });
  const callP = async (path, headers = {}, method = 'GET') => { const r = await HP(new Request('https://ref.supabase.co/koyomi-api' + path, { method, headers })); const tx = await r.text(); return { s: r.status, h: r.headers, j: tx ? JSON.parse(tx) : null }; };
  await t('鍵なし：/v1/day と同じ中身が鍵なしで返る（名札・IPを DB へ）', async () => {
    pubCalls = []; const kc = keyCalls;
    const r = await callP('/v1/public/day?date=2026-12-17', { 'x-koyomiru-client': 'rokid-glasses', 'cf-connecting-ip': '203.0.113.9' });
    assert.equal(r.s, 200); assert.equal(r.j.kou.name, '鱖魚群'); assert.equal(r.j.meta.access, 'public'); assert.equal(r.j.meta.api_version, '1');
    const k = await call('/v1/day?date=2026-12-17', 'kym_good'); const { meta: _a, ...pj } = r.j; const { meta: _b, ...kj } = k.j; assert.deepEqual(pj, kj, '中身は鍵つきと同じ');
    assert.deepEqual(pubCalls, [['203.0.113.9', 'rokid-glasses']]); assert.equal(keyCalls, kc, '鍵の確かめはしない');
    assert.equal(r.h.get('x-ratelimit-remaining'), '59'); assert.equal(r.h.get('x-quota-remaining'), '1999'); assert.match(r.h.get('cache-control'), /^public, max-age=3600/);
    assert.equal(r.h.get('access-control-allow-origin'), '*');
  });
  await t('鍵なし：月も返る', async () => { const r = await callP('/v1/public/day?date=2026-12-18'); assert.equal(r.j.moon.display.line, '月齢9.1・十日月'); assert.equal(typeof r.j.moon.view.tilt_deg, 'number'); });
  await t('鍵なし：日付なし＝その地域の今日・名札なしは unknown', async () => {
    pubCalls = []; const r = await callP('/v1/public/day?tz=America/Los_Angeles'); assert.equal(r.j.date, '2026-12-16'); assert.match(r.h.get('cache-control'), /max-age=300/);
    assert.deepEqual(pubCalls, [['', 'unknown']]);
  });
  await t('鍵なし：X-API-Key が付いていても鍵は見ない', async () => { const kc = keyCalls; assert.equal((await callP('/v1/public/day', { 'x-api-key': 'kym_bad' })).s, 200); assert.equal(keyCalls, kc); });
  await t('鍵なし：まちがった呼び出しは数えない', async () => {
    pubCalls = []; isErr(await callP('/v1/public/day?date=2026-02-30'), 400, 'invalid_date'); isErr(await callP('/v1/public/day?tz=Mars/Base'), 400, 'invalid_timezone');
    isErr(await callP('/v1/public/day?date=2101-01-01'), 400, 'date_out_of_range'); assert.equal(pubCalls.length, 0);
  });
  await t('鍵なし：1日分だけ（/v1/public/days は無い）', async () => isErr(await callP('/v1/public/days?from=2026-12-01&to=2026-12-02'), 404, 'not_found'));
  await t('鍵なし：IPの1分 429・1日 429・全体 429（Retry-After つき）', async () => {
    pub = { ok: false, code: 'rate_limited', limit_min: 60, remaining_min: 0, reset_min_sec: 17, limit_day: 2000, remaining_day: 1500, reset_day_sec: 5000 };
    let r = await callP('/v1/public/day'); isErr(r, 429, 'rate_limited'); assert.equal(r.h.get('retry-after'), '17'); assert.equal(r.h.get('x-ratelimit-remaining'), '0');
    pub = { ok: false, code: 'quota_exceeded', limit_min: 60, remaining_min: 10, reset_min_sec: 17, limit_day: 2000, remaining_day: 0, reset_day_sec: 5000 };
    r = await callP('/v1/public/day'); isErr(r, 429, 'quota_exceeded'); assert.equal(r.h.get('retry-after'), '5000');
    pub = { ok: false, code: 'capacity_exceeded', reset_day_sec: 4321 };
    r = await callP('/v1/public/day'); isErr(r, 429, 'capacity_exceeded'); assert.equal(r.h.get('retry-after'), '4321'); assert.equal(r.h.get('x-ratelimit-limit'), null);
    pub = { ok: false, code: 'weird' }; r = await callP('/v1/public/day'); isErr(r, 503, 'service_unavailable');
    pub = { ok: true, limit_min: 60, remaining_min: 59, reset_min_sec: 20, limit_day: 2000, remaining_day: 1999, reset_day_sec: 5000 };
  });
  await t('鍵なし：DB が落ちたら 503（Retry-After 60）', async () => { pfail = true; const r = await callP('/v1/public/day'); pfail = false; isErr(r, 503, 'service_unavailable'); assert.equal(r.h.get('retry-after'), '60'); });
  await t('止める：KOYOMI_PUBLIC_MODE=closed は鍵なしだけ 503、鍵つきは動く', async () => {
    pmode = 'closed'; pubCalls = [];
    const r = await callP('/v1/public/day'); isErr(r, 503, 'service_unavailable'); assert.equal(r.h.get('retry-after'), '3600'); assert.equal(pubCalls.length, 0);
    assert.equal((await HP(new Request('https://ref.supabase.co/koyomi-api/v1/day?date=2026-12-17', { headers: { 'x-api-key': 'kym_good' } }))).status, 200);
    assert.equal((await callP('/v1/health')).j.public_day, 'closed');
    pmode = 'open'; assert.equal((await callP('/v1/health')).j.public_day, 'open');
  });
  await t('止める：KOYOMI_API_MODE=closed は鍵なしも 503', async () => { amode = 'closed'; const r = await callP('/v1/public/day'); amode = 'open'; isErr(r, 503, 'service_unavailable'); });
  await t('鍵なし：OPTIONS で名札の見出しを許す・HEAD も通る', async () => {
    const r = await HP(new Request('https://ref.supabase.co/koyomi-api/v1/public/day', { method: 'OPTIONS' })); assert.equal(r.status, 204);
    assert.match(r.headers.get('access-control-allow-headers'), /X-Koyomiru-Client/);
    assert.equal((await HP(new Request('https://ref.supabase.co/koyomi-api/v1/public/day', { method: 'HEAD' }))).status, 200);
    isErr(await callP('/v1/public/day', {}, 'POST'), 405, 'method_not_allowed');
  });
  await t('鍵なし：checkPublic の無い入口（古い呼び方）は 503・health は unavailable', async () => {
    isErr(await call('/v1/public/day'), 503, 'service_unavailable'); assert.equal((await call('/v1/health')).j.public_day, 'unavailable');
  });
  await t('鍵なし：IPの形だけを残すデバッグはIPの値を書かない', async () => {
    const logs = []; const HL = A.createHandler({ mode: () => 'open', checkPublic: async () => pub, log: (o) => logs.push(JSON.stringify(o)) });
    await HL(new Request('https://ref.supabase.co/koyomi-api/v1/public/day', { headers: { 'x-koyomiru-debug-ip': '1', 'x-forwarded-for': '198.51.100.7, 10.0.0.1', 'cf-connecting-ip': '198.51.100.7' } }));
    assert.ok(logs.some((l) => l.includes('"ipdebug"') && l.includes('"cf_first":true'))); assert.ok(!logs.some((l) => l.includes('198.51.100.7') || l.includes('10.0.0.1')));
  });
}
// ---- 月（v1.4、2026-12-18。アプリの計算の写し。値は astronomy-engine・国立天文台の朔弦望と照らして決めた） ----
const inNight = (iso, at) => { const ms = Date.parse(at), s = A.jstDayStartMs(iso); return ms >= s + 16 * 3600000 && ms <= s + 32 * 3600000; };
await t('月：2026-12-24 満月（10:28）・旧暦十六日＝十六夜', () => {
  const m = A.moonOf('2026-12-24', null);
  assert.equal(m.age, 15.1); assert.equal(m.age_time, '2026-12-24T12:00+09:00'); assert.equal(m.lunar_day, 16);
  assert.equal(m.name, '十六夜'); assert.equal(m.reading, 'いざよい'); assert.equal(m.phase, 'full'); assert.equal(m.emoji, '🌕');
  assert.deepEqual(m.event, { type: 'full', name: '満月', time: '2026-12-24T10:28+09:00' });
  assert.equal(m.view.basis, 'night'); assert.ok(inNight('2026-12-24', m.view.at)); assert.ok(m.view.illumination > 0.99);
  assert.equal(m.display.line, '月齢15.1・十六夜・満月');
});
await t('月：2026-12-18 夕方の上弦すぎは右が光る', () => {
  const m = A.moonOf('2026-12-18', null);
  assert.equal(m.age, 9.1); assert.equal(m.name, '十日月'); assert.equal(m.phase, 'first_quarter'); assert.equal(m.event, null);
  assert.equal(m.view.at, '2026-12-18T18:30+09:00'); assert.equal(m.view.basis, 'night'); assert.equal(m.view.waxing, true);
  assert.ok(Math.abs(m.view.illumination - 0.62) < 0.01); assert.ok(m.view.tilt_deg > -45 && m.view.tilt_deg < 0, '右下が光る');
  assert.deepEqual(m.view.place, { name: '東京', lat: 35.6581, lng: 139.7414 }); assert.equal(m.view.direction, '南');
  assert.equal(m.display.line, '月齢9.1・十日月');
});
await t('月：2027-01-01 明け方の下弦すぎは左が光る', () => {
  const m = A.moonOf('2027-01-01', null); assert.equal(m.view.waxing, false); assert.ok(Math.abs(m.view.tilt_deg) > 120); assert.equal(m.phase, 'last_quarter');
});
await t('月：新月の日（2026-12-09）は昼のいちばん高い時刻', () => {
  const m = A.moonOf('2026-12-09', null); assert.equal(m.event.name, '新月'); assert.equal(m.event.time, '2026-12-09T09:52+09:00');
  assert.equal(m.view.basis, 'daytime'); assert.ok(m.view.at.startsWith('2026-12-09T')); assert.ok(m.view.illumination < 0.01);
});
await t('月：今（日付なし）は、月が出ていれば今・出ていなければ今夜', () => {
  const up = Date.UTC(2026, 11, 17, 11, 0);   // 日本時間 20:00（上弦の月が高い）
  let m = A.moonOf('2026-12-17', up); assert.equal(m.view.basis, 'now'); assert.equal(m.view.at, '2026-12-17T20:00+09:00');
  const down = Date.UTC(2026, 11, 17, 0, 0);   // 日本時間 9:00（まだ出ていない）
  m = A.moonOf('2026-12-17', down); assert.notEqual(m.view.basis, 'now'); assert.ok(inNight('2026-12-17', m.view.at));
});
await t('月：はじと終わりの日も止まらない・値の範囲', () => {
  for (const iso of ['1900-01-01', '2000-02-29', '2100-12-31']) {
    const m = A.moonOf(iso, null);
    assert.ok(m.age >= 0 && m.age < 30.5); assert.ok(m.lunar_day >= 1 && m.lunar_day <= 30 && m.name);
    assert.ok(Number.isFinite(m.view.tilt_deg) && m.view.tilt_deg >= -180 && m.view.tilt_deg <= 180);
    assert.ok(m.view.illumination >= 0 && m.view.illumination <= 1); assert.match(m.view.at, /^\d{4}-\d\d-\d\dT\d\d:\d\d\+09:00$/);
  }
});
await t('日の出：東京の時刻と方角（度数）。元日は初日の出（2027-01-01 本人「118度ってすごい分かりやすい」）', () => { assert.match(A.speechJa(A.koyomiDay('2027-01-01')).text, /東京の初日の出は午前6時50分、東南東（とうなんとう）の118度から。/); assert.equal(A.speechJa(A.koyomiDay('2027-01-01')).kana.match(/とうきょうの[^。]*。/)[0], 'とうきょうのはつひのでは、ごぜんろくじごじゅっぷん、とうなんとうの、ひゃくじゅうはちどから。'); assert.equal(A.numKana(60), 'ろくじゅう'); assert.equal(A.numKana(301), 'さんびゃくいち'); assert.equal(A.clockKana(Date.UTC(2027, 5, 20, 19, 21)), 'ごぜんよじにじゅういっぷん'); assert.equal(A.clockKana(Date.UTC(2027, 0, 1, 8, 0)), 'ごごごじちょうど'); });
await t('月：koyomiDay（声の文のもと）には入れない', () => { assert.equal(A.koyomiDay('2026-12-24').moon, undefined); assert.ok(A.speechJa(A.koyomiDay('2026-12-24')).text.includes('今日の月は、正午の月齢'));   /* 2027-01-01 本人「月齢が知りたいんだよ」で声の文には入れた */ });
await t('HTTP：/v1/day・/v1/days に月', async () => {
  let r = await call('/v1/day?date=2026-12-24', 'kym_good'); assert.equal(r.j.moon.name, '十六夜'); assert.equal(r.j.moon.view.basis, 'night'); assert.equal(r.j.kou.name, A.koyomiDay('2026-12-24').kou.name);
  r = await call('/v1/days?from=2026-12-01&to=2026-12-03', 'kym_good'); assert.ok(r.j.days.every((d) => d.moon && d.moon.view && d.moon.view.basis !== 'now'));
  r = await call('/v1/day', 'kym_good'); assert.equal(r.j.date, '2026-12-17'); assert.ok(r.j.moon.view.at);   // 今（日本時間 12:00）
});
console.log('暦APIの点検：' + n + '件 OK');
