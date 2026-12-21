// こよみるの「ページの来訪を数える」（ログイン不要の静的ページ用。正はこの1か所）
// 【権威】2026-12-21 きくモンさん「2つとも進めて」（名曲集ページにも本体と同じ数え方を入れる）
//   背景：Xの数字（インプレッション）があてにならず、Xから何人来たか分からない。こよみる側で数える。
//
// 使い方：<script src="/koyomi-visit.js" data-page="meikyoku" defer></script>
//   ・記録の置き場は本体と同じ koyomiru_visits（別の正を作らない）。page 列にページの名前を入れる。
//   ・同じ端末・同じ日・同じページは1行（DBの一意の決まり＋端末の済みの印）。
//   ・端末の匿名ID（koyomiru_visitor_id）は本体と共通。名前・メール・IPは送らない。
//   ・開発者の端末（koyomiru_dev_visitor）は is_dev、機械は is_bot の印を付けて送る（消さない。人の数から外すのは集計のとき）。
//   ・本体の済みの印（koyomiru_visit_recorded_on・koyomiru_first_visit_done）には触らない。
//   ・失敗しても黙る。数えることでページが止まることは絶対にない。
(function (root) {
  'use strict';
  var SB = 'https://xycuxzvejevyylwmkwsk.supabase.co';
  var SBK = 'sb_publishable_dW2N9PS9rcVlMBgsfh20pw_uBEA0QAv';
  var HOSTS = { 'koyomiru.com': 1, 'www.koyomiru.com': 1 };   // 本番だけ数える（手元・試験の環境では送らない）
  var VISITOR_KEY = 'koyomiru_visitor_id';
  var DEV_KEY = 'koyomiru_dev_visitor';

  // 機械の見分け（本体 index.html の _koyomiVisitMachineHint と同じ決まり。テストで同じ答えを確かめる）
  function machineHint(nav) {
    var n = nav || {}, ua = String(n.userAgent || '');
    if (n.webdriver === true) return '自動操作';
    if (/cubot/i.test(ua)) return '';   // 「CUBOT」はスマホの名前（機械ではない）
    if (/(bot|crawler|spider|slurp)[\/ ;)_-]|headlesschrome|lighthouse|facebookexternalhit|embedly|bingpreview|google-inspectiontool/i.test(ua)) return '巡回の名乗り';
    return '';
  }

  // 来た元：?from= か ?utm_source= を先に見る。無ければ参照元・アプリ内ブラウザの名乗りから（本体と同じ順）
  function sourceOf(loc, ref, ua) {
    try {
      var params = new URLSearchParams(String((loc && loc.search) || ''));
      var f = params.get('from') || params.get('utm_source');
      if (f) return String(f).slice(0, 40);
      ref = String(ref || '');
      var host = '';
      try { host = ref ? new URL(ref).hostname : ''; } catch (e) { host = ''; }
      if (host === 'note.com' || /\.note\.com$/.test(host)) return 'note';
      if (host === 'x.com' || host === 'twitter.com' || host === 't.co' || /\.(x|twitter)\.com$/.test(host)) return 'x';
      if (/discord/.test(host)) return 'discord';
      if (host && HOSTS[host]) return 'inside';   // こよみるの中のリンクから
      if (!ref) {
        ua = String(ua || '');
        if (/Discord/i.test(ua)) return 'discord';
        if (/Line\//i.test(ua)) return 'line';
        if (/FBAN|FBAV|Instagram/i.test(ua)) return 'meta';
        if (/Twitter/i.test(ua)) return 'x';
        return 'direct';
      }
      return 'other';
    } catch (e) { return 'direct'; }
  }

  function localDay(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // 送る中身を作る（送らないときは null）。env は試験で差し替えられるようにまとめて受け取る
  function buildVisit(page, env) {
    try {
      if (!/^[a-z0-9_-]{1,40}$/.test(String(page || '')) || page === 'app') return null;   // app は本体の名前
      var w = env.window, ls = env.localStorage;
      if (!w || !ls || !HOSTS[String((w.location && w.location.hostname) || '')]) return null;
      try { if (w.self !== w.top) return null; } catch (eF) { return null; }   // 埋め込みは数えない
      var day = localDay(env.now || new Date());
      var doneKey = 'koyomiru_visit_recorded_on:' + page;
      if (ls.getItem(doneKey) === day) return null;   // 今日このページはもう数えた
      var vid = ls.getItem(VISITOR_KEY);
      if (!vid) {
        var c = w.crypto;
        vid = (c && c.randomUUID) ? c.randomUUID() : 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        ls.setItem(VISITOR_KEY, vid);
      }
      var firstKey = 'koyomiru_first_visit_done:' + page;
      var isFirst = !ls.getItem(firstKey) && !ls.getItem('koyomiru_first_visit_done');
      var nav = w.navigator || {}, why = machineHint(nav), tz = '';
      try { tz = String((Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || '').slice(0, 64); } catch (eT) {}
      return {
        doneKey: doneKey, firstKey: firstKey, day: day,
        row: {
          visitor_id: vid, visit_date: day, page: page,
          source: sourceOf(w.location, (w.document && w.document.referrer) || '', nav.userAgent),
          is_first: isFirst, is_logged_in: false, app_version: null,
          is_dev: ls.getItem(DEV_KEY) === '1',
          is_bot: !!why, bot_reason: why || null, tz: tz || null, user_id: null
        }
      };
    } catch (e) { return null; }
  }

  function recordPageVisit(page, env) {
    env = env || { window: root, localStorage: (function () { try { return root.localStorage; } catch (e) { return null; } })(), fetch: root.fetch };
    var v = buildVisit(page, env);
    if (!v || typeof env.fetch !== 'function') return Promise.resolve(false);
    return env.fetch(SB + '/rest/v1/koyomiru_visits', {
      method: 'POST', keepalive: true,
      headers: { 'apikey': SBK, 'Authorization': 'Bearer ' + SBK, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
      body: JSON.stringify(v.row)
    }).then(function (r) {
      // 記録できた・もう今日の記録があった（409）ときだけ印。ほかの失敗は次に開いたとき送り直す
      if (r && (r.ok || r.status === 409)) {
        try { env.localStorage.setItem(v.doneKey, v.day); env.localStorage.setItem(v.firstKey, v.day); } catch (eM) {}
        return true;
      }
      return false;
    }, function () { return false; });
  }

  var api = { machineHint: machineHint, sourceOf: sourceOf, buildVisit: buildVisit, recordPageVisit: recordPageVisit };
  root.koyomiPageVisit = api;

  // 読み込まれたページで1回だけ（少し待つ：開いてすぐ閉じたものは数えない）
  try {
    var me = root.document && root.document.currentScript;
    var page = me && me.getAttribute('data-page');
    if (page) root.setTimeout(function () { recordPageVisit(page); }, 1200);
  } catch (e) {}
})(typeof window !== 'undefined' ? window : globalThis);
