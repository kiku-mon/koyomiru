// v0.99.420: 特商法・利用規約・プライバシーポリシーを、アドレスで直接開けるページ（/tokushoho/ ・ /terms/ ・ /privacy/）
// 【権威】2026-12-13「してよい」（Stripeの本人確認で特商法ページのアドレスを聞かれるため）
// 中身はアプリ（index.html）の文書をそのまま読み込んで出す。文書の正はアプリの中の1か所だけ（ここに文章を書き写さない）
(function () {
  var SECS = { privacy: ['legalSecPrivacy', 'プライバシーポリシー'], terms: ['legalSecTerms', '利用規約'], tokushoho: ['legalSecTokushoho', '特定商取引法に基づく表記'] };
  var sec = document.documentElement.getAttribute('data-legal');
  if (!SECS[sec]) sec = 'privacy';
  var box = document.getElementById('legalBody');
  var nav = document.getElementById('legalNav');
  nav.innerHTML = Object.keys(SECS).map(function (k) {
    var on = k === sec;
    return '<a href="/' + k + '/"' + (on ? ' aria-current="page"' : '') + ' style="padding:8px 16px;border-radius:20px;font-size:0.82em;font-weight:600;text-decoration:none;border:1px solid ' + (on ? '#7a6540;background:#7a6540;color:#fff' : '#d9c9a8;background:transparent;color:#7a6540') + ';">' + (k === 'tokushoho' ? '特商法表記' : k === 'terms' ? '利用規約' : 'プライバシー') + '</a>';
  }).join('');
  var fail = function () {
    box.innerHTML = '<p>文書を読み込めませんでした。電波のよいところで読み直すか、<a href="/" style="color:#7a6540;">こよみる</a>の「設定」からご覧ください。</p>';
  };
  fetch('/index.html', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); }).then(function (html) {
    var a = html.indexOf('<div id="legalView"'), b = html.indexOf('<!-- ===== legalView ここまで ===== -->');
    if (a < 0 || b < a) throw new Error('marker');
    var doc = new DOMParser().parseFromString('<div>' + html.slice(a, b) + '</div>', 'text/html');
    var el = doc.getElementById(SECS[sec][0]);
    if (!el) throw new Error('section');
    // 念のため、動く部品（script・on〜）は持ち込まない
    Array.prototype.forEach.call(el.querySelectorAll('script,iframe,object,embed'), function (n) { n.remove(); });
    Array.prototype.forEach.call(el.querySelectorAll('*'), function (n) {
      Array.prototype.slice.call(n.attributes).forEach(function (at) { if (/^on/i.test(at.name) || (/^(href|src)$/i.test(at.name) && /^\s*javascript:/i.test(at.value))) n.removeAttribute(at.name); });
    });
    el.removeAttribute('id'); el.style.display = 'block';
    box.innerHTML = ''; box.appendChild(document.importNode(el, true));
  }).catch(fail);
})();
