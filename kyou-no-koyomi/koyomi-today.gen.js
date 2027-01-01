// 自動で作ったファイル。手で直さない。
// 元：index.html（node tools/build-kyou-no-koyomi.js で写す）。暦の正は index.html の1か所。
/* eslint-disable */
function getLocalDateStr(date) {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

var _userGeoLocation = null;

var _TOKYO_GEO = { lat: 35.6581, lng: 139.7414 };

function _moonGeoPosition(jd) {
  var rad = Math.PI / 180;
  var T = (jd - 2451545.0) / 36525;
  var Lp = 218.3164477 + 481267.88123421 * T;   // 月の平均黄経
  var D  = (297.8501921 + 445267.1114034 * T) * rad;   // 月と太陽の離れ
  var M  = (357.5291092 + 35999.0502909 * T) * rad;    // 太陽の平均近点角
  var Mp = (134.9633964 + 477198.8675055 * T) * rad;   // 月の平均近点角
  var F  = (93.2720950 + 483202.0175233 * T) * rad;    // 月の昇交点からの離れ
  var lon = Lp + 6.288774 * Math.sin(Mp) + 1.274027 * Math.sin(2 * D - Mp) + 0.658314 * Math.sin(2 * D) + 0.213618 * Math.sin(2 * Mp)
    - 0.185116 * Math.sin(M) - 0.114332 * Math.sin(2 * F) + 0.058793 * Math.sin(2 * D - 2 * Mp) + 0.057066 * Math.sin(2 * D - M - Mp)
    + 0.053322 * Math.sin(2 * D + Mp) + 0.045758 * Math.sin(2 * D - M);
  var lat = 5.128122 * Math.sin(F) + 0.280602 * Math.sin(Mp + F) + 0.277693 * Math.sin(Mp - F) + 0.173237 * Math.sin(2 * D - F)
    + 0.055413 * Math.sin(2 * D - F + Mp) + 0.046271 * Math.sin(2 * D - F - Mp);
  var distKm = 385000.56 - 20905.355 * Math.cos(Mp) - 3699.111 * Math.cos(2 * D - Mp) - 2955.968 * Math.cos(2 * D) - 569.925 * Math.cos(2 * Mp);
  return { lon: lon, lat: lat, parallax: Math.asin(6378.14 / distKm) };   // parallax はラジアン（地上から見たずれの大きさ）
}

function _calcMoonTiltDeg(date, geo) {
      var rad = Math.PI / 180, deg = 180 / Math.PI;
      var g = (geo && typeof geo.lat === 'number') ? geo : _TOKYO_GEO;
      var d = (date instanceof Date) ? date : new Date();
      // ユリウス日（UTC基準）
      var jd = d.getTime() / 86400000 + 2440587.5;
      var T = (jd - 2451545.0) / 36525;

      // 太陽の黄経（低精度）
      var L0 = 280.46646 + 36000.76983 * T;
      var M  = 357.52911 + 35999.05029 * T;
      var C  = (1.914602 - 0.004817 * T) * Math.sin(M * rad) + 0.019993 * Math.sin(2 * M * rad);
      var sunLon = (L0 + C) % 360;

      // 月の黄経・黄緯（v0.58.13: 補正の項を足した共通の道具から）
      var _mp = _moonGeoPosition(jd);
      var moonLon = _mp.lon, moonLat = _mp.lat;

      var eps = 23.439 - 0.0000004 * (jd - 2451545.0);   // 地軸の傾き

      // 黄道座標 → 赤道座標
      function toEquatorial(lon, lat) {
        var l = lon * rad, b = lat * rad, e = eps * rad;
        var ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
        var dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
        return { ra: ra, dec: dec };
      }
      var S = toEquatorial(sunLon, 0);
      var Mo = toEquatorial(moonLon, moonLat);

      // グリニッジ恒星時 → その土地の恒星時 → 月の時角
      // 時角は -180〜180 に収める。収めないと視差角が大きく狂う
      // （373度のような値のまま計算し、上弦の向きが100度近くずれていた）。
      var gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0);
      var lstDeg = ((gmst + g.lng) % 360 + 360) % 360;
      var Hdeg = ((lstDeg - Mo.ra * deg + 540) % 360) - 180;
      var H = Hdeg * rad;
      // v0.58.13: 地上から見たずれ（視差）。月は近いので、地球の中心から見た位置と、地上から見た位置が最大で約1度ずれる（ミーウス第40章）
      (function() {
        var phi = g.lat * rad, sp = Math.sin(_mp.parallax);
        var den = Math.cos(Mo.dec) - Math.cos(phi) * sp * Math.cos(H);
        var dA = Math.atan2(-Math.cos(phi) * sp * Math.sin(H), den);
        var decT = Math.atan2((Math.sin(Mo.dec) - Math.sin(phi) * sp) * Math.cos(dA), den);
        Mo = { ra: Mo.ra + dA, dec: decT };
        H = H - dA;
      })();

      // ① 太陽の向き（月から見て、天の北極を0度として東回りに測る角度）
      // 分子は「太陽の赤経が月よりどれだけ東にあるか」。
      // ra の引き算の向きを逆にすると、明るい側が左右反対になる。
      // 上弦の夕方（南の空・右が光る）で 0度付近になることを確かめてある。
      var chi = Math.atan2(
        Math.cos(S.dec) * Math.sin(Mo.ra - S.ra),
        Math.sin(S.dec) * Math.cos(Mo.dec) - Math.cos(S.dec) * Math.sin(Mo.dec) * Math.cos(Mo.ra - S.ra)
      );
      // ② 天の北極が、地平線に対してどれだけ傾いているか（視差角）
      var q = Math.atan2(
        Math.sin(H),
        Math.tan(g.lat * rad) * Math.cos(Mo.dec) - Math.sin(Mo.dec) * Math.cos(H)
      );
      // ③ 地平線から測った「明るい側の向き」
      // chi と q は測る向きが逆なので、引くのではなく足す。
      // 引く形にしていたときは、上弦の夕方が70度ずれていた。
      var tilt = (chi + q) * deg;
      // 0度＝右が光る、90度＝上、-90度＝下。-180〜180 に収める
      var out = 90 - tilt;
      while (out > 180) out -= 360;
      while (out < -180) out += 360;
      return out;
    }

function _moonSunAltDeg(date, geo) {
      var rad = Math.PI / 180, deg = 180 / Math.PI;
      var g = (geo && typeof geo.lat === 'number') ? geo : _TOKYO_GEO;
      var jd = date.getTime() / 86400000 + 2440587.5;
      var T = (jd - 2451545.0) / 36525;
      var L0 = 280.46646 + 36000.76983 * T, M = 357.52911 + 35999.05029 * T;
      var C = (1.914602 - 0.004817 * T) * Math.sin(M * rad) + 0.019993 * Math.sin(2 * M * rad);
      var sunLon = L0 + C;
      var _mp = _moonGeoPosition(jd);   // v0.58.13: 補正の項を足した共通の道具から
      var moonLon = _mp.lon, moonLat = _mp.lat;
      var e = 23.439 * rad, p = g.lat * rad;
      var gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0);
      var lst = (((gmst + g.lng) % 360) + 360) % 360 * rad;
      function alt(lon, lat) {
        var l = lon * rad, b = lat * rad;
        var ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
        var dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
        var H = lst - ra;
        return Math.asin(Math.sin(dec) * Math.sin(p) + Math.cos(dec) * Math.cos(H) * Math.cos(p)) * deg;
      }
      var mAlt = alt(moonLon, moonLat);
      mAlt -= (_mp.parallax * deg) * Math.cos(mAlt * rad);   // v0.58.13: 地上から見ると、月は少し低く見える（視差）
      return { moon: mAlt, sun: alt(sunLon, 0) };
    }

function _moonViewTime(date, geo, dayStartMs) {
      var base = (typeof dayStartMs === 'number' && isFinite(dayStartMs)) ? new Date(dayStartMs)
        : new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
      var best = null, bestAlt = -99;
      for (var m = 16 * 60; m <= 32 * 60; m += 15) {     // その日16時〜翌朝8時
        var t = new Date(base.getTime() + m * 60000);
        var a = _moonSunAltDeg(t, geo);
        if (a.sun <= -6 && a.moon >= 5 && a.moon > bestAlt) { bestAlt = a.moon; best = t; }
      }
      if (best) return best;
      for (var m2 = 0; m2 < 24 * 60; m2 += 15) {          // 夜に出ないときは、その日の昼
        var t2 = new Date(base.getTime() + m2 * 60000);
        var a2 = _moonSunAltDeg(t2, geo);
        if (a2.moon > bestAlt) { bestAlt = a2.moon; best = t2; }
      }
      return best || new Date(base.getTime() + 12 * 3600000);
    }

function _moonPhaseJDE(k, type) {
      var rad = Math.PI / 180;
      var T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
      var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.000000150 * T3 + 0.00000000073 * T4;
      var E = 1 - 0.002516 * T - 0.0000074 * T2;
      var M  = (2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * rad;
      var Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * rad;
      var F  = (160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * rad;
      var Om = (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * rad;
      var s = Math.sin, c = Math.cos, x = 0;
      if (type === 0 || type === 2) {
        var nm = (type === 0);
        x += (nm ? -0.40720 : -0.40614) * s(Mp);
        x += (nm ?  0.17241 :  0.17302) * E * s(M);
        x += (nm ?  0.01608 :  0.01614) * s(2 * Mp);
        x += (nm ?  0.01039 :  0.01043) * s(2 * F);
        x += (nm ?  0.00739 :  0.00734) * E * s(Mp - M);
        x += (nm ? -0.00514 : -0.00515) * E * s(Mp + M);
        x += (nm ?  0.00208 :  0.00209) * E * E * s(2 * M);
        x += -0.00111 * s(Mp - 2 * F);
        x += -0.00057 * s(Mp + 2 * F);
        x +=  0.00056 * E * s(2 * Mp + M);
        x += -0.00042 * s(3 * Mp);
        x +=  0.00042 * E * s(M + 2 * F);
        x +=  0.00038 * E * s(M - 2 * F);
        x += -0.00024 * E * s(2 * Mp - M);
        x += -0.00017 * s(Om);
        x += -0.00007 * s(Mp + 2 * M);
        x +=  0.00004 * s(2 * Mp - 2 * F);
        x +=  0.00004 * s(3 * M);
        x +=  0.00003 * s(Mp + M - 2 * F);
        x +=  0.00003 * s(2 * Mp + 2 * F);
        x += -0.00003 * s(Mp + M + 2 * F);
        x +=  0.00003 * s(Mp - M + 2 * F);
        x += -0.00002 * s(Mp - M - 2 * F);
        x += -0.00002 * s(3 * Mp + M);
        x +=  0.00002 * s(4 * Mp);
      } else {
        x += -0.62801 * s(Mp);
        x +=  0.17172 * E * s(M);
        x += -0.01183 * E * s(Mp + M);
        x +=  0.00862 * s(2 * Mp);
        x +=  0.00804 * s(2 * F);
        x +=  0.00454 * E * s(Mp - M);
        x +=  0.00204 * E * E * s(2 * M);
        x += -0.00180 * s(Mp - 2 * F);
        x += -0.00070 * s(Mp + 2 * F);
        x += -0.00040 * s(3 * Mp);
        x += -0.00034 * E * s(2 * Mp - M);
        x +=  0.00032 * E * s(M + 2 * F);
        x +=  0.00032 * E * s(M - 2 * F);
        x += -0.00028 * E * E * s(Mp + 2 * M);
        x +=  0.00027 * E * s(2 * Mp + M);
        x += -0.00017 * s(Om);
        x += -0.00005 * s(Mp - M - 2 * F);
        x +=  0.00004 * s(2 * Mp + 2 * F);
        x += -0.00004 * s(Mp + M + 2 * F);
        x +=  0.00004 * s(Mp - 2 * M);
        x +=  0.00003 * s(Mp + M - 2 * F);
        x +=  0.00003 * s(3 * M);
        x +=  0.00002 * s(2 * Mp - 2 * F);
        x +=  0.00002 * s(Mp - M + 2 * F);
        x += -0.00002 * s(3 * Mp + M);
        var W = 0.00306 - 0.00038 * E * c(M) + 0.00026 * c(Mp) - 0.00002 * c(Mp - M) +
                0.00002 * c(Mp + M) + 0.00002 * c(2 * F);
        x += (type === 1) ? W : -W;
      }
      // 惑星による小さな補正
      var A = [
        299.77 + 0.107408 * k - 0.009173 * T2, 251.88 + 0.016321 * k, 251.83 + 26.651886 * k,
        349.42 + 36.412478 * k, 84.66 + 18.206239 * k, 141.74 + 53.303771 * k, 207.14 + 2.453732 * k,
        154.84 + 7.306860 * k, 34.52 + 27.261239 * k, 207.19 + 0.121824 * k, 291.34 + 1.844379 * k,
        161.72 + 24.198154 * k, 239.56 + 25.513099 * k, 331.55 + 3.592518 * k
      ];
      var Ac = [0.000325, 0.000165, 0.000164, 0.000126, 0.000110, 0.000062, 0.000060,
                0.000056, 0.000047, 0.000042, 0.000040, 0.000037, 0.000035, 0.000023];
      for (var i = 0; i < 14; i++) x += Ac[i] * s(A[i] * rad);
      return jde + x;
    }

var _DT_TABLE = [[1990,56.86],[1995,60.79],[2000,63.83],[2005,64.69],[2010,66.07],[2015,67.64],[2020,69.36],[2025,69.20]];

function _deltaTSeconds(year) {
      if (year >= 1990 && year < 2025) {
        for (var i = 0; i < _DT_TABLE.length - 1; i++) {
          var a0 = _DT_TABLE[i], a1 = _DT_TABLE[i + 1];
          if (year >= a0[0] && year <= a1[0]) return a0[1] + (a1[1] - a0[1]) * (year - a0[0]) / (a1[0] - a0[0]);
        }
      }
      if (year >= 2025 && year < 2050) return 69.20 + 0.1 * (year - 2025);
      var t;
      if (year >= 2005 && year < 2050) { t = year - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
      if (year >= 1986 && year < 2005) {
        t = year - 2000;
        return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t +
               0.000651814 * Math.pow(t, 4) + 0.00002373599 * Math.pow(t, 5);
      }
      if (year >= 1961 && year < 1986) { t = year - 1975; return 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718; }
      if (year >= 2050 && year < 2150) { t = (year - 1820) / 100; return -20 + 32 * t * t - 0.5628 * (2150 - year); }
      t = (year - 1820) / 100; return -20 + 32 * t * t;
    }

var MOON_PHASE_NAMES = ['新月', '上弦', '満月', '下弦'];

var MOON_PHASE_ICONS = ['🌑', '🌓', '🌕', '🌗'];

var _moonPhaseCache = {};

function getMoonPhaseEvents(year) {
      if (_moonPhaseCache[year]) return _moonPhaseCache[year];
      var out = [];
      var k0 = Math.floor((year - 2000) * 12.3685) - 2;
      for (var kk = k0; kk <= k0 + 16; kk++) {
        for (var type = 0; type < 4; type++) {
          var jde = _moonPhaseJDE(kk + type * 0.25, type);
          var utMs = (jde - 2440587.5) * 86400000 - _deltaTSeconds(year) * 1000;
          // v0.47.53: 日付は本当の瞬間で決め、表示の時刻だけ四捨五入する（_jstDateTime）。
          // 先に四捨五入すると、23:59台の新月が翌日の印になってしまう。
          var dt = _jstDateTime(utMs);
          if (dt.year !== year) continue;
          out.push({
            type: type, name: MOON_PHASE_NAMES[type], icon: MOON_PHASE_ICONS[type],
            date: dt.date, time: dt.time, ms: utMs
          });
        }
      }
      out.sort(function(a, b) { return a.ms - b.ms; });
      _moonPhaseCache[year] = out;
      return out;
    }

function getMoonPhaseOnDate(ds) {
      if (!ds || ds.length < 10) return null;
      var y = Number(ds.slice(0, 4));
      // v0.64.4: その瞬間が、現地の日付で ds の日にあるか（日本の端末では今までと同じ）。時刻も現地の時計の時刻で返し、日本時間も添える
      var list = getMoonPhaseEvents(y).concat(getMoonPhaseEvents(y + 1));
      for (var i = 0; i < list.length; i++) {
        var ev = list[i];
        if (typeof ev.ms !== 'number') { if (ev.date === ds) return ev; continue; }
        var ld = new Date(ev.ms);
        if (getLocalDateStr(ld) === ds) {
          var p2 = function(n) { return String(n).padStart(2, '0'); };
          var lr = new Date(ev.ms + 30000);   // 分は四捨五入（国立天文台と同じ）
          return Object.assign({}, ev, { date: ds, time: p2(lr.getHours()) + ':' + p2(lr.getMinutes()), jstTime: ev.time, jstDate: ev.date });
        }
      }
      return null;
    }

function _jdnFromYMD(y, m, d) {
      var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
      return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) -
             Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    }

function _dayKanshiIndex(y, m, d) { return ((_jdnFromYMD(y, m, d) + 49) % 60 + 60) % 60; }

function _p2z(v) { return String(v).padStart(2, '0'); }

function _jstDateTime(utMs) {
      var jst = new Date(utMs + 9 * 3600000);
      var date = jst.getUTCFullYear() + '-' + _p2z(jst.getUTCMonth() + 1) + '-' + _p2z(jst.getUTCDate());
      var r = new Date(Math.round((utMs + 9 * 3600000) / 60000) * 60000);
      var sameDay = r.getUTCDate() === jst.getUTCDate();
      var time = sameDay ? (_p2z(r.getUTCHours()) + ':' + _p2z(r.getUTCMinutes())) : '23:59';
      return { date: date, time: time, year: jst.getUTCFullYear() };
    }

function _ymdAdd(ds, days) {
      var p = ds.split('-').map(Number);
      var t = new Date(Date.UTC(p[0], p[1] - 1, p[2]) + days * 86400000);
      return t.getUTCFullYear() + '-' + _p2z(t.getUTCMonth() + 1) + '-' + _p2z(t.getUTCDate());
    }

function _solarTermInYear(year, lon) {
      if (typeof calcNijushiSekkiJulianDate !== 'function') return null;
      for (var dy = -1; dy <= 1; dy++) {
        var jd = calcNijushiSekkiJulianDate(year + dy, lon);
        if (!jd) continue;
        var dt = _jstDateTime((jd - 2440587.5) * 86400000);
        if (dt.year !== year) continue;
        return { date: dt.date, time: dt.time };
      }
      return null;
    }

var _zassetsuCache = {};

function getZassetsuForYear(year) {
      if (_zassetsuCache[year]) return _zassetsuCache[year];
      var map = {};
      var add = function(ds, name) { if (!ds) return; (map[ds] = map[ds] || []).push(name); };
      try {
        var risshun = _solarTermInYear(year, 315);
        var shunbun = _solarTermInYear(year, 0);
        var shubun  = _solarTermInYear(year, 180);
        if (risshun) {
          add(_ymdAdd(risshun.date, -1), '節分');
          add(_ymdAdd(risshun.date, 87), '八十八夜');
          add(_ymdAdd(risshun.date, 209), '二百十日');
          add(_ymdAdd(risshun.date, 219), '二百二十日');
        }
        [[shunbun, '春'], [shubun, '秋']].forEach(function(x) {
          var s = x[0]; if (!s) return;
          add(_ymdAdd(s.date, -3), x[1] + 'の彼岸入り');
          add(s.date, x[1] + 'の彼岸の中日');
          add(_ymdAdd(s.date, 3), x[1] + 'の彼岸明け');
          // 社日：最も近い戊（stem 4）の日。同じだけ離れていたら前の戊。
          var p = s.date.split('-').map(Number);
          var stem = _dayKanshiIndex(p[0], p[1], p[2]) % 10;
          var back = (stem - 4 + 10) % 10, fwd = (4 - stem + 10) % 10;
          add(_ymdAdd(s.date, back <= fwd ? -back : fwd), x[1] + '社日');
        });
        var nyubai = _solarTermInYear(year, 80);   if (nyubai) add(nyubai.date, '入梅');
        var hange  = _solarTermInYear(year, 100);  if (hange)  add(hange.date, '半夏生');
        // 土用：入りから、次の立春・立夏・立秋・立冬の前日まで。その間の丑の日も出す。
        [[297, 315, '冬'], [27, 45, '春'], [117, 135, '夏'], [207, 225, '秋']].forEach(function(x) {
          var st = _solarTermInYear(year, x[0]);
          if (!st) return;
          add(st.date, x[2] + 'の土用入り');
          var endTerm = _solarTermInYear(year, x[1]);
          if (!endTerm || endTerm.date <= st.date) endTerm = _solarTermInYear(year + 1, x[1]);
          if (!endTerm) return;
          var cur = st.date, guard = 0;
          while (cur < endTerm.date && guard++ < 25) {
            var q = cur.split('-').map(Number);
            if (_dayKanshiIndex(q[0], q[1], q[2]) % 12 === 1) add(cur, x[2] + 'の土用の丑の日');
            cur = _ymdAdd(cur, 1);
          }
        });
      } catch (e) { console.warn('[雑節] 計算できませんでした:', e && e.message); }
      _zassetsuCache[year] = map;
      return map;
    }

function getZassetsuOnDate(ds) {
      if (!ds || ds.length < 10) return [];
      var y = Number(ds.slice(0, 4));
      return (getZassetsuForYear(y)[ds] || []).slice();
    }

function _currentMoonTiltDeg(date) {
      try {
        var geo = (window._userGeoLocation && typeof window._userGeoLocation.lat === 'number')
          ? window._userGeoLocation : null;
        var when;
        if (date) {
          when = _moonViewTime(date, geo);
        } else {
          var now = new Date();
          var a = _moonSunAltDeg(now, geo);
          when = (a.moon >= 5) ? now : _moonViewTime(now, geo);
        }
        var t = _calcMoonTiltDeg(when, geo);
        return isFinite(t) ? t : null;
      } catch (e) { return null; }
    }

function _koyomiSiderealDeg(jdUT, lng) {
  var T = (jdUT - 2451545.0) / 36525, om = (125.04 - 1934.136 * T) * Math.PI / 180;
  return ((280.46061837 + 360.98564736629 * (jdUT - 2451545.0) + lng - 0.00438 * Math.sin(om)) % 360 + 360) % 360;
}

function koyomiSunH0(jdUT) {
  var T = (jdUT - 2451545.0) / 36525, M = (357.52911 + 35999.05029 * T) * Math.PI / 180;
  var au = 1.000140 - 0.016708 * Math.cos(M) - 0.000141 * Math.cos(2 * M);
  return -(0.26656 / au + 35 / 60 + 8 / 3600);
}

function koyomiRoundMinuteMs(ms) { return (typeof ms === 'number' && isFinite(ms)) ? Math.round(ms / 60000) * 60000 : ms; }

function _koyomiSunHorizonMs(lat, lng, approxMs, rising, h0) {
  var rad = Math.PI / 180, t = approxMs / 86400000 + 2440587.5;
  for (var i = 0; i < 10; i++) {
    var lam = _koyomiSunApparentLon(t) * rad, T = (t - 2451545.0) / 36525;
    var eps = (23.439291 - 0.0130042 * T + 0.00256 * Math.cos((125.04 - 1934.136 * T) * rad)) * rad;
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / rad, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    var hh = (typeof h0 === 'number') ? h0 : koyomiSunH0(t);
    var cosH = (Math.sin(hh * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    if (!(cosH >= -1 && cosH <= 1)) return null;
    var H = Math.acos(cosH) / rad, target = rising ? ra - H : ra + H;
    var diff = ((target - _koyomiSiderealDeg(t, lng)) % 360 + 540) % 360 - 180;
    t += diff / 360.98564736629;
    if (Math.abs(diff) < 1e-5) break;
  }
  var ms = (t - 2440587.5) * 86400000;
  return isFinite(ms) ? ms : null;
}

function koyomiSunEvents(lat, lng, date, extraH0) {
  // v0.64.4: 【権威】2026-10-28、「ワールドワイドで使えるなら売りになる」との指示。端末のある場所の暦の日（現地の0時〜24時）で探し、
  // 現地の時計の時刻（時・小数）で返す。日本の端末では、日本時間なので今までと同じ。夏時間の切り替わりの日も、時計の時刻で返す。
  // あわせて、瞬間（ミリ秒）も返す（riseMs など。端末の時計に左右されない比べ方に使う）
  try {
    var mid = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();   // 現地の0時
    var jd0 = mid / 86400000 + 2440587.5;
    // その高さを太陽が通る瞬間（ミリ秒）。startFrac は現地の何時から探し始めるか（1日を1とした割合）。h0 が null なら日の出・日の入りの高さ
    var eventMs = function(h0, rising, startFrac) { return _koyomiSunHorizonMs(lat, lng, (jd0 + startFrac - 2440587.5) * 86400000, rising, h0); };
    // 現地の時計の時刻（その日のうちでなければ null）
    var clock = function(ms) {
      if (ms === null) return null;
      var dd = new Date(ms);
      if (dd.getFullYear() !== date.getFullYear() || dd.getMonth() !== date.getMonth() || dd.getDate() !== date.getDate()) return null;
      return dd.getHours() + dd.getMinutes() / 60 + dd.getSeconds() / 3600;
    };
    // 端末の時計と場所の組み合わせによっては、探し始める時刻で前後の日のものを拾うので、4つの時刻から探し、その日のうちのものを選ぶ
    var inDay = function(ms) { if (ms === null) return false; var dd = new Date(ms); return dd.getFullYear() === date.getFullYear() && dd.getMonth() === date.getMonth() && dd.getDate() === date.getDate(); };
    var pick = function(h0, rising, first) {
      var fr = [first, 0, 0.25, 0.5, 0.75], got = null;
      for (var i2 = 0; i2 < fr.length && got === null; i2++) { var m2 = eventMs(h0, rising, fr[i2]); if (inDay(m2)) got = m2; }
      return got;
    };
    var R = koyomiRoundMinuteMs;   // 分まで（国立天文台と同じ四捨五入）
    var riseMs = R(pick(null, true, 0.25)), setMs = R(pick(null, false, 0.75)), dawnMs = R(pick(-6, true, 0.25)), duskMs = R(pick(-6, false, 0.75));
    var res = { rise: clock(riseMs), set: clock(setMs), dawn: clock(dawnMs), dusk: clock(duskMs), riseMs: riseMs, setMs: setMs, dawnMs: dawnMs, duskMs: duskMs };
    if (typeof extraH0 === 'number') {
      // 明け六つ・暮れ六つなど。探し始める時刻によって前後の日のものを拾うことがあるので、1日に4つの時刻から探して全部返す
      res.extraAll = [];
      [0, 0.25, 0.5, 0.75].forEach(function(f) {
        var r1 = eventMs(extraH0, true, f), s1 = eventMs(extraH0, false, f);
        if (r1 !== null) res.extraAll.push({ ms: r1, ake: true });
        if (s1 !== null) res.extraAll.push({ ms: s1, ake: false });
      });
    }
    return res;
  } catch (e) { return null; }
}

function _koyomiRisshunDay(year) {
  for (var d = 1; d <= 10; d++) { var v = koyomiTodayData(new Date(year, 1, d, 12)); if (v && v.sekki === '立春' && v.sekkiDay === 1) return new Date(year, 1, d, 12); }
  return null;
}

var _KOYOMI_MOON_L_TERMS=[[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],[2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],[2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],[2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],[2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],[2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],[4,-1,0,0,520],[1,0,-2,0,-487],[2,1,0,-2,-399],[0,0,2,-2,-381],[1,1,1,0,351],[3,0,-2,0,-340],[4,0,-3,0,330],[2,-1,2,0,327],[0,2,1,0,-323],[1,1,-1,0,299],[2,0,3,0,294]];

function _koyomiMoonLonTT(jde){
  var r=Math.PI/180, T=(jde-2451545)/36525;
  var Lp=218.3164477+481267.88123421*T-0.0015786*T*T+T*T*T/538841-T*T*T*T/65194000;
  var D=297.8501921+445267.1114034*T-0.0018819*T*T+T*T*T/545868-T*T*T*T/113065000;
  var M=357.5291092+35999.0502909*T-0.0001536*T*T+T*T*T/24490000;
  var Mp=134.9633964+477198.8675055*T+0.0087414*T*T+T*T*T/69699-T*T*T*T/14712000;
  var F=93.2720950+483202.0175233*T-0.0036539*T*T-T*T*T/3526000+T*T*T*T/863310000;
  var A1=119.75+131.849*T, A2=53.09+479264.290*T, E=1-0.002516*T-0.0000074*T*T;
  var s=0; _KOYOMI_MOON_L_TERMS.forEach(function(t){ var arg=(t[0]*D+t[1]*M+t[2]*Mp+t[3]*F)*r; var c=t[4]; if(Math.abs(t[1])===1)c*=E; else if(Math.abs(t[1])===2)c*=E*E; s+=c*Math.sin(arg); });
  s+=3958*Math.sin(A1*r)+1962*Math.sin((Lp-F)*r)+318*Math.sin(A2*r);
  // 章動（黄経）
  var om=(125.04452-1934.136261*T)*r, Ls=(280.4665+36000.7698*T)*r, Lm=(218.3165+481267.8813*T)*r;
  var dpsi=(-17.20*Math.sin(om)-1.32*Math.sin(2*Ls)-0.23*Math.sin(2*Lm)+0.21*Math.sin(2*om))/3600;
  return (((Lp+s/1e6+dpsi)%360)+360)%360;
}

function koyomiMoonSunElongation(ms) {
  var jd = ms / 86400000 + 2440587.5, jde = jd + _koyomiDeltaTDays(2000 + (jd - 2451545) / 365.25);
  return ((_koyomiMoonLonTT(jde) - _koyomiSunApparentLon(jd)) % 360 + 360) % 360;
}

var KOYOMI_KOKU_NAMES = [['子', 'ね'], ['丑', 'うし'], ['寅', 'とら'], ['卯', 'う'], ['辰', 'たつ'], ['巳', 'み'], ['午', 'うま'], ['未', 'ひつじ'], ['申', 'さる'], ['酉', 'とり'], ['戌', 'いぬ'], ['亥', 'い']];

var KOYOMI_MUTSU_H0 = -(7 + 21 / 60 + 40 / 3600);

function koyomiKoku(date, geoOverride) {
  // v0.64.3: 【権威】2026-10-28、「定時法に戻るのは、どんなとき？」との問いで確かめると、日本は1年0日だったが、
  // ロンドンで311日戻っていた（明け六つを日本の日付の中だけで探していたため）。前後の日の「六つ」を全部並べ、
  // 今の時刻の直前と直後の六つで、昼か夜かを決める。本当に定時法に戻るのは、白夜・極夜で六つが来ない所だけ
  var d = date || new Date(), idx = null, how = 'futeiji';
  try {
    var g = (geoOverride && typeof geoOverride.lat === 'number') ? geoOverride :   // v0.66.0: 都市を指定できる
      ((typeof _userGeoLocation !== 'undefined' && _userGeoLocation && typeof _userGeoLocation.lat === 'number') ? _userGeoLocation : _TOKYO_GEO);
    var t = d.getTime(), marks = [];
    for (var off = -2; off <= 2; off++) {
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + off, 12);
      var e = koyomiSunEvents(g.lat, g.lng, x, KOYOMI_MUTSU_H0);
      if (!e || !e.extraAll) continue;
      e.extraAll.forEach(function(m) { marks.push({ ms: m.ms, ake: m.ake }); });   // v0.64.4: 瞬間で並べる（端末の時計に左右されない）
    }
    marks.sort(function(p, q) { return p.ms - q.ms; });
    marks = marks.filter(function(m, i) { return i === 0 || Math.abs(m.ms - marks[i - 1].ms) > 60000 || m.ake !== marks[i - 1].ake; });   // 同じ六つの重なりを除く
    var prev = null, next = null;
    marks.forEach(function(m) { if (m.ms <= t) prev = m; else if (!next) next = m; });
    if (!prev || !next || prev.ake === next.ake || next.ms - prev.ms > 20 * 3600000) throw 0;   // 六つが来ない（白夜・極夜）
    var start = prev.ake ? 3 : 9;   // 明け六つのあとは卯から、暮れ六つのあとは酉から
    var span = (next.ms - prev.ms) / 6, jj = Math.min(5, Math.floor((t - prev.ms) / span));
    idx = (start + jj) % 12;
    var fromMs = prev.ms + jj * span, toMs = fromMs + span;   // v0.71.6: 今の刻の始まりと終わり（今の時計の時刻を添えるため）
  } catch (e) {
    how = 'teiji';
    idx = Math.floor(((d.getHours() + d.getMinutes() / 60 + 1) % 24) / 2);   // 定時法：子の刻＝23〜1時
    var h0 = idx * 2 - 1, base = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0).getTime();
    fromMs = base + h0 * 3600000; if (fromMs > d.getTime()) fromMs -= 86400000; toMs = fromMs + 7200000;
  }
  var n = KOYOMI_KOKU_NAMES[idx];
  return { name: n[0], reading: n[1], how: how, from: (typeof fromMs === 'number') ? fromMs : null, to: (typeof toMs === 'number') ? toMs : null };
}

function koyomiKokuRangeText(k) {
  try {
    if (!k || typeof k.from !== 'number' || typeof k.to !== 'number') return '';
    var a = new Date(k.from), b = new Date(k.to);
    var ap = function(dt) { return dt.getHours() < 12 ? '午前' : '午後'; }, hm = function(dt) { var h = dt.getHours() % 12; return h + '時' + (dt.getMinutes() ? dt.getMinutes() + '分' : ''); };
    return ap(a) + hm(a) + '〜' + (ap(a) === ap(b) ? '' : ap(b)) + hm(b) + 'ごろ';
  } catch (e) { return ''; }
}

function koyomiKokuRangeSpoken(k) {
  var t = koyomiKokuRangeText(k);
  return t ? t.replace('〜', 'から').replace(/ごろ$/, 'ごろまで') : '';
}

function koyomiNowPhrase(d, offMin) {
  try {
    var dt = d ? new Date(d) : new Date(), utc = dt.getTime();
    var off = (typeof offMin === 'number') ? offMin : dt.getTimezoneOffset();
    var fmt = function(x) { var h = x.getUTCHours(), m = x.getUTCMinutes(); return (h < 12 ? '午前' : '午後') + (h % 12) + '時' + (m ? m + '分' : 'ちょうど'); };
    var jst = new Date(utc + 540 * 60000);
    if (off === -540) return '日本時間' + fmt(jst);
    var loc = new Date(utc - off * 60000);
    var sameDay = loc.getUTCFullYear() === jst.getUTCFullYear() && loc.getUTCMonth() === jst.getUTCMonth() && loc.getUTCDate() === jst.getUTCDate();
    return '現地時間' + fmt(loc) + '、日本時間' + (sameDay ? '' : (jst.getUTCMonth() + 1) + '月' + jst.getUTCDate() + '日') + fmt(jst);
  } catch (e) { return ''; }
}

function _koyomiNowPhraseHtml(phrase, esc, nw) {
  var parts = String(phrase || '').split('、');
  return parts.map(function(x, i) { return nw('<b data-sentence-now-part>' + esc(x) + '</b>' + (i < parts.length - 1 ? '、' : '。')); }).join('');
}

function _drawMoonCanvas(canvasId, age, tiltDeg) {
      var _cv = document.getElementById(canvasId);
    if (_cv) {
      _cv.width=160; _cv.height=160;
      var _ctx=_cv.getContext('2d'),_cx=80,_cy=80,_R=66;
      _ctx.clearRect(0,0,160,160);
      // 背景：深夜の空
      var _bgG=_ctx.createRadialGradient(80,80,0,80,80,80);
      _bgG.addColorStop(0,'#0d0d1f'); _bgG.addColorStop(1,'#06060f');
      _ctx.fillStyle=_bgG; _ctx.fillRect(0,0,160,160);
      // 星
      [[20,18,0.9],[140,25,0.7],[45,60,0.6],[130,55,1.0],[15,90,0.8],[150,80,0.6],[35,140,0.7],[145,130,0.9],[75,15,0.8],[110,145,0.7]].forEach(function(s){
        _ctx.beginPath(); _ctx.arc(s[0],s[1],s[2],0,Math.PI*2);
        _ctx.fillStyle='rgba(255,248,220,0.7)'; _ctx.fill();
      });
      // 月の暗面ベース
      _ctx.fillStyle='#04040e'; _ctx.beginPath(); _ctx.arc(_cx,_cy,_R,0,Math.PI*2); _ctx.fill();
      // Meeus式輝面比計算 + try-catchでCanvas保護（iOS Safari対応）
      try {
        var _calcMeeusIllum = function(age) {
          var D = (age / 29.530589) * 360;
          var Dr = D * Math.PI / 180;
          var M  = (age * 12.19075) * Math.PI / 180;
          var Mm = (age * 13.06440) * Math.PI / 180;
          var dD = -6.289*Math.sin(Mm)+2.100*Math.sin(M)-1.274*Math.sin(2*Dr-Mm)-0.658*Math.sin(2*Dr)-0.214*Math.sin(2*Mm)-0.110*Math.sin(Dr);
          var Dc = D + dD;
          var il = Math.max(0, Math.min(1, (1 - Math.cos(Dc * Math.PI / 180)) / 2));
          var isWax = (Dc % 360 + 360) % 360 < 180;
          return { il: il, isWax: isWax };
        };
        var _md = _calcMeeusIllum(age);
        var _il = _md.il, _isWax = _md.isWax;
        // v0.72.6: 【権威】2026-11-04、「月を実測したら、ダッシュボードの月の方が少し太い。中の真ん中の肉がつきすぎ」との報告。
        // ①光っている割合：上の式は、月の動きのむらの補正に使う近点角を「新月で0、月齢に比例」と置いていて、日によって最大13ポイント外れた。
        //   今この瞬間の月なら、正確な月と太陽の黄経の差（ミーウスの方法の主な項・Astronomy Engine と0.0035度で一致）から出す（外れは最大0.2ポイント）
        try {
          var _ageNow = calcMoonAgeNAOJ(new Date());
          if (typeof koyomiMoonSunElongation === 'function' && Math.abs(_ageNow - age) < 0.05) {
            var _psi = koyomiMoonSunElongation(Date.now());
            _il = (1 - Math.cos(_psi * Math.PI / 180)) / 2; _isWax = _psi < 180;
          }
        } catch (eIl) {}
        _ctx.save();
        // 月の中心を軸に、明るい側の向きぶんだけ回す。
        // ここから _ctx.restore() までが月の形。星・暈・縁光はこの外なので回らない。
        var _tilt = (typeof tiltDeg === 'number' && isFinite(tiltDeg)) ? tiltDeg : 0;
        // v0.47.48: 向きが渡されたときは、満ちる・欠けるに関係なく右を光らせた形で描き、そのあと回す。
        // 向きの中に「太陽が月のどちら側か（＝満ちる・欠ける）」がすでに入っている。
        // 欠けていく月をもとから左で描いて、さらに向きぶん回していたため、
        // 満月を過ぎた月が180度近く逆に描かれていた（実測：-41度を渡して150度に光った）。
        if (typeof tiltDeg === 'number' && isFinite(tiltDeg)) _isWax = true;
        if (_tilt) {
          _ctx.translate(_cx, _cy);
          _ctx.rotate(-_tilt * Math.PI / 180);   // 画面のy軸は下向きなので符号を反転
          _ctx.translate(-_cx, -_cy);
        }
        // ②光の塗り方：境目まで同じ明るさで塗ると、本物より太く見える（本物の三日月は、境目に近いほど光が斜めになって暗い）。
        //   月の面の明るさの式（ロンメル・ゼーリガー：明るさ ∝ 光の当たる角の余弦 ÷（それ＋見る角の余弦））で、点ごとに塗る
        var _shaded = false;
        try {
          if (_il > 0.01 && _il < 0.99 && typeof _ctx.getImageData === 'function') {
            var _ci = 2 * _il - 1, _si = Math.sqrt(Math.max(0, 1 - _ci * _ci));            // 位相角 i の余弦・正弦
            var _a = _tilt ? (-_tilt * Math.PI / 180) : (_isWax ? 0 : Math.PI);              // 画面上で光っている側の向き（下向きが正のy）
            var _sx = _si * Math.cos(_a), _sy = _si * Math.sin(_a), _sz = _ci;               // 太陽の向き（xは右・yは下・zは手前）
            var _img = _ctx.getImageData(_cx - _R, _cy - _R, _R * 2, _R * 2), _px = _img.data;
            for (var _yy = 0; _yy < _R * 2; _yy++) for (var _xx = 0; _xx < _R * 2; _xx++) {
              var _nx = (_xx + 0.5 - _R) / _R, _ny = (_yy + 0.5 - _R) / _R, _r2 = _nx * _nx + _ny * _ny;
              var _cov = Math.max(0, Math.min(1, (1 - Math.sqrt(_r2)) * _R + 0.5));   // 縁はなめらかに（はみ出した分だけ背景と混ぜる）
              if (_cov <= 0) continue;
              var _nz = Math.sqrt(Math.max(0, 1 - Math.min(1, _r2))), _mu0 = _nx * _sx + _ny * _sy + _nz * _sz;
              var _k = (_yy * _R * 2 + _xx) * 4, _o0 = _px[_k], _o1 = _px[_k + 1], _o2 = _px[_k + 2];
              if (_mu0 <= 0) { _px[_k] = Math.round(_o0 + (4 - _o0) * _cov); _px[_k + 1] = Math.round(_o1 + (4 - _o1) * _cov); _px[_k + 2] = Math.round(_o2 + (14 - _o2) * _cov); _px[_k + 3] = 255; continue; }
              var _b = Math.min(1, (_mu0 / (_mu0 + _nz)) * 2.05);                              // 0〜1（縁はほどよく明るく、境目に向かって暗く）
              var _g = 0.5 + 0.5 * (1 - Math.min(1, Math.sqrt((_nx + 0.25) * (_nx + 0.25) + (_ny + 0.25) * (_ny + 0.25)))); // 左上が少し明るい（今までの色の流れ）
              var _cr = 184 + (255 - 184) * _g, _cg = 134 + (240 - 134) * _g, _cb = 11 + (190 - 11) * _g * 0.8;
              var _f0 = 4 + (_cr - 4) * _b, _f1 = 4 + (_cg - 4) * _b, _f2 = 14 + (_cb - 14) * _b;
              _px[_k] = Math.round(_o0 + (_f0 - _o0) * _cov); _px[_k + 1] = Math.round(_o1 + (_f1 - _o1) * _cov); _px[_k + 2] = Math.round(_o2 + (_f2 - _o2) * _cov); _px[_k + 3] = 255;
            }
            _ctx.restore(); _ctx.save();   // 回転は使わない（向きは太陽の向きに入れた）
            _ctx.putImageData(_img, _cx - _R, _cy - _R);
            _shaded = true;
          }
        } catch (eSh) { _shaded = false; }
        if (_shaded) { _ctx.restore(); } else {   // v0.72.8: 掃除。新しい塗り方ができたら、古い塗り方はしない（前は、わざと失敗させて抜けていた）
        _ctx.beginPath(); _ctx.arc(_cx,_cy,_R,0,Math.PI*2); _ctx.clip();
        var _mg=_ctx.createRadialGradient(_cx-_R*.25,_cy-_R*.25,_R*.05,_cx,_cy,_R);
        _mg.addColorStop(0,'rgba(255,251,230,.95)'); _mg.addColorStop(.5,'rgba(244,216,120,.9)'); _mg.addColorStop(1,'rgba(184,134,11,.85)');
        _ctx.fillStyle='rgba(4,4,14,0.97)'; _ctx.fillRect(_cx-_R,_cy-_R,_R*2,_R*2);
        _ctx.fillStyle=_mg; _ctx.beginPath();
        if (_il >= 0.99) {
          // 満月：真円
          _ctx.arc(_cx,_cy,_R,0,Math.PI*2);
        } else if (_il > 0.01) {
          // 安全のための見直し（くわしい経緯は運営の手元の記録にある）
          var _ewRaw = _R * (2 * _il - 1); // -R〜+R
          var _ew = Math.abs(_ewRaw) * 1.0; // 係数1.0（補正なし・数学的に正確）
          if (_ew > _R) _ew = _R;
          var _convex = _ewRaw >= 0; // true=ふっくら側, false=三日月凹み側

          if (typeof _ctx.ellipse === 'function') {
            if (_isWax) {
              _ctx.arc(_cx,_cy,_R,-Math.PI/2,Math.PI/2,false); // 右半円
              if (_ew < 1) {
                _ctx.lineTo(_cx,_cy-_R); // ちょうど半月
              } else if (_convex) {
                // il>0.5: 左にはみ出す（反時計回り）
                _ctx.ellipse(_cx,_cy,_ew,_R,0,Math.PI/2,-Math.PI/2,false);
              } else {
                // il<0.5: 右側が凹む三日月（時計回り）
                _ctx.ellipse(_cx,_cy,_ew,_R,0,Math.PI/2,-Math.PI/2,true);
              }
            } else {
              _ctx.arc(_cx,_cy,_R,Math.PI/2,-Math.PI/2,false); // 左半円
              if (_ew < 1) {
                _ctx.lineTo(_cx,_cy+_R);
              } else if (_convex) {
                _ctx.ellipse(_cx,_cy,_ew,_R,0,-Math.PI/2,Math.PI/2,false);
              } else {
                _ctx.ellipse(_cx,_cy,_ew,_R,0,-Math.PI/2,Math.PI/2,true);
              }
            }
          } else {
            if (_isWax){ _ctx.arc(_cx,_cy,_R,-Math.PI/2,Math.PI/2,false); _ctx.lineTo(_cx,_cy-_R); }
            else { _ctx.arc(_cx,_cy,_R,Math.PI/2,-Math.PI/2,false); _ctx.lineTo(_cx,_cy+_R); }
          }
        }
        _ctx.fill(); _ctx.restore();
        }
      } catch(e) { /* Canvas描画エラー：テキスト表示には影響しない */ }
      // 月暈（ハロ）
      var _halo=_ctx.createRadialGradient(_cx,_cy,_R,_cx,_cy,_R+20);
      _halo.addColorStop(0,'rgba(200,170,80,0.12)'); _halo.addColorStop(1,'rgba(200,170,80,0)');
      _ctx.beginPath(); _ctx.arc(_cx,_cy,_R+20,0,Math.PI*2); _ctx.fillStyle=_halo; _ctx.fill();
      // 縁光
      _ctx.beginPath(); _ctx.arc(_cx,_cy,_R,0,Math.PI*2);
      _ctx.strokeStyle='rgba(255,210,60,0.22)'; _ctx.lineWidth=1.5; _ctx.stroke();
    }
    
    }

var NIJUSHISEKKI_READING = {
  '小寒':'しょうかん','大寒':'だいかん','立春':'りっしゅん','雨水':'うすい',
  '啓蟄':'けいちつ','春分':'しゅんぶん','清明':'せいめい','穀雨':'こくう',
  '立夏':'りっか','小満':'しょうまん','芒種':'ぼうしゅ','夏至':'げし',
  '小暑':'しょうしょ','大暑':'たいしょ','立秋':'りっしゅう','処暑':'しょしょ',
  '白露':'はくろ','秋分':'しゅうぶん','寒露':'かんろ','霜降':'そうこう',
  '立冬':'りっとう','小雪':'しょうせつ','大雪':'たいせつ','冬至':'とうじ'
};

function getNijushiSekkiReading(name) {
  return NIJUSHISEKKI_READING[name] || name;
}

var NIJUSHISEKKI_SOLAR_LONGITUDE = {
  '小寒':285,'大寒':300,'立春':315,'雨水':330,'啓蟄':345,'春分':0,
  '清明':15,'穀雨':30,'立夏':45,'小満':60,'芒種':75,'夏至':90,
  '小暑':105,'大暑':120,'立秋':135,'処暑':150,'白露':165,'秋分':180,
  '寒露':195,'霜降':210,'立冬':225,'小雪':240,'大雪':255,'冬至':270
};

var NIJUSHISEKKI_ORDER = [
  '小寒','大寒','立春','雨水','啓蟄','春分',
  '清明','穀雨','立夏','小満','芒種','夏至',
  '小暑','大暑','立秋','処暑','白露','秋分',
  '寒露','霜降','立冬','小雪','大雪','冬至'
];

var SHICHIJUNI_KOU_COLORS = {
  // ===== 春 =====
  // 立春
  '立春_1': { from:'#f8e1e8', to:'#fce4ec', text:'#7b2d42' }, // 東風解凍 - 淡い桜まだ蕾
  '立春_2': { from:'#e8f5e9', to:'#f1f8e9', text:'#2e6b3e' }, // 黄鶯睍睆 - 鶯萌黄
  '立春_3': { from:'#e3f2fd', to:'#e8f4f8', text:'#1a4a6b' }, // 魚上氷 - 解け始めた水色
  // 雨水
  '雨水_1': { from:'#e8eaf6', to:'#ede7f6', text:'#4527a0' }, // 土脉潤起 - 春雨紫
  '雨水_2': { from:'#f3e5f5', to:'#fce4ec', text:'#6a1b9a' }, // 霞始靆 - 霞薄紫
  '雨水_3': { from:'#e8f5e9', to:'#f9fbe7', text:'#33691e' }, // 草木萌動 - 新芽萌黄
  // 啓蟄
  '啓蟄_1': { from:'#fff8e1', to:'#fffde7', text:'#6d4c00' }, // 蟄虫啓戸 - 土の温もり
  '啓蟄_2': { from:'#fce4ec', to:'#f8bbd0', text:'#880e4f' }, // 桃始笑 - 桃色
  '啓蟄_3': { from:'#f3e5f5', to:'#e8eaf6', text:'#4a148c' }, // 菜虫化蝶 - 蝶羽紫
  // 春分
  '春分_1': { from:'#fff9c4', to:'#fff8e1', text:'#6d4c00' }, // 雀始巣 - 麦わら
  '春分_2': { from:'#fce4ec', to:'#c2185b', text:'#880e4f' }, // 桜始開 - 桜満開ピンク
  '春分_3': { from:'#e0f7fa', to:'#b2ebf2', text:'#006064' }, // 雷乃発声 - 春雷空
  // 清明
  '清明_1': { from:'#f9fbe7', to:'#f0f4c3', text:'#558b2f' }, // 玄鳥至 - 若草
  '清明_2': { from:'#e8f5e9', to:'#c8e6c9', text:'#1b5e20' }, // 鴻雁北 - 深萌黄
  '清明_3': { from:'#e1f5fe', to:'#b3e5fc', text:'#01579b' }, // 虹始見 - 虹水色
  // 穀雨
  '穀雨_1': { from:'#f1f8e9', to:'#dcedc8', text:'#33691e' }, // 葭始生 - 葦萌え緑
  '穀雨_2': { from:'#fce4ec', to:'#f8bbd0', text:'#ad1457' }, // 霜止出苗 - 苗ピンク
  '穀雨_3': { from:'#fff3e0', to:'#ffe0b2', text:'#bf360c' }, // 牡丹華 - 牡丹橙

  // ===== 夏 =====
  // 立夏
  '立夏_1': { from:'#e0f7fa', to:'#b2ebf2', text:'#006064' }, // 蛙始鳴 - 水面青
  '立夏_2': { from:'#e8f5e9', to:'#a5d6a7', text:'#1b5e20' }, // 蚯蚓出 - 深緑
  '立夏_3': { from:'#fff9c4', to:'#fff176', text:'#f57f17' }, // 竹笋生 - 竹の子黄
  // 小満
  '小満_1': { from:'#f9fbe7', to:'#c5e1a5', text:'#33691e' }, // 蚕起食桑 - 桑の葉
  '小満_2': { from:'#fff8e1', to:'#ffecb3', text:'#e65100' }, // 紅花栄 - 紅花橙黄
  '小満_3': { from:'#e8f5e9', to:'#a5d6a7', text:'#2e7d32' }, // 麦秋至 - 麦穂緑
  // 芒種
  '芒種_1': { from:'#e3f2fd', to:'#bbdefb', text:'#0d47a1' }, // 螳螂生 - 梅雨前空
  '芒種_2': { from:'#fce4ec', to:'#c2185b', text:'#880e4f' }, // 腐草為蛍 - 蛍ピンク
  '芒種_3': { from:'#e8eaf6', to:'#c5cae9', text:'#1a237e' }, // 梅子黄 - 梅雨紫紺
  // 夏至
  '夏至_1': { from:'#e1f5fe', to:'#81d4fa', text:'#01579b' }, // 乃東枯 - 盛夏の空
  '夏至_2': { from:'#fff9c4', to:'#fff176', text:'#f57f17' }, // 菖蒲華 - 菖蒲黄
  '夏至_3': { from:'#fff3e0', to:'#ffcc80', text:'#e65100' }, // 半夏生 - 半夏橙
  // 小暑
  '小暑_1': { from:'#fff8e1', to:'#ffe082', text:'#f57f17' }, // 温風至 - 熱風黄金
  '小暑_2': { from:'#e3f2fd', to:'#90caf9', text:'#0d47a1' }, // 蓮始開 - 蓮の水色
  '小暑_3': { from:'#fbe9e7', to:'#ffab91', text:'#bf360c' }, // 鷹乃学習 - 朱鷹
  // 大暑
  '大暑_1': { from:'#fff3e0', to:'#ffb74d', text:'#bf360c' }, // 桐始結花 - 盛夏橙
  '大暑_2': { from:'#e3f2fd', to:'#64b5f6', text:'#0d47a1' }, // 土潤溽暑 - 入道雲
  '大暑_3': { from:'#fff9c4', to:'#fff176', text:'#827717' }, // 大雨時行 - 雷雨前黄

  // ===== 秋 =====
  // 立秋
  '立秋_1': { from:'#fff8e1', to:'#ffe082', text:'#6d4c00' }, // 涼風至 - 夕暮れ金
  '立秋_2': { from:'#fce4ec', to:'#ef9a9a', text:'#c62828' }, // 寒蝉鳴 - 晩夏赤
  '立秋_3': { from:'#fff3e0', to:'#ffcc80', text:'#e65100' }, // 蒙霧升降 - 朝霧橙
  // 処暑
  '処暑_1': { from:'#ffebee', to:'#ef9a9a', text:'#b71c1c' }, // 綿柎開 - 綿の花赤
  '処暑_2': { from:'#fff8e1', to:'#ffe0b2', text:'#bf360c' }, // 天地始粛 - 秋橙
  '処暑_3': { from:'#fbe9e7', to:'#ffccbc', text:'#bf360c' }, // 禾乃登 - 稲穂
  // 白露
  '白露_1': { from:'#e8eaf6', to:'#c5cae9', text:'#283593' }, // 草露白 - 露の蒼
  '白露_2': { from:'#fce4ec', to:'#c2185b', text:'#880e4f' }, // 鶺鴒鳴 - 鶺鴒紅
  '白露_3': { from:'#fff8e1', to:'#ffecb3', text:'#f57f17' }, // 玄鳥去 - 燕去る秋黄
  // 秋分
  '秋分_1': { from:'#fff3e0', to:'#ffb74d', text:'#e65100' }, // 雷乃収声 - 秋橙深
  '秋分_2': { from:'#fbe9e7', to:'#ff8a65', text:'#bf360c' }, // 蟄虫坏戸 - 紅葉始まり
  '秋分_3': { from:'#fff8e1', to:'#ffe082', text:'#6d4c00' }, // 水始涸 - 黄金の秋
  // 寒露
  '寒露_1': { from:'#fce4ec', to:'#e91e63', text:'#880e4f' }, // 鴻雁来 - 渡り鳥紅
  '寒露_2': { from:'#ffebee', to:'#ef9a9a', text:'#c62828' }, // 菊花開 - 菊赤
  '寒露_3': { from:'#e8eaf6', to:'#9fa8da', text:'#283593' }, // 蟋蟀在戸 - 虫の音紺
  // 霜降
  '霜降_1': { from:'#fff3e0', to:'#ff8a65', text:'#bf360c' }, // 霜始降 - 霜橙
  '霜降_2': { from:'#fce4ec', to:'#f06292', text:'#880e4f' }, // 霎時施 - 時雨紅
  '霜降_3': { from:'#fff8e1', to:'#ffb300', text:'#6d4c00' }, // 楓蔦黄 - 紅葉山吹

  // ===== 冬 =====
  // 立冬
  '立冬_1': { from:'#e8eaf6', to:'#c5cae9', text:'#283593' }, // 山茶始開 - 山茶花紺
  '立冬_2': { from:'#e3f2fd', to:'#90caf9', text:'#0d47a1' }, // 地始凍 - 冬空藍
  '立冬_3': { from:'#f3e5f5', to:'#ce93d8', text:'#4a148c' }, // 金盞香 - 水仙紫
  // 小雪
  '小雪_1': { from:'#e8eaf6', to:'#b0bec5', text:'#263238' }, // 虹蔵不見 - 灰空
  '小雪_2': { from:'#e3f2fd', to:'#b3e5fc', text:'#01579b' }, // 朔風払葉 - 北風青
  '小雪_3': { from:'#f3e5f5', to:'#e1bee7', text:'#4a148c' }, // 橘始黄 - 橘薄紫
  // 大雪
  '大雪_1': { from:'#eceff1', to:'#cfd8dc', text:'#263238' }, // 閉塞成冬 - 鉛色空
  '大雪_2': { from:'#e3f2fd', to:'#bbdefb', text:'#0d47a1' }, // 熊蟄穴 - 冬眠の蒼
  '大雪_3': { from:'#fce4ec', to:'#c2185b', text:'#880e4f' }, // 鱖魚群 - 鮭紅
  // 冬至
  '冬至_1': { from:'#e8eaf6', to:'#9fa8da', text:'#1a237e' }, // 乃東生 - 冬至藍
  '冬至_2': { from:'#fff3e0', to:'#ffe0b2', text:'#e65100' }, // 麋角解 - 冬の温もり
  '冬至_3': { from:'#e3f2fd', to:'#b3e5fc', text:'#01579b' }, // 雪下出麦 - 雪空
  // 小寒
  '小寒_1': { from:'#eceff1', to:'#b0bec5', text:'#263238' }, // 芹乃栄 - 霜の朝
  '小寒_2': { from:'#e8eaf6', to:'#9fa8da', text:'#283593' }, // 水泉動 - 凍る泉
  '小寒_3': { from:'#fce4ec', to:'#c2185b', text:'#c62828' }, // 雉始雊 - 雉紅
  // 大寒
  '大寒_1': { from:'#eceff1', to:'#cfd8dc', text:'#263238' }, // 款冬華 - 厳冬灰
  '大寒_2': { from:'#e3f2fd', to:'#81d4fa', text:'#01579b' }, // 水沢腹堅 - 氷の蒼
  '大寒_3': { from:'#f3e5f5', to:'#ce93d8', text:'#4a148c' }  // 鶏始乳 - 夜明け紫
};

function getShichijuniKouColor(sekkiName, order) {
  var _key = sekkiName + '_' + order;
  return SHICHIJUNI_KOU_COLORS[_key] || { from:'#f5f5f5', to:'#eeeeee', text:'#333333' };
}

var SHICHIJUNI_KOU = [
  // ===== 春 =====
  {sekki:'立春',order:1,name:'東風解凍',  reading:'はるかぜこおりをとく',   icon:'💨',season:'spring',desc:'春の温かい風が氷を解かし始める頃'},
  {sekki:'立春',order:2,name:'黄鶯睍睆',  reading:'うぐいすなく',           icon:'🐦',season:'spring',desc:'鶯が山里で鳴き始める頃'},
  {sekki:'立春',order:3,name:'魚上氷',    reading:'うおこおりをいずる',     icon:'🐟',season:'spring',desc:'割れた氷の間から魚が跳ね上がる頃'},
  {sekki:'雨水',order:1,name:'土脉潤起',  reading:'つちのしょううるおいおこる',icon:'🌧️',season:'spring',desc:'雪が雨に変わり大地が潤い始める頃'},
  {sekki:'雨水',order:2,name:'霞始靆',    reading:'かすみはじめてたなびく', icon:'🌫️',season:'spring',desc:'春霞がたなびき始める頃'},
  {sekki:'雨水',order:3,name:'草木萌動',  reading:'そうもくめばえいずる',   icon:'🌱',season:'spring',desc:'草や木が芽吹き始める頃'},
  {sekki:'啓蟄',order:1,name:'蟄虫啓戸',  reading:'すごもりのむしとをひらく',icon:'🐛',season:'spring',desc:'冬ごもりの虫が穴から出始める頃'},
  {sekki:'啓蟄',order:2,name:'桃始笑',    reading:'もものはなはじめてさく', icon:'🌸',season:'spring',desc:'桃の花が咲き始める頃'},
  {sekki:'啓蟄',order:3,name:'菜虫化蝶',  reading:'なむしちょうとなる',     icon:'🦋',season:'spring',desc:'青虫が羽化して蝶になる頃'},
  {sekki:'春分',order:1,name:'雀始巣',    reading:'すずめはじめてすくう',   icon:'🐦',season:'spring',desc:'雀が巣を作り始める頃'},
  {sekki:'春分',order:2,name:'桜始開',    reading:'さくらはじめてひらく',   icon:'🌸',season:'spring',desc:'桜の花が咲き始める頃'},
  {sekki:'春分',order:3,name:'雷乃発声',  reading:'かみなりすなわちこえをはっす',icon:'⛈️',season:'spring',desc:'遠くで雷が鳴り始める頃'},
  {sekki:'清明',order:1,name:'玄鳥至',    reading:'つばめきたる',           icon:'🐦',season:'spring',desc:'燕が南から渡ってくる頃'},
  // v0.100.62: 【権威】2027-01-01 本人「左側に書いたやつが良き」→ 鴻雁北は「こうがんかえる」（読みは、この表の1か所が画面・🔊・画像・音声ファイルの全部の正）
  {sekki:'清明',order:2,name:'鴻雁北',    reading:'こうがんかえる',         icon:'🪶',season:'spring',desc:'雁がV字飛行で北の故郷へ帰る頃'},
  {sekki:'清明',order:3,name:'虹始見',    reading:'にじはじめてあらわる',   icon:'🌈',season:'spring',desc:'春の雨上がりに虹が見え始める頃'},
  {sekki:'穀雨',order:1,name:'葭始生',    reading:'あしはじめてしょうず',   icon:'🌿',season:'spring',desc:'葦が芽を出し始める頃'},
  {sekki:'穀雨',order:2,name:'霜止出苗',  reading:'しもやんでなえいずる',   icon:'🌾',season:'spring',desc:'霜が降りなくなり苗が育つ頃'},
  {sekki:'穀雨',order:3,name:'牡丹華',    reading:'ぼたんはなさく',         icon:'🌺',season:'spring',desc:'牡丹の花が咲く頃'},
  // ===== 夏 =====
  {sekki:'立夏',order:1,name:'蛙始鳴',    reading:'かわずはじめてなく',     icon:'🐸',season:'summer',desc:'蛙が鳴き始める頃'},
  {sekki:'立夏',order:2,name:'蚯蚓出',    reading:'みみずいずる',           icon:'🪱',season:'summer',desc:'ミミズが地面に出てくる頃'},
  {sekki:'立夏',order:3,name:'竹笋生',    reading:'たけのこしょうず',       icon:'🎋',season:'summer',desc:'筍が生えてくる頃'},
  {sekki:'小満',order:1,name:'蚕起食桑',  reading:'かいこおきてくわをはむ', icon:'🐛',season:'summer',desc:'蚕が桑を食べ始める頃'},
  {sekki:'小満',order:2,name:'紅花栄',    reading:'べにばなさかう',         icon:'🌼',season:'summer',desc:'紅花が咲き誇る頃'},
  {sekki:'小満',order:3,name:'麦秋至',    reading:'むぎのときいたる',       icon:'🌾',season:'summer',desc:'麦が熟して黄金色になる頃'},
  {sekki:'芒種',order:1,name:'螳螂生',    reading:'かまきりしょうず',       icon:'🦗',season:'summer',desc:'カマキリが孵化する頃'},
  {sekki:'芒種',order:2,name:'腐草為蛍',  reading:'くされたるくさほたるとなる',icon:'✨',season:'summer',desc:'蛍が飛び始める頃'},
  {sekki:'芒種',order:3,name:'梅子黄',    reading:'うめのみきばむ',         icon:'💛',season:'summer',desc:'梅の実が黄色く熟す頃'},
  {sekki:'夏至',order:1,name:'乃東枯',    reading:'なつかれくさかるる',     icon:'🌿',season:'summer',desc:'夏枯草が枯れる頃'},
  {sekki:'夏至',order:2,name:'菖蒲華',    reading:'あやめはなさく',         icon:'🌸',season:'summer',desc:'菖蒲の花が咲く頃'},
  {sekki:'夏至',order:3,name:'半夏生',    reading:'はんげしょうず',         icon:'🌿',season:'summer',desc:'半夏が生える頃'},
  {sekki:'小暑',order:1,name:'温風至',    reading:'あつかぜいたる',         icon:'🌬️',season:'summer',desc:'温かい風が吹いてくる頃'},
  {sekki:'小暑',order:2,name:'蓮始開',    reading:'はすはじめてひらく',     icon:'🪷',season:'summer',desc:'蓮の花が咲き始める頃'},
  {sekki:'小暑',order:3,name:'鷹乃学習',  reading:'たかすなわちわざをならう',icon:'🦅',season:'summer',desc:'鷹の雛が飛ぶ練習をする頃'},
  {sekki:'大暑',order:1,name:'桐始結花',  reading:'きりはじめてはなをむすぶ',icon:'🌺',season:'summer',desc:'桐が花を結ぶ頃'},
  {sekki:'大暑',order:2,name:'土潤溽暑',  reading:'つちうるおうてむしあつし',icon:'🌡️',season:'summer',desc:'土が湿って蒸し暑くなる頃'},
  {sekki:'大暑',order:3,name:'大雨時行',  reading:'たいうときどきふる',     icon:'⛈️',season:'summer',desc:'夕立が激しく降る頃'},
  // ===== 秋 =====
  {sekki:'立秋',order:1,name:'涼風至',    reading:'すずかぜいたる',         icon:'🍃',season:'autumn',desc:'涼しい風が吹いてくる頃'},
  {sekki:'立秋',order:2,name:'寒蝉鳴',    reading:'ひぐらしなく',           icon:'🦗',season:'autumn',desc:'ヒグラシが鳴き始める頃'},
  {sekki:'立秋',order:3,name:'蒙霧升降',  reading:'ふかきりまとう',         icon:'🌫️',season:'autumn',desc:'深い霧が立ち込める頃'},
  {sekki:'処暑',order:1,name:'綿柎開',    reading:'わたのはなしべひらく',   icon:'🌿',season:'autumn',desc:'綿の実が開き始める頃'},
  {sekki:'処暑',order:2,name:'天地始粛',  reading:'てんちはじめてさむし',   icon:'🍂',season:'autumn',desc:'空気が澄んで秋らしくなる頃'},
  {sekki:'処暑',order:3,name:'禾乃登',    reading:'こくものすなわちみのる', icon:'🌾',season:'autumn',desc:'稲穂が実り始める頃'},
  {sekki:'白露',order:1,name:'草露白',    reading:'くさのつゆしろし',       icon:'💧',season:'autumn',desc:'草に白い露が降りる頃'},
  {sekki:'白露',order:2,name:'鶺鴒鳴',    reading:'せきれいなく',           icon:'🐦',season:'autumn',desc:'鶺鴒が鳴き始める頃'},
  {sekki:'白露',order:3,name:'玄鳥去',    reading:'つばめさる',             icon:'🐦',season:'autumn',desc:'燕が南へ帰っていく頃'},
  {sekki:'秋分',order:1,name:'雷乃収声',  reading:'かみなりすなわちこえをおさむ',icon:'🌤️',season:'autumn',desc:'雷が鳴らなくなる頃'},
  {sekki:'秋分',order:2,name:'蟄虫坏戸',  reading:'むしかくれてとをふさぐ', icon:'🐛',season:'autumn',desc:'虫が土の中に隠れる頃'},
  {sekki:'秋分',order:3,name:'水始涸',    reading:'みずはじめてかるる',     icon:'🏞️',season:'autumn',desc:'田の水が干上がる頃'},
  {sekki:'寒露',order:1,name:'鴻雁来',    reading:'こうがんきたる',         icon:'🪶',season:'autumn',desc:'雁が北から渡ってくる頃'},
  {sekki:'寒露',order:2,name:'菊花開',    reading:'きくのはなひらく',       icon:'🌼',season:'autumn',desc:'菊の花が咲く頃'},
  {sekki:'寒露',order:3,name:'蟋蟀在戸',  reading:'きりぎりすとにあり',     icon:'🦗',season:'autumn',desc:'コオロギが戸口で鳴く頃'},
  {sekki:'霜降',order:1,name:'霜始降',    reading:'しもはじめてふる',       icon:'❄️',season:'autumn',desc:'霜が降り始める頃'},
  {sekki:'霜降',order:2,name:'霎時施',    reading:'こさめときどきふる',     icon:'🌧️',season:'autumn',desc:'小雨がときどき降る頃'},
  {sekki:'霜降',order:3,name:'楓蔦黄',    reading:'もみじつたきばむ',       icon:'🍁',season:'autumn',desc:'紅葉や蔦が黄色く色づく頃'},
  // ===== 冬 =====
  {sekki:'立冬',order:1,name:'山茶始開',  reading:'つばきはじめてひらく',   icon:'🌺',season:'winter',desc:'山茶花が咲き始める頃'},
  {sekki:'立冬',order:2,name:'地始凍',    reading:'ちはじめてこおる',       icon:'❄️',season:'winter',desc:'大地が凍り始める頃'},
  {sekki:'立冬',order:3,name:'金盞香',    reading:'きんせんかさく',         icon:'🌼',season:'winter',desc:'水仙の花が咲く頃'},
  {sekki:'小雪',order:1,name:'虹蔵不見',  reading:'にじかくれてみえず',     icon:'🌫️',season:'winter',desc:'虹が見られなくなる頃'},
  {sekki:'小雪',order:2,name:'朔風払葉',  reading:'きたかぜこのはをはらう', icon:'🍂',season:'winter',desc:'北風が葉を散らす頃'},
  {sekki:'小雪',order:3,name:'橘始黄',    reading:'たちばなはじめてきばむ', icon:'🍊',season:'winter',desc:'橘の実が黄色くなる頃'},
  {sekki:'大雪',order:1,name:'閉塞成冬',  reading:'そらさむくふゆとなる',   icon:'❄️',season:'winter',desc:'天地が閉ざされ冬が来る頃'},
  {sekki:'大雪',order:2,name:'熊蟄穴',    reading:'くまあなにこもる',       icon:'🐻',season:'winter',desc:'熊が冬眠に入る頃'},
  {sekki:'大雪',order:3,name:'鱖魚群',    reading:'さけのうおむらがる',     icon:'🐟',season:'winter',desc:'鮭が川を遡る頃'},
  {sekki:'冬至',order:1,name:'乃東生',    reading:'なつかれくさしょうず',   icon:'🌱',season:'winter',desc:'夏枯草が芽を出し始める頃'},
  {sekki:'冬至',order:2,name:'麋角解',    reading:'おおしかのつのおつる',   icon:'🦌',season:'winter',desc:'大鹿の角が抜け落ちる頃'},
  {sekki:'冬至',order:3,name:'雪下出麦',  reading:'ゆきわたりてむぎいずる', icon:'🌾',season:'winter',desc:'雪の下で麦が芽吹く頃'},
  {sekki:'小寒',order:1,name:'芹乃栄',    reading:'せりすなわちさかう',     icon:'🌿',season:'winter',desc:'芹がよく育つ頃'},
  {sekki:'小寒',order:2,name:'水泉動',    reading:'しみずあたたかをふくむ', icon:'💧',season:'winter',desc:'地中で泉が動き始める頃'},
  {sekki:'小寒',order:3,name:'雉始雊',    reading:'きじはじめてなく',       icon:'🐦',season:'winter',desc:'雉が鳴き始める頃'},
  {sekki:'大寒',order:1,name:'款冬華',    reading:'ふきのはなさく',         icon:'🌼',season:'winter',desc:'蕗の薹が花を咲かせる頃'},
  {sekki:'大寒',order:2,name:'水沢腹堅',  reading:'さわみずこおりつめる',   icon:'❄️',season:'winter',desc:'沢の水が厚く凍る頃'},
  {sekki:'大寒',order:3,name:'鶏始乳',    reading:'にわとりはじめてとやにつく',icon:'🐔',season:'winter',desc:'鶏が卵を産み始める頃'},
];

var _VSOP_L = [[[175347046.0,0,0],[3341656.0,4.6692568,6283.07585],[34894.0,4.6261,12566.1517],[3497.0,2.7441,5753.3849],[3418.0,2.8289,3.5231],[3136.0,3.6277,77713.7715],[2676.0,4.4181,7860.4194],[2343.0,6.1352,3930.2097],[1324.0,0.7425,11506.7698],[1273.0,2.0371,529.691],[1199.0,1.1096,1577.3435],[990,5.233,5884.927],[902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],[753,2.533,5507.553],[505,4.583,18849.228],[492,4.205,775.523],[357,2.92,0.067],[317,5.849,11790.629],[284,1.899,796.298],[271,0.315,10977.079],[243,0.345,5486.778],[206,4.806,2544.314],[205,1.869,5573.143],[202,2.458,6069.777],[156,0.833,213.299],[132,3.411,2942.463],[126,1.083,20.775],[115,0.645,0.98],[103,0.636,4694.003],[102,0.976,15720.839],[102,4.267,7.114],[99,6.21,2146.17],[98,0.68,155.42],[86,5.98,161000.69],[85,1.3,6275.96],[85,3.67,71430.7],[80,1.81,17260.15],[79,3.04,12036.46],[75,1.76,5088.63],[74,3.5,3154.69],[74,4.68,801.82],[70,0.83,9437.76],[62,3.98,8827.39],[61,1.82,7084.9],[57,2.78,6286.6],[56,4.39,14143.5],[56,3.47,6279.55],[52,0.19,12139.55],[52,1.33,1748.02],[51,0.28,5856.48],[49,0.49,1194.45],[41,5.37,8429.24],[41,2.4,19651.05],[39,6.17,10447.39],[37,6.04,10213.29],[37,2.57,1059.38],[36,1.71,2352.87],[36,1.78,6812.77],[33,0.59,17789.85],[30,0.44,83996.85],[30,2.74,1349.87],[25,3.16,4690.48]],[[628331966747.0,0,0],[206059.0,2.678235,6283.07585],[4303.0,2.6351,12566.1517],[425.0,1.59,3.523],[119.0,5.796,26.298],[109.0,2.966,1577.344],[93,2.59,18849.23],[72,1.14,529.69],[68,1.87,398.15],[67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42],[45,0.4,796.3],[36,0.47,775.52],[29,2.65,7.11],[21,5.34,0.98],[19,1.85,5486.78],[19,4.97,213.3],[17,2.99,6275.96],[16,0.03,2544.31],[16,1.43,2146.17],[15,1.21,10977.08],[12,2.83,1748.02],[12,3.26,5088.63],[12,5.27,1194.45],[12,2.08,4694],[11,0.77,553.57],[10,1.3,6286.6],[10,4.24,1349.87],[9,2.7,242.73],[9,5.64,951.72],[8,5.3,2352.87],[6,2.65,9437.76],[6,4.67,4690.48]],[[52919.0,0,0],[8720.0,1.0721,6283.0758],[309.0,0.867,12566.152],[27,0.05,3.52],[16,5.19,26.3],[16,3.68,155.42],[10,0.76,18849.23],[9,2.06,77713.77],[7,0.83,775.52],[5,4.66,1577.34],[4,1.03,7.11],[4,3.44,5573.14],[3,5.14,796.3],[3,6.05,5507.55],[3,1.19,242.73],[3,6.12,529.69],[3,0.31,398.15],[3,2.28,553.57],[2,4.38,5223.69],[2,3.75,0.98]],[[289.0,5.844,6283.076],[35,0,0],[17,5.49,12566.15],[3,5.2,155.42],[1,4.72,3.52],[1,5.3,18849.23],[1,5.97,242.73]],[[114.0,3.142,0],[8,4.13,6283.08],[1,3.84,12566.15]],[[1,3.14,0]]];

var _VSOP_R = [[[100013989.0,0,0],[1670700.0,3.0984635,6283.07585],[13956.0,3.05525,12566.1517],[3084.0,5.1985,77713.7715],[1628.0,1.1739,5753.3849],[1576.0,2.8469,7860.4194],[925.0,5.453,11506.77],[542.0,4.564,3930.21],[472.0,3.661,5884.927],[346.0,0.964,5507.553],[329.0,5.9,5223.694],[307.0,0.299,5573.143],[243.0,4.273,11790.629],[212.0,5.847,1577.344],[186.0,5.022,10977.079],[175.0,3.012,18849.228],[110.0,5.055,5486.778],[98,0.89,6069.78],[86,5.69,15720.84],[86,1.27,161000.69],[65,0.27,17260.15],[63,0.92,529.69],[57,2.01,83996.85],[56,5.24,71430.7],[49,3.25,2544.31],[47,2.58,775.52],[45,5.54,9437.76],[43,6.01,6275.96],[39,5.36,4694],[38,2.39,8827.39],[37,0.83,19651.05],[37,4.9,12139.55],[36,1.67,12036.46],[35,1.84,2942.46],[33,0.24,7084.9],[32,0.18,5088.63],[32,1.78,398.15],[28,1.21,6286.6],[28,1.9,6279.55],[26,4.59,10447.39]],[[103019.0,1.10749,6283.07585],[1721.0,1.0644,12566.1517],[702.0,3.142,0],[32,1.02,18849.23],[31,2.84,5507.55],[25,1.32,5223.69],[18,1.42,1577.34],[10,5.91,10977.08],[9,1.42,6275.96],[9,0.27,5486.78]],[[4359.0,5.7846,6283.0758],[124.0,5.579,12566.152],[12,3.14,0],[9,3.63,77713.77],[6,1.87,5573.14],[3,5.47,18849.23]],[[145.0,4.273,6283.076],[7,3.92,12566.15]],[[4,2.56,6283.08]]];

var _NUT_Y = [[0,0,0,0,1],[-2,0,0,2,2],[0,0,0,2,2],[0,0,0,0,2],[0,1,0,0,0],[0,0,1,0,0],[-2,1,0,2,2],[0,0,0,2,1],[0,0,1,2,2],[-2,-1,0,2,2],[-2,0,1,0,0],[-2,0,0,2,1],[0,0,-1,2,2],[2,0,0,0,0],[0,0,1,0,1],[2,0,-1,2,2],[0,0,-1,0,1],[0,0,1,2,1],[-2,0,2,0,0],[0,0,-2,2,1],[2,0,0,2,2],[0,0,2,2,2],[0,0,2,0,0],[-2,0,1,2,2],[0,0,0,2,0],[-2,0,0,2,0],[0,0,-1,2,1],[0,2,0,0,0],[2,0,-1,0,1],[-2,2,0,2,2],[0,1,0,0,1],[-2,0,1,0,1],[0,-1,0,0,1],[0,0,2,-2,0],[2,0,-1,2,1],[2,0,1,2,2],[0,1,0,2,2],[-2,1,1,0,0],[0,-1,0,2,2],[2,0,0,2,1],[2,0,1,0,0],[-2,0,2,2,2],[-2,0,1,2,1],[2,0,-2,0,1],[2,0,0,0,1],[0,-1,1,0,0],[-2,-1,0,2,1],[-2,0,0,0,1],[0,0,2,2,1],[-2,0,2,0,1],[-2,1,0,2,1],[0,0,1,-2,0],[-1,0,1,0,0],[-2,1,0,0,0],[1,0,0,0,0],[0,0,1,2,0],[0,0,-2,2,2],[-1,-1,1,0,0],[0,1,1,0,0],[0,-1,1,2,2],[2,-1,-1,2,2],[0,0,3,2,2],[2,-1,0,2,2]];

var _NUT_AB = [[-171996,-174.2],[-13187,-1.6],[-2274,-0.2],[2062,0.2],[1426,-3.4],[712,0.1],[-517,1.2],[-386,-0.4],[-301,0],[217,-0.5],[-158,0],[129,0.1],[123,0],[63,0],[63,0.1],[-59,0],[-58,-0.1],[-51,0],[48,0],[46,0],[-38,0],[-31,0],[29,0],[29,0],[26,0],[-22,0],[21,0],[17,-0.1],[16,0],[-16,0.1],[-15,0],[-13,0],[-12,0],[11,0],[-10,0],[-8,0],[7,0],[-7,0],[-7,0],[-7,0],[6,0],[6,0],[6,0],[-6,0],[-6,0],[5,0],[-5,0],[-5,0],[-5,0],[4,0],[4,0],[4,0],[-4,0],[-4,0],[-4,0],[3,0],[-3,0],[-3,0],[-3,0],[-3,0],[-3,0],[-3,0],[-3,0]];

function calcSolarLongitudeForShichijuniKou(jd) {
  var year = 2000 + (jd - 2451545.0) / 365.25;
  var jde = jd + ((typeof _deltaTSeconds === 'function') ? _deltaTSeconds(year) : 69) / 86400;
  var jce = (jde - 2451545.0) / 36525.0, jme = jce / 10;
  var series = function(S) {
    var total = 0, tp = 1;
    for (var i = 0; i < S.length; i++) {
      var s = 0, t = S[i];
      for (var k = 0; k < t.length; k++) s += t[k][0] * Math.cos(t[k][1] + t[k][2] * jme);
      total += s * tp; tp *= jme;
    }
    return total / 1e8;
  };
  var rad = Math.PI / 180;
  var Lh = series(_VSOP_L) / rad;                 // 地球の日心黄経（度）
  var Rr = series(_VSOP_R);                       // 太陽までの距離（天文単位）
  var theta = ((Lh + 180) % 360 + 360) % 360;     // 地球から見た太陽の黄経
  // 章動（地軸の揺れ）の黄経成分
  var X = [
    297.85036 + 445267.111480 * jce - 0.0019142 * jce * jce + jce * jce * jce / 189474,
    357.52772 + 35999.050340 * jce - 0.0001603 * jce * jce - jce * jce * jce / 300000,
    134.96298 + 477198.867398 * jce + 0.0086972 * jce * jce + jce * jce * jce / 56250,
    93.27191 + 483202.017538 * jce - 0.0036825 * jce * jce + jce * jce * jce / 327270,
    125.04452 - 1934.136261 * jce + 0.0020708 * jce * jce + jce * jce * jce / 450000
  ];
  var dpsi = 0;
  for (var n = 0; n < _NUT_Y.length; n++) {
    var y = _NUT_Y[n], arg = X[0] * y[0] + X[1] * y[1] + X[2] * y[2] + X[3] * y[3] + X[4] * y[4];
    dpsi += (_NUT_AB[n][0] + _NUT_AB[n][1] * jce) * Math.sin(arg * rad);
  }
  dpsi /= 36000000;                               // 0.0001秒角 → 度
  var aberr = -20.4898 / (3600 * Rr);             // 光行差（度）
  var lon = (theta + dpsi + aberr) % 360;
  return lon < 0 ? lon + 360 : lon;
}

var _sekkiJdCache = {};

function calcNijushiSekkiJulianDate(year, targetLon) {
  // targetLonの太陽黄経になる日のユリウス日を計算
  // v0.47.53: 精密な式は重いので、同じ年・同じ角度の答えは覚えて使い回す。
  // 答えは入力だけで決まる（今日の日付などに左右されない）ので、覚えても結果は変わらない。
  var _ck = year + ':' + targetLon;
  if (_sekkiJdCache.hasOwnProperty(_ck)) return _sekkiJdCache[_ck];
  if (typeof convertDateToJulianDateForKou !== 'function') return 0;
  var approxDoy = Math.round(targetLon / 360 * 365.25);
  var jd = convertDateToJulianDateForKou(year, 1, 1, 12) + approxDoy;
  for (var i = 0; i < 50; i++) {
    var lon = calcSolarLongitudeForShichijuniKou(jd);
    var diff = targetLon - lon;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < 0.00001) break;
    jd += diff / 360 * 365.25;
  }
  _sekkiJdCache[_ck] = jd;
  return jd;
}

function convertDateToJulianDateForKou(year, month, day, hour) {
  hour = hour || 12;
  if (month <= 2) { year--; month += 12; }
  var A = Math.floor(year / 100);
  var B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + hour / 24 + B - 1524.5;
}

function getCurrentShichijuniKou(dateObj) {
  // 今日がどの七十二候かを返す
  if (!dateObj) dateObj = new Date();
  var year = dateObj.getFullYear();
  // v0.45.643〜: 暦の慣習通り「節気となる日のJST 0時から新節気」と判定する
  //   経緯：
  //     v0.45.642（前回）でhour=3に変更したが、立夏例（5/5 19:48 JST切替）で
  //     todayJD(JST正午=UT3時)が立夏JD(UT10:48)より早く、5/5を穀雨と誤判定。
  //     5/15時点で立夏10日目（正解11日目）、候も次候(正解=末候)とずれた。
  //   真因：節気の切替時刻がJST 0:00-24:00 のどこにあっても、暦の慣習では
  //     「その日全体が新節気」として扱うべき。JD直接比較ではこの慣習を実装できない。
  //   修正：todayJDをJST 12時(UT 3時)とし、節気JDの方をJST 0時に正規化する。
  //     これにより、5/5 19:48 JST切替 → 5/5 0時から立夏扱い → 5/15 = 11日目に。
  // 補助関数：JST 0時に正規化（節気JDをJSTの「その日0時のJD」に丸める）
  function _normalizeToJST0(jd) {
    // jd を JST に変換し、JST 0時のJDを返す
    // JST 0時 = UT 前日 15:00 → JD-0.5-9/24
    var jdJST = jd + 9/24;
    var dayInt = Math.floor(jdJST + 0.5);  // JST 正午丸めの整数値
    return dayInt - 0.5 - 9/24;  // JST 0時のJD
  }
  // todayJD は JST 12時 のJDを使う（JST 0時以降は確実に当日扱いになる位置）
  var todayJD = convertDateToJulianDateForKou(year, dateObj.getMonth() + 1, dateObj.getDate(), 3);

  // 今年・前後年の全節気JDを計算（JST 0時に正規化）
  var sekkiDates = [];
  [-1, 0, 1].forEach(function(dy) {
    var y = year + dy;
    NIJUSHISEKKI_ORDER.forEach(function(name) {
      var rawJD = calcNijushiSekkiJulianDate(y, NIJUSHISEKKI_SOLAR_LONGITUDE[name]);
      sekkiDates.push({ name: name, jd: _normalizeToJST0(rawJD) });
    });
  });
  sekkiDates.sort(function(a, b) { return a.jd - b.jd; });

  // 今日が含まれる節気区間を特定
  var curSekki = null, nextSekki = null;
  for (var i = 0; i < sekkiDates.length - 1; i++) {
    if (todayJD >= sekkiDates[i].jd && todayJD < sekkiDates[i + 1].jd) {
      curSekki = sekkiDates[i];
      nextSekki = sekkiDates[i + 1];
      break;
    }
  }
  if (!curSekki) return null;

  // 節気内の経過日数と候番号
  // v0.45.643〜: 暦の伝統に合わせて「初候5日・次候5日・末候残り」で分割。
  //   旧式：sekkiLen/3 の3等分（5.33日刻み）→ 5/15が次候判定になる誤り
  //   新式：整数日数で初候=0-4日目、次候=5-9日目、末候=10日目以降
  //         立夏16日間 → 5/5-5/9(初候5日)・5/10-5/14(次候5日)・5/15-5/20(末候6日) ✅
  var sekkiLen = nextSekki.jd - curSekki.jd;
  var sekkiTotalDays_calc = Math.round(sekkiLen);
  // dayInSekki_int: その節気の何日目か（0始まり）
  var dayInSekki_int = Math.floor(todayJD - curSekki.jd);
  // 候番号：初候=0-4, 次候=5-9, 末候=10以降
  var kouOrder;
  if (dayInSekki_int < 5) kouOrder = 1;
  else if (dayInSekki_int < 10) kouOrder = 2;
  else kouOrder = 3;
  // 各候の開始・終了JD（JST 0時基準）
  var kouStartJD = curSekki.jd + (kouOrder - 1) * 5;
  var kouEndJD = kouOrder < 3 ? curSekki.jd + kouOrder * 5 : nextSekki.jd;
  var dayInKou = dayInSekki_int - (kouOrder - 1) * 5 + 1;
  var totalDays = Math.round(kouEndJD - kouStartJD);

  // 候データ取得
  var kouDef = null;
  for (var j = 0; j < SHICHIJUNI_KOU.length; j++) {
    if (SHICHIJUNI_KOU[j].sekki === curSekki.name && SHICHIJUNI_KOU[j].order === kouOrder) {
      kouDef = SHICHIJUNI_KOU[j]; break;
    }
  }
  if (!kouDef) return null;

  // 節気の日付範囲（JD→JST日付文字列）
  function _jdToMD(jd) {
    var jdJST = jd + 9/24;
    var z = Math.floor(jdJST + 0.5);
    var A = z >= 2299161 ? (function(){ var a=Math.floor((z-1867216.25)/36524.25); return z+1+a-Math.floor(a/4); })() : z;
    var B=A+1524, C=Math.floor((B-122.1)/365.25), D=Math.floor(365.25*C), E=Math.floor((B-D)/30.6001);
    var d=B-D-Math.floor(30.6001*E), m=E<14?E-1:E-13;
    return String(m).padStart(2,'0') + '/' + String(d).padStart(2,'0');
  }
  var sekkiStartStr = _jdToMD(curSekki.jd);
  var sekkiEndStr   = _jdToMD(nextSekki.jd - 1);
  var kouStartStr   = _jdToMD(kouStartJD);
  var kouEndStr     = _jdToMD(kouEndJD - 1);
  var dayInSekki    = Math.floor(todayJD - curSekki.jd) + 1;
  var sekkiTotalDays= Math.round(nextSekki.jd - curSekki.jd);

  return {
    id: curSekki.name + '_' + kouOrder,
    sekkiName: curSekki.name,
    kouOrder: kouOrder,
    name: kouDef.name,
    reading: kouDef.reading,
    icon: kouDef.icon,
    season: kouDef.season,
    desc: kouDef.desc,
    dayInKou: dayInKou,
    totalDays: totalDays,
    sekkiStart: sekkiStartStr,
    sekkiEnd: sekkiEndStr,
    sekkiDay: dayInSekki,
    sekkiTotalDays: sekkiTotalDays,
    kouStart: kouStartStr,
    kouEnd: kouEndStr
  };
}

var MOON_PHASE_NAMES_JA = ['🌑新月（しんげつ）','🌒繊月（せんげつ）','🌒繊月（せんげつ）','🌒三日月（みかづき）','🌒三日月（みかづき）','🌒三日月（みかづき）','🌒三日月（みかづき）','🌓弓張月（ゆみはりづき）※上弦','🌓弓張月（ゆみはりづき）※上弦','🌔十日月（とおかづき）','🌔十日月（とおかづき）','🌔十三夜月（じゅうさんやづき）','🌔十三夜月（じゅうさんやづき）','🌔小望月（こもちづき）','🌕満月（まんげつ）・望月（もちづき）','🌕満月（まんげつ）・望月（もちづき）','🌖十六夜（いざよい）','🌖立待月（たちまちづき）','🌖居待月（いまちづき）','🌖寝待月（ねまちづき）','🌗更待月（ふけまちづき）','🌗更待月（ふけまちづき）','🌗弓張月（ゆみはりづき）※下弦','🌘弓張月（ゆみはりづき）※下弦','🌘有明月（ありあけのつき）','🌘有明月（ありあけのつき）','🌘有明月（ありあけのつき）','🌘晦日月（みそかづき）・残月（ざんげつ）','🌘晦日月（みそかづき）・残月（ざんげつ）','🌑晦日月（みそかづき）'];

function moonShapeInfo(age) {
  var a = Number(age);
  if (!isFinite(a)) return { name: '', reading: '', note: '', label: '' };
  var raw = MOON_PHASE_NAMES_JA[Math.min(Math.round(Math.round(a * 10) / 10), 29)] || '';
  var label = raw.replace(/^[\uD83C][\uDF00-\uDFFF]/, '');
  var m = label.match(/^([^（]+)（([^）]*)）(.*)$/);
  return m ? { name: m[1], reading: m[2], note: m[3].replace(/^・/, ''), label: label } : { name: label, reading: '', note: '', label: label };
}

function moonShapeName(age) { return moonShapeInfo(age).name; }

var KOYOMI_MOON_DAY_NAMES = [null,
  ['新月', 'しんげつ', [['朔', 'さく']], '月が太陽と同じ方向にあって、見えない月'],
  ['二日月', 'ふつかづき', [['既朔', 'きさく']], {near: 3}],
  ['三日月', 'みかづき', [['眉月', 'まゆづき'], ['若月', 'わかづき'], ['初月', 'ういづき']], '夕方の西の空に、細く光る月'],
  ['四日月', 'よっかづき', [], {near: 3}],
  ['五日月', 'いつかづき', [], ['五日の月', 'いつかのつき', '三日月より太って、夕方の西の空で光る月']],
  ['六日月', 'むいかづき', [], {near: 7}],
  ['七日月', 'なのかづき', [], ['上弦の月', 'じょうげんのつき', '右半分が光る半月。夕方の南の空に見える月']],
  ['八日月', 'ようかづき', [], {as: 7}],
  ['九日月', 'ここのかづき', [], {near: 10}],
  ['十日月', 'とおかづき', [], ['十日夜の月', 'とおかんやのつき', '田の神さまに、その年の実りを感謝した夜の月']],
  ['十一日月', 'じゅういちにちづき', [], {near: 10}],
  ['十二日月', 'じゅうににちづき', [], {near: 13}],
  ['十三夜月', 'じゅうさんやづき', [['十三夜', 'じゅうさんや']], ['十三夜', 'じゅうさんや', '満月の少し手前。十五夜に次いで美しいとされる月']],
  ['小望月', 'こもちづき', [['十四日月', 'じゅうよっかづき'], ['待宵の月', 'まつよいのつき'], ['幾望', 'きぼう']], ['待宵の月', 'まつよいのつき', '明日の満月を待つ宵の月']],
  ['十五夜', 'じゅうごや', [['望月', 'もちづき'], ['三五の月', 'さんごのつき']], 'まんまるの望月（もちづき）'],
  ['十六夜', 'いざよい', [['既望', 'きぼう'], ['不知夜月', 'いざよいづき']], '満月より少し遅れて、ためらうように昇る月'],
  ['立待月', 'たちまちづき', [['十七夜', 'じゅうしちや']], '立って待つうちに昇ってくる月'],
  ['居待月', 'いまちづき', [['十八夜', 'じゅうはちや']], '座って待つうちに昇ってくる月'],
  ['寝待月', 'ねまちづき', [['臥待月', 'ふしまちづき'], ['十九夜', 'じゅうくや']], '寝て待つほど、遅く昇ってくる月'],
  ['更待月', 'ふけまちづき', [['二十日月', 'はつかづき'], ['亥中の月', 'いなかのつき']], '夜が更けるまで待って、やっと昇ってくる月'],
  ['二十一日月', 'にじゅういちにちづき', [], {near: 20}],
  ['二十二日月', 'にじゅうににちづき', [], ['下弦の月', 'かげんのつき', '左半分が光る半月。夜中に昇ってくる月']],
  ['二十三夜月', 'にじゅうさんやづき', [['二十三夜', 'にじゅうさんや']], {as: 22}],
  ['二十四日月', 'にじゅうよっかづき', [], ['二十四日の月', 'にじゅうよっかのつき', '下弦をすぎて、夜中に昇り、明け方の空に残る月']],
  ['二十五日月', 'にじゅうごにちづき', [], {near: 26}],
  ['二十六夜月', 'にじゅうろくやづき', [['二十六夜', 'にじゅうろくや']], ['有明の月', 'ありあけのつき', '夜明けの空に残る、細い月']],
  ['有明月', 'ありあけづき', [['二十七日月', 'にじゅうしちにちづき']], {near: 26}],
  ['有明月', 'ありあけづき', [['二十八日月', 'にじゅうはちにちづき']], ['二十八日の月', 'にじゅうはちにちのつき', '夜明け前の東の低い空に、ごく細く光る月']],
  ['晦日月', 'みそかづき', [['二十九日月', 'にじゅうくにちづき']], ['つごもりの月', 'つごもりのつき', '月が隠れていくころ。夜明けの直前に、かすかに見えるかどうかの月']],
  ['晦日月', 'みそかづき', [['三十日月', 'みそかづき'], ['晦', 'つごもり']], ['つごもりの月', 'つごもりのつき', '月が隠れていくころ。新月の直前で、ほとんど見えない月']]];

function koyomiMoonOfDay(date) {
  var lu = (typeof koyomiLunarDate === 'function') ? koyomiLunarDate(date, 9) : null;
  if (!lu || !KOYOMI_MOON_DAY_NAMES[lu.day]) return null;
  var n = KOYOMI_MOON_DAY_NAMES[lu.day];
  return { name: n[0], reading: n[1], lunarDay: lu.day, alts: (n[2] || []).map(function(a) { return { name: a[0], reading: a[1] }; }) };   // v0.100.64: 別名も
}

function koyomiMoonPhaseMoment(date) {
  try {
    var ds = getLocalDateStr(date), e = (typeof getMoonPhaseOnDate === 'function') ? getMoonPhaseOnDate(ds) : null;
    // 端末の時計が日本時間でないときは、日本時間も添える（暦が日本時間であることが分かるように）
    var jst = (e && new Date().getTimezoneOffset() !== -540 && e.jstTime) ? (e.jstDate !== e.date ? Number(e.jstDate.slice(8, 10)) + '日の' : '') + _koyomiTimeJaAP(e.jstTime) : '';
    return e ? { name: e.name === '上弦' || e.name === '下弦' ? e.name + 'の月' : e.name, time: e.time, jst: jst } : null;
  } catch (er) { return null; }
}

function _koyomiTimeJaAP(t) { var p = String(t || '').split(':'); if (p.length !== 2) return ''; var h = Number(p[0]), m = Number(p[1]); return (h < 12 ? '午前' + h : '午後' + (h - 12)) + '時' + m + '分'; }

var KOYOMI_ORDER_DEFAULT = {
  sekkiStrength: 'basic',                       // 二十四節気（ラーメンなら味の濃さ）
  richness: 'basic',                            // 今日の一回の深さ（こってり度）
  questionCount: 'basic',                       // 問いの数（にんにく）
  // v0.60.2: 【権威】2026-10-21、「白ねぎを西暦にしたい。皇紀は青ねぎのが良くね？」との指示。白ねぎ＝西暦、青ねぎ＝和の暦（初めは皇紀）
  yearNegi: { white: true, blue: true },        // 年の数え方（ねぎ）。白ねぎ＝西暦・青ねぎ＝和の暦から1つ（両方に〇も可）
  blueEra: 'koki',                              // 青ねぎで添える暦（初めは皇紀）
  kou72: true,                                  // 七十二候（チャーシュー）
  moon: 'basic',                                // 月（秘伝のたれ）
  moonTimes: 3,                                 // 「（ ）倍」の数（3〜10）
  kyureki: 'none',                              // 旧暦（たまご）。v0.63.1。v0.71.6：【権威】2026-11-03「店のおすすめは旧暦を入れるのをやめよう。入れると一気に多くなる」→ 初めは「なし」
  world: 'many',                                // 世界の暦（メンマ）。v0.66.4。初めは今の出方と同じ「多め」
  kichi: 'none',                                // 暦注（海苔）。v0.68.1。v0.71.6：第0条（運勢は扱わない）に合わせ、初めは「なし」。選んだ人だけ
  ritual: 'few',                                // 儀式（きくらげ）。v0.70.0。初めは「少なめ」
  schedule: 'basic',                            // 今日の予定（タスク）（麺のかたさ）
  timing: 'everyOpen'                           // 出てくる時（季節の風だよりが起動のときに出るか。v0.59.0: 今までどおり毎回出す）
};

var KOYOMI_ORDER_PUBLIC = Object.assign(JSON.parse(JSON.stringify(KOYOMI_ORDER_DEFAULT)), { sekkiStrength: 'rich', richness: 'extraRich', kyureki: 'basic', schedule: 'none' });

var _JIKKAN = '甲乙丙丁戊己庚辛壬癸', _JUNISHI = '子丑寅卯辰巳午未申酉戌亥';

function koyomiBlueEraLabel(id, d) {
  var y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
  try {
    if (id === 'koki') return typeof _toKoki === 'function' ? _toKoki(y) : '';
    if (id === 'wareki') return (typeof _toWareki === 'function' ? _toWareki(y, m, dd) : '') || '';
    if (id === 'eto') { var i = ((y - 4) % 60 + 60) % 60; return _JIKKAN.charAt(i % 10) + _JUNISHI.charAt(i % 12) + 'の年'; }
    if (id === 'butsureki') return typeof _toButsureki === 'function' ? _toButsureki(y) : '';
    if (id === 'minkoku') return (typeof _toMinkoku === 'function' ? _toMinkoku(y) : '') || '';
    if (id === 'hijri') return (typeof _toHijriLabel === 'function' ? _toHijriLabel(y, m, dd) : '') || '';
    if (id === 'hebrew') return (typeof _toHebrewLabel === 'function' ? _toHebrewLabel(y, m, dd) : '') || '';
  } catch (e) {}
  return '';
}

function _koyomiMoonEvents(d) {
  var ymd = getLocalDateStr(d), all = [];
  try { all = (typeof getMoonPhaseEvents === 'function') ? getMoonPhaseEvents(d.getFullYear()).concat(getMoonPhaseEvents(d.getFullYear() + 1)) : []; } catch (e) {}
  var daysTo = function(x) { var p = x.split('-').map(Number), q = ymd.split('-').map(Number); return Math.round((new Date(p[0], p[1] - 1, p[2]) - new Date(q[0], q[1] - 1, q[2])) / 86400000); };
  var next = function(type) { var e = all.filter(function(x) { return x.type === type && x.date > ymd; })[0]; return e ? { date: e.date, days: daysTo(e.date) } : null; };
  // v0.60.8: 「これから先の満ち欠け」（今日より後、近い順）。（ ）倍の数だけ出す
  var upcoming = all.filter(function(x) { return x.date > ymd; }).sort(function(a, b) { return a.date < b.date ? -1 : 1; }).map(function(x) { return { name: x.name, date: x.date }; });
  return { nextFull: next(2), nextNew: next(0), upcoming: upcoming };   // v0.60.8 の掃除：今月の分（thisMonth）は使わなくなった
}

var _KOYOMI_SEKKI_BRANCH = { '立春': 2, '雨水': 2, '啓蟄': 3, '春分': 3, '清明': 4, '穀雨': 4, '立夏': 5, '小満': 5, '芒種': 6, '夏至': 6, '小暑': 7, '大暑': 7,
  '立秋': 8, '処暑': 8, '白露': 9, '秋分': 9, '寒露': 10, '霜降': 10, '立冬': 11, '小雪': 11, '大雪': 0, '冬至': 0, '小寒': 1, '大寒': 1 };

var _KOYOMI_JIKKAN_YOMI0 = ['きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ', 'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと'];

var _KOYOMI_JUNISHI_YOMI0 = ['ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い'];

function _koyomiEtoPart(stem, branch) {
  return { name: _JIKKAN.charAt(stem) + _JUNISHI.charAt(branch), reading: _KOYOMI_JIKKAN_YOMI0[stem] + _KOYOMI_JUNISHI_YOMI0[branch] };
}

function koyomiEtoSet(d, sekkiName, dayIdx) {
  try {
    var br = _KOYOMI_SEKKI_BRANCH[sekkiName];
    if (br === undefined) return null;
    var m = d.getMonth() + 1;
    var sy = (m <= 2 && (sekkiName === '冬至' || sekkiName === '小寒' || sekkiName === '大寒')) ? d.getFullYear() - 1 : d.getFullYear();   // 立春の前は前の年
    var ys = ((sy - 4) % 10 + 10) % 10, yb = ((sy - 4) % 12 + 12) % 12;
    var toraStem = ((ys % 5) * 2 + 2) % 10;   // 寅の月の十干（甲・己の年は丙寅）
    var ms = (toraStem + ((br - 2 + 12) % 12)) % 10;
    return {
      year: _koyomiEtoPart(ys, yb),
      month: _koyomiEtoPart(ms, br),
      day: (dayIdx === null || dayIdx === undefined) ? null : _koyomiEtoPart(dayIdx % 10, dayIdx % 12)
    };
  } catch (e) { return null; }
}

function koyomiTodayData(dateObj) {
  var d = dateObj || new Date();
  var ymd = getLocalDateStr(d);
  var noon = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
  var kou = (typeof getCurrentShichijuniKou === 'function') ? getCurrentShichijuniKou(noon) : null;
  // v0.59.9: 今日なら今の時刻の月齢（季節の風だよりの月の名前と同じ時刻で引く）。ほかの日はその日の正午
  var _isToday = getLocalDateStr(d) === getLocalDateStr(new Date());
  var age = (typeof calcMoonAgeNAOJ === 'function') ? calcMoonAgeNAOJ(_isToday ? new Date() : noon) : null;
  var wd = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
  var nextKou = null;
  if (kou && kou.totalDays && kou.dayInKou) {
    var nd = new Date(noon.getTime()); nd.setDate(nd.getDate() + (kou.totalDays - kou.dayInKou + 1));
    var nk = getCurrentShichijuniKou(nd);
    if (nk) nextKou = { name: nk.name, reading: nk.reading, startYmd: getLocalDateStr(nd) };
  }
  var tasks = (allTasks || []).filter(function(t) {
    return t && (t.kind || 'task') === 'task' && t.date === ymd && !t.completed && !t.done && !t.deletedAt;
  }).sort(function(a, b) { return String(a.time || '99:99').localeCompare(String(b.time || '99:99')); });
  var marks = (typeof tokiMarksOnDate === 'function') ? tokiMarksOnDate(ymd).map(function(m) {
    return { text: m.name + '　' + (m.box || m.buyer || '') + (m.plan && m.self ? '（自分が行く）' : ''), timed: true };
  }) : [];
  var kanshiIdx = (typeof _dayKanshiIndex === 'function') ? _dayKanshiIndex(d.getFullYear(), d.getMonth() + 1, d.getDate()) : null;
  return {
    date: d, ymd: ymd,
    sekki: kou ? kou.sekkiName : '',
    sekkiReading: (kou && typeof getNijushiSekkiReading === 'function') ? (getNijushiSekkiReading(kou.sekkiName) || '') : '',
    sekkiDay: kou ? kou.sekkiDay : null,
    kou: kou ? kou.name : '',
    kouReading: kou ? kou.reading : '',
    kouDesc: kou ? (kou.desc || '') : '',
    kouDay: kou ? kou.dayInKou : null,
    kouTotal: kou ? (kou.totalDays || null) : null,   // v0.59.9: その候が何日続くか
    sekkiTotal: kou ? (kou.sekkiTotalDays || null) : null,   // v0.60.6: 進み具合の棒のため
    sekkiStart: kou ? kou.sekkiStart : '', sekkiEnd: kou ? kou.sekkiEnd : '', kouStart: kou ? kou.kouStart : '', kouEnd: kou ? kou.kouEnd : '',
    nextKou: nextKou,
    moonAge: age,
    moonName: (function() { var md = koyomiMoonOfDay(d); return md ? md.name : moonShapeName(age); })(),   // v0.63.9: 旧暦の日の呼び名
    moonEvents: _koyomiMoonEvents(d),
    dateText: d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + wd + '曜日',
    koki: (typeof _toKoki === 'function') ? _toKoki(d.getFullYear()) : '',
    rokuyo: (typeof getRokuyo === 'function') ? (getRokuyo(ymd) || '') : '',
    zassetsu: (typeof getZassetsuOnDate === 'function') ? getZassetsuOnDate(ymd) : [],
    kanshi: kanshiIdx === null ? '' : (_JIKKAN.charAt(kanshiIdx % 10) + _JUNISHI.charAt(kanshiIdx % 12)),
    eto: koyomiEtoSet(d, kou ? kou.sekkiName : '', kanshiIdx),   // v0.63.4: 年・月・日の干支と読み
    items: marks.concat(tasks.map(function(t) { return { text: (t.time ? t.time + '　' : '') + String(t.text || ''), timed: !!t.time }; }))
  };
}

var WAFU_MONTHS = [['睦月', 'むつき'], ['如月', 'きさらぎ'], ['弥生', 'やよい'], ['卯月', 'うづき'], ['皐月', 'さつき'], ['水無月', 'みなづき'],
  ['文月', 'ふみづき'], ['葉月', 'はづき'], ['長月', 'ながつき'], ['神無月', 'かんなづき'], ['霜月', 'しもつき'], ['師走', 'しわす']];

var _KOYOMI_JIKKAN_YOMI = ['きのえ', 'きのと', 'ひのえ', 'ひのと', 'つちのえ', 'つちのと', 'かのえ', 'かのと', 'みずのえ', 'みずのと'];

var _KOYOMI_JUNISHI_YOMI = ['ね', 'うし', 'とら', 'う', 'たつ', 'み', 'うま', 'ひつじ', 'さる', 'とり', 'いぬ', 'い'];

var KOYOMI_SPEECH_CLOSING = 'きょうもおつかれさま！';

function koyomiTodaySentence(v, order) {
  var d = v.date || new Date(), wm = WAFU_MONTHS[d.getMonth()];
  // v0.100.68: 【権威】2027-01-01 本人「（短い版の5つで）渡して」→ order.sentenceLen === 'short' のときは短い版（日付・節気と候・月・今の刻・締め）。
  //   部品は全部版と同じ計算から取り、出す行だけを絞る（写さない）。何も言わなければ全部版（ほかの画面の文は今までどおり）
  var _short = order.sentenceLen === 'short';
  var wd = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()] + '曜日';
  var seireki = '西暦' + d.getFullYear() + '年';
  var mainIsSeireki = !order.yearNegi.blue && order.yearNegi.white;
  var year = order.yearNegi.blue ? (koyomiBlueEraLabel(order.blueEra, d) || '') : (order.yearNegi.white ? seireki : '');
  // 和風月名（神無月など）は、青ねぎ（和の暦）に〇があるときだけ（v0.60.4）
  var wafuOn = !!order.yearNegi.blue;
  var md = (d.getMonth() + 1) + '月' + d.getDate() + '日、';
  // v0.100.61: 【権威】2027-01-01 本人「令和を1行目に」→ 1つ目の文の年が皇紀などのときは、和暦の年を括弧で添える（皇紀2687年（令和9年）、…）。
  //   年は今の暦の和暦（元日・改元の日で替わる）。1つ目の文が和暦・西暦のときは添えない（和暦は「和暦でいうと」の行で言う）
  var _wkTop = (order.yearNegi.blue && order.blueEra !== 'wareki' && year && typeof _toWareki === 'function') ? (_toWareki(d.getFullYear(), d.getMonth() + 1, d.getDate()) || '') : '';
  var yearDisp = year ? year + (_wkTop ? '（' + _wkTop + '）' : '') : '';
  var yearDispFlat = yearDisp.replace(/^皇紀/, '皇紀（こうき）');   // v0.100.61: 皇紀に振り仮名（画像の文）
  var mainSpeech = (wafuOn
    ? (year ? year + '、' + (_wkTop ? _wkTop + '、' : '') : '') + (d.getMonth() + 1) + '月、' + wm[1] + 'の' + d.getDate() + '日、' + wd
    : (yearDisp || '') + md + wd) + '。';
  // 季節（v0.61.1）
  var season = [], seasonSpeech = '';
  if (v.sekki) {
    // うす味（節気の名前だけ）の人には、画面では読み仮名を出さない（読み上げは、正しく読むために読み仮名を使う）
    // v0.100.61: 【権威】2027-01-01 本人「にじゅうしせっきを、にじゅうよんせっきと間違って読んでいた」「ふりがなふっちゃう？」→ 読み上げは読み仮名で、画面は振り仮名つき
    season.push({ label: '二十四節気は', labelBase: '二十四節気', labelReading: 'にじゅうしせっき', name: v.sekki, reading: order.sekkiStrength === 'light' ? '' : (v.sekkiReading || ''), day: v.sekkiDay });
    seasonSpeech += 'にじゅうしせっきは' + (v.sekkiReading || v.sekki) + (v.sekkiDay ? 'の' + v.sekkiDay + '日目' : '') + '。';
  }
  if (order.kou72 && v.kou) {
    season.push({ label: '七十二候は', labelBase: '七十二候', labelReading: 'しちじゅうにこう', name: v.kou, reading: v.kouReading || '', day: v.kouDay });
    seasonSpeech += 'しちじゅうにこうは' + (v.kouReading || v.kou) + (v.kouDay ? 'の' + v.kouDay + '日目' : '') + '。';
  }
  // 干支（v0.63.4：こい味の人だけ。年・月・日を言い分け、訓読みを添える）
  var etoDisp = '', etoSpeech = '';
  if (order.sekkiStrength === 'rich' && v.eto && v.eto.year && v.eto.month) {
    var ep = [['年は', v.eto.year], ['月は', v.eto.month], ['日は', v.eto.day]].filter(function(x) { return x[1]; });
    etoDisp = '干支でいうと、' + ep.map(function(x) { return x[0] + x[1].name + '（' + x[1].reading + '）'; }).join('、') + '。';
    etoSpeech = 'えとでいうと、' + ep.map(function(x) { return x[0] + x[1].reading; }).join('、') + '。';
  }
  // v0.100.53: 【権威】2027-01-01 本人（元日に見て）「これ、まちがってね？羊年じゃないの？」→ 1行を「足して」。
  //   暦の年の干支は立春で替わり、年賀状などふだんの干支は1月1日で替わる。ずれる間（1月1日〜立春の前日）だけ、
  //   ふだんの干支と、暦の上で替わる立春の日を添える。干支も立春の日も計算した値（年の決め打ちにしない）
  // v0.100.54: 【権威】2027-01-01 本人「立春で切り替わるのは何法と言うの？1月1日で切り替わるのは何法と言うの？足して欲しい。数え方が2種類あることが分かりづらい」
  //   → 2つの数え方に名前を付けて並べる。立春で替わる＝節切り（せつぎり、二十四節気の節で区切る）。1月1日で替わる＝新暦の数え方（決まった「◯◯法」の名前は無い）
  //   ほかの文と同じく言い切りでそろえる（v0.69.6「ですます調にいきなり変わるな」）
  // v0.100.55: 【権威】2027-01-01 本人「通常の暦はこちらで、とせよ。占いなんて抜け。占いやってない」→ 節切りの側は「通常の暦はこちら」。占いの字は出さない
  var nengaDisp = '', nengaSpeech = '', nengaInfo = null, nengaLines = [];
  if (etoDisp && v.eto.year) {
    var _cy = d.getFullYear(), _cp = _koyomiEtoPart(((_cy - 4) % 10 + 10) % 10, ((_cy - 4) % 12 + 12) % 12);
    if (_cp.name !== v.eto.year.name) {
      var _rs = (typeof _koyomiRisshunDay === 'function') ? _koyomiRisshunDay(_cy) : null;
      var _rsText = _rs ? (_rs.getMonth() + 1) + '月' + _rs.getDate() + '日' : '';
      // v0.100.56: 【権威】2027-01-01 本人「こちらとか変な構成になっている。2種類あることをはじめに言わず、節切りを言ってから言うのも変。ユーザーが読みたくなる工夫が足りない」
      //   「毎日読む儀式だよ」→ 読み手に呼びかけず、ほかの行と同じ「〜でいうと」の唱える調子。替わり目が2つと先に言い、新暦→節切りの順、立春まであと何日で締める
      //   「こちら」「通常の暦」「占い」「年賀状」の字は使わない
      //   v0.100.57: 本人「しんれき？とよむの？フリガナいるよ」→ 新暦（しんれき）
      //   v0.100.58: 本人「ひのとひつじもふりがな」「他のパターンもふりがなね。ひつじに限らず」→ 干支は出るところ全部に読み。立春（りっしゅん）も
      var _left = _rs ? Math.round((Date.UTC(_rs.getFullYear(), _rs.getMonth(), _rs.getDate()) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000) : 0;
      var _tail = _rsText && _left > 0;
      nengaInfo = { eto: _cp, setsu: v.eto.year, risshun: _rsText, left: _left };
      nengaLines = ['年の干支の替わり目は、2つ。',
        '新暦（しんれき）でいうと、1月1日から。今年は' + _cp.name + '（' + _cp.reading + '）。',
        '節切り（せつぎり）でいうと、立春（りっしゅん）から。' + (_tail ? '暦の上で' + _cp.name + '（' + _cp.reading + '）になるのは' + _rsText + '、あと' + _left + '日。' : '')];
      nengaDisp = nengaLines.join('');
      nengaSpeech = 'としのえとのかわりめは、2つ。しんれきでいうと、1月1日から。ことしは、' + _cp.reading + '。' +
        'せつぎりでいうと、りっしゅんから。' + (_tail ? 'こよみのうえで' + _cp.reading + 'になるのは' + _rsText + '、あと' + _left + 'にち。' : '');
    }
  }
  // 月（v0.61.2：月の注文が 1/2 の人には月齢を入れない）
  // v0.100.73: 東京の日の出の時刻と方角（度数つき）。短い版にも全部版にも
  var sun = null, sunSpeech = '';
  try {
    var _sr = koyomiSunriseOf(getLocalDateStr(d));
    if (_sr) {
      sun = { label: _sr.first ? '初日の出' : '日の出', labelReading: _sr.first ? 'はつひので' : '', time: _sr.time, dir: _sr.dir, dirYomi: _sr.dirYomi, deg: _sr.deg };
      sunSpeech = 'とうきょうの' + (_sr.first ? 'はつひので' : 'ひので') + 'は' + _sr.time + '、' + _sr.dirYomi + 'の' + _sr.deg + '度から。';
    }
  } catch (eSun) { sun = null; sunSpeech = ''; }
  var moon = null, moonSpeech = '';
  if (order.moon !== 'none' && v.moonAge != null) {
    // v0.63.9: 名前は旧暦の日で、満ち欠けは瞬間で、月齢は「リアルタイム月齢」
    // v0.65.1: 【権威】2026-10-28、白ねぎだけの人の一文に「[object Object]」が出た。月日の文字（md）と、月の名前の入れ物が同じ名前だった。名前を分けた
    var mday = koyomiMoonOfDay(d), pm = koyomiMoonPhaseMoment(d);
    if (mday) {
      moon = { name: mday.name, reading: mday.reading, lunarDay: mday.lunarDay, age: order.moon === 'half' ? null : Math.round(v.moonAge * 10) / 10,
               // v0.69.6: 「ですます調にいきなり変わるな」との指摘。ほかの文と同じく言い切りに
               phase: pm ? '今日の' + _koyomiTimeJaAP(pm.time) + 'が、' + pm.name + '。' + (pm.jst ? '日本時間では、' + pm.jst + '。' : '') : '' };
      moon.showLunar = order.kyureki !== 'none';   // 注文票の旧暦（主菓子）が「なし」の人には、旧暦の日を言わない
      // v0.64.1: 【権威】2026-10-28、「今日の月は、と言ってもらいたい。リアルタイム月齢は出さなくてもいい。やりすぎた」との指示。一文・画像からは月齢を外す
      // v0.100.64: 【権威】2027-01-01 本人「月齢まちがってね？二十四日のつき？月齢が知りたいんだよ。弓張月とかはなぜ入らないの？」
      //   「24日月とか変なのに置き換わってたよ」→ 月齢の数字と、月齢から決まる形の名前（風だよりと同じ moonShapeInfo）を先に言い、
      //   旧暦の日の呼び名（二十四日月など）は後ろに添える。月の注文が半分の人には、今までどおり月齢の数字は出さない（v0.61.2）
      var _sh = moonShapeInfo(v.moonAge), _shNote = String(_sh.note || ''), _mPhaseWord = null, _mAlt = null;
      var _mw = _shNote.match(/^※(上弦|下弦)$/);
      if (_mw) _mPhaseWord = { name: _mw[1], reading: _mw[1] === '上弦' ? 'じょうげん' : 'かげん' };
      var _ma = _shNote.match(/^([^（]+)（([^）]*)）$/);
      if (_ma) _mAlt = { name: _ma[1], reading: _ma[2] };
      moon.shape = { name: _sh.name, reading: _sh.reading, phaseWord: _mPhaseWord, alt: _mAlt };
      moon.dayNames = _short ? [] : [{ name: mday.name, reading: mday.reading }].concat(mday.alts || []);   // 旧暦の日の呼び名と別名、全部（本人「網羅しろよ」）。短い版は月齢と形だけ
      moonSpeech = '今日の月は、' + (moon.age != null ? '月齢' + moon.age.toFixed(1) + '、' : '') + _sh.reading + (_mAlt ? '、' + _mAlt.reading : '') + (_mPhaseWord ? '、' + _mPhaseWord.reading + 'のころ' : '') + '。' +
        (moon.dayNames.length ? (moon.showLunar ? '旧暦' + mday.lunarDay + '日の' : '') + moon.dayNames.map(function(x) { return x.reading; }).join('、') + '。' : '') + moon.phase;
    }
  }
  // 西暦でいうと（1つ目の文がもう西暦なら出さない）
  var seirekiLine = mainIsSeireki ? '' : '西暦でいうと、' + d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日、' + wd + '。';
  // v0.100.59: 【権威】2027-01-01 本人「令和9年がどこにもないのは変だよ」→ 西暦の行のすぐ後ろに和暦の1行。
  //   旧暦の行の元号の年は旧暦の正月で替わる（元日はまだ令和8年）ので、今の暦の和暦も別に言う。1つ目の文がもう和暦なら出さない
  //   v0.100.61: 1つ目の文に（令和9年）を添えたときも、同じことを2度言うので出さない
  var mainIsWareki = !!(order.yearNegi.blue && order.blueEra === 'wareki');
  var _wk = (!mainIsWareki && !_wkTop && typeof _toWareki === 'function') ? _toWareki(d.getFullYear(), d.getMonth() + 1, d.getDate()) : null;
  var warekiLine = _wk ? '和暦でいうと、' + _wk + (d.getMonth() + 1) + '月' + d.getDate() + '日。' : '';
  // 旧暦でいうと（年は旧暦の年の数字と干支。閏月は「閏」）
  // v0.63.1: 注文票の旧暦（主菓子）が「なし」なら、旧暦の文は出さない
  var lu = (order.kyureki !== 'none' && typeof koyomiLunarDate === 'function') ? koyomiLunarDate(d, 9) : null, kyureki = null, kyurekiSpeech = '';
  if (lu) {
    var ei = ((lu.year - 4) % 60 + 60) % 60;
    // v0.62.3: 【権威】2026-10-27、「旧暦でも2026年なの？旧暦が生きていれば、何年とかではないの？」との指摘。
    // 旧暦の時代の日本は西暦を使わず、元号と干支で年を数えた。元号の年も旧暦の正月で変わる（旧暦の年から数える）
    var eraName = '', eraYear = null;
    var _eo = koyomiEraOf(d.getFullYear(), d.getMonth() + 1, d.getDate());   // v0.100.63: 元号は端末の暦から（読めないときは表）
    if (_eo) { eraName = _eo.name; eraYear = lu.year - _eo.startYear + 1; }
    var eraLabel = eraName ? eraName + (eraYear <= 1 ? '元' : eraYear) + '年' : lu.year + '年';
    kyureki = { year: lu.year, era: eraLabel, eto: _JIKKAN.charAt(ei % 10) + _JUNISHI.charAt(ei % 12), etoReading: _KOYOMI_JIKKAN_YOMI[ei % 10] + _KOYOMI_JUNISHI_YOMI[ei % 12], leap: lu.leap, month: lu.month, day: lu.day };
    kyurekiSpeech = '旧暦でいうと、' + eraLabel + '、' + kyureki.etoReading + 'の年の、' + (lu.leap ? 'うるう' : '') + lu.month + '月' + lu.day + '日。';
    // v0.100.61: 【権威】2027-01-01 本人「旧暦の行にも足して」「立春に近い新月？理由を書けば？」
    //   1月1日〜旧正月の前日（旧暦の年がまだ前の年）だけ、旧暦の年が替わる日（旧正月）と、あと何日、その決まりを添える。
    //   旧正月は日本時間で、旧暦の1月（中気の雨水を含む月）が始まる新月の日。koyomiLunarDate で旧暦の年が替わる最初の日を探す
    if (lu.year < d.getFullYear()) {
      var _ny = null, _nyLeft = 0;
      for (var _i = 1; _i <= 70 && !_ny; _i++) {
        var _x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + _i, 12), _xl = koyomiLunarDate(_x, 9);
        if (_xl && _xl.year > lu.year) { _ny = _x; _nyLeft = _i; }
      }
      if (_ny) {
        var _nyEra = '', _nyEy = null, _neo = koyomiEraOf(_ny.getFullYear(), _ny.getMonth() + 1, _ny.getDate());
        if (_neo) { _nyEra = _neo.name; _nyEy = (lu.year + 1) - _neo.startYear + 1; }
        var _nyEi = ((lu.year + 1 - 4) % 60 + 60) % 60;
        kyureki.newYear = { era: _nyEra ? _nyEra + (_nyEy <= 1 ? '元' : _nyEy) + '年' : (lu.year + 1) + '年', eto: _JIKKAN.charAt(_nyEi % 10) + _JUNISHI.charAt(_nyEi % 12),
          etoReading: _KOYOMI_JIKKAN_YOMI[_nyEi % 10] + _KOYOMI_JUNISHI_YOMI[_nyEi % 12], date: (_ny.getMonth() + 1) + '月' + _ny.getDate() + '日', left: _nyLeft };
        kyurekiSpeech += '旧暦で' + kyureki.newYear.era + '、' + kyureki.newYear.etoReading + 'の年になるのは、きゅうしょうがつの' + kyureki.newYear.date + '、あと' + _nyLeft + '日。' +
          '旧暦の1月は、うすいを含む月。その月が始まる新月の日が、きゅうしょうがつ。';
      }
    }
  }
  // v0.62.5: 画面と同じ文を、読みつきの平らな文字で（画像に描くため）。読みは「名前（よみ）」の形
  var yo = function(b, r) { return b + (r ? '（' + r + '）' : ''); };
  var lines = [];
  lines.push(wafuOn ? (yearDispFlat ? yearDispFlat + '、' : '') + (d.getMonth() + 1) + '月、' + yo(wm[0], wm[1]) + 'の' + d.getDate() + '日、' + wd + '。' : (yearDispFlat || '') + md + wd + '。');
  season.forEach(function(x) { lines.push(yo(x.labelBase, x.labelReading) + 'は' + yo(x.name, x.reading) + (x.day ? 'の' + x.day + '日目' : '') + '。'); });
  if (sun) lines.push('東京の' + (sun.labelReading ? yo(sun.label, sun.labelReading) : sun.label) + 'は' + sun.time + '、' + yo(sun.dir, sun.dirYomi) + 'の' + sun.deg + '度から。');   // v0.100.73
  if (moon) lines.push('今日の月は、' + (moon.age != null ? '月齢' + moon.age.toFixed(1) + '、' : '') + yo(moon.shape.name, moon.shape.reading) + (moon.shape.alt ? '・' + yo(moon.shape.alt.name, moon.shape.alt.reading) : '') + (moon.shape.phaseWord ? '、' + yo(moon.shape.phaseWord.name, moon.shape.phaseWord.reading) + 'のころ' : '') + '。' +
    (moon.dayNames.length ? (moon.showLunar ? '旧暦' + moon.lunarDay + '日の' : '') + moon.dayNames.map(function(x) { return yo(x.name, x.reading); }).join('、') + '。' : '') + moon.phase);   // v0.100.64（v0.100.68 短い版は呼び名なし）
  if (seirekiLine) lines.push(seirekiLine);
  if (warekiLine) lines.push(warekiLine);   // v0.100.59
  // v0.63.5: 【権威】2026-10-27、「入れた場所が変。えとのやつ」との指摘。干支は昔の暦の言い直しなので、旧暦の文のすぐ後ろ（いちばん最後）
  if (kyureki) lines.push('旧暦でいうと、' + kyureki.era + '、' + yo(kyureki.eto, kyureki.etoReading) + 'の年の、' + (kyureki.leap ? yo('閏', 'うるう') : '') + kyureki.month + '月' + kyureki.day + '日。');
  if (kyureki && kyureki.newYear) {   // v0.100.61: 旧暦の年が替わる日（旧正月）と、その決まり
    lines.push('旧暦で' + kyureki.newYear.era + '、' + yo(kyureki.newYear.eto, kyureki.newYear.etoReading) + 'の年になるのは、' + yo('旧正月', 'きゅうしょうがつ') + 'の' + kyureki.newYear.date + '、あと' + kyureki.newYear.left + '日。');
    lines.push('旧暦の1月は、' + yo('雨水', 'うすい') + 'を含む月。その月が始まる新月の日が、旧正月。');
  }
  if (etoDisp) lines.push(etoDisp);
  nengaLines.forEach(function(x) { lines.push(x); });   // v0.100.53〜54: 年の干支の2つの数え方（干支の行のすぐ後ろ）
  // v0.65.1: 【権威】2026-10-28、「刻は、旧暦のところではなく、最後に入れた方がよくね」との指摘（締めの一文は任せる、との指示）。
  // 刻は「今日という日」ではなく「今この時」なので、いちばん最後に独立させて締める。旧暦（主菓子）なしの人にも出す（昔の時刻の数え方なので）
  var koku = koyomiKoku(d);   // 十二支の刻（不定時法）。渡された日時のまま
  // v0.69.9: 【権威】2026-11-02、「そして今は、不定時法でいうと辰の刻。ここまで明示的に言うと、AIにも突っ込まれない」との提案。
  // 何の数え方での刻かを言う（白夜などで定時法に戻るときは、正直に「定時法でいうと」）
  var kokuHow = koku.how === 'teiji' ? '定時法' : '不定時法', kokuHowYomi = koku.how === 'teiji' ? 'ていじほう' : 'ふていじほう';
  // v0.71.6: 【権威】2026-11-03、「子の刻や酉の刻と言われても、ふつうの人には分からない」との指摘。今の時計の時刻を添える
  var kokuRange = koyomiKokuRangeText(koku);
  // v0.76.23: 【権威】2026-11-10「辰（たつ）の刻、。←句読点がへんだよ！」「分かりにくい。直し方を議論したい」→ 3案から「Cにしたい」。
  //   →「そして今は、不定時法でいうと、辰（たつ）の刻。今日の辰の刻は、午前7時33分から9時29分ごろまで。」
  //   「今日の」で、刻の長さが日ごとに変わることも伝わる。声に出して読める「から〜まで」。画面・画像の文・読み上げの3つとも同じ形
  kokuRange = koyomiKokuRangeSpoken(koku);
  if (_short) kokuRange = '';   // v0.100.68: 短い版は「◯の刻。」まで（刻の時刻の幅は全部版で）
  // v0.76.30: 締めの頭に、開いた瞬間の時刻（「そして今は、午前8時12分。不定時法でいうと、…」）
  var nowText = koyomiNowPhrase(d);   // v0.76.32: 日本時間（海外なら現地時間と日本時間）
  // v0.76.33: 【権威】2026-11-10 海外の刻の行は「A：『日本の』を添える」。刻は日本の空で決まるので、海外の端末では
  //   「日本の不定時法でいうと、未（ひつじ）の刻。日本の未の刻は、現地時間で午後11時20分から午前1時16分ごろまで。」
  var abroad = /^現地時間/.test(nowText || '');
  var kokuLine = 'そして今は、' + (nowText ? nowText + '。' : '') + (abroad ? '日本の' : '') + yo(kokuHow, kokuHowYomi) + 'でいうと、' + yo(koku.name, koku.reading) + 'の刻。' + (kokuRange ? (abroad ? '日本の' : '今日の') + koku.name + 'の刻は、' + (abroad ? '現地時間で' : '') + kokuRange + '。' : ''),
      kokuSpeech = 'そして今は、' + (nowText ? nowText + '。' : '') + (abroad ? 'にほんの' : '') + kokuHowYomi + 'でいうと、' + koku.reading + 'のこく。' + (kokuRange ? (abroad ? 'にほんの' : 'きょうの') + koku.reading + 'のこくは、' + (abroad ? 'げんちじかんで' : '') + kokuRange + '。' : '');
  // v0.71.6: 【権威】2026-11-03、「店のおすすめでも、初めての人にはまだ重い」との見立てに「そうしてください」との指示。深さ（こってり度）で長さを変える
  //   なし・あっさり・基本 … 日付・二十四節気と七十二候・月まで ／ こってり … ＋西暦・旧暦 ／ 超こってり … ＋干支・刻（全部）
  var _lv = { none: 0, light: 1, basic: 2, rich: 3, extraRich: 4 }[order.richness || 'basic']; if (_lv === undefined) _lv = 2;
  if (_lv < 3) { seirekiLine = ''; warekiLine = ''; kyureki = null; kyurekiSpeech = ''; }
  // v0.76.31: 【権威】2026-11-10「B：どの濃さの人にも『そして今は、午前8時12分。』だけは出す」。刻は今までどおり超こってりだけ
  var nowLine = nowText ? 'そして今は、' + nowText + '。' : '';
  if (_lv < 4) { etoDisp = ''; etoSpeech = ''; nengaDisp = ''; nengaSpeech = ''; nengaInfo = null; nengaLines = []; kokuSpeech = nowLine; koku = null; }
  if (_short) { seirekiLine = ''; warekiLine = ''; kyureki = null; kyurekiSpeech = ''; etoDisp = ''; etoSpeech = ''; nengaDisp = ''; nengaSpeech = ''; nengaInfo = null; nengaLines = []; }   // v0.100.68: 短い版
  lines = lines.filter(function(x) { return !(((_lv < 3 || _short) && /^(西暦でいうと|和暦でいうと|旧暦でいうと|旧暦で|旧暦の1月は)/.test(x)) || ((_lv < 4 || _short) && /^(干支でいうと|年の干支の替わり目は|新暦（しんれき）でいうと|節切り（せつぎり）でいうと)/.test(x))); });
  if (koku) lines.push(kokuLine); else if (nowLine) lines.push(nowLine);
  lines.push(KOYOMI_SPEECH_CLOSING);   // v0.100.61: 締めの言葉（いちばん最後）
  return {
    year: year, yearDisp: yearDisp, wafuOn: wafuOn, month: (d.getMonth() + 1) + '月、', wafu: wm[0], wafuReading: wm[1], day: d.getDate() + '日、', md: md, weekday: wd,
    season: season, moon: moon, seirekiLine: seirekiLine, warekiLine: warekiLine, kyureki: kyureki, lines: lines, etoLine: etoDisp, etoParts: etoDisp ? [['年は', v.eto.year], ['月は', v.eto.month], ['日は', v.eto.day]].filter(function(x) { return x[1]; }) : [],
    nengaLine: nengaDisp, nenga: nengaInfo, short: _short,
    koku: koku, kokuHow: kokuHow, kokuRange: kokuRange, nowText: nowText, abroad: abroad,
    // v0.100.61: 締めの言葉（KOYOMI_SPEECH_CLOSING）
    sun: sun,
    speech: mainSpeech + seasonSpeech + sunSpeech + moonSpeech + seirekiLine + warekiLine + kyurekiSpeech + etoSpeech + nengaSpeech + kokuSpeech + KOYOMI_SPEECH_CLOSING,
    // v0.100.67: 読んでいる行を光らせるため、画面の行（data-sentence-◯◯）ごとに分けた読み。つなぐと speech と同じ
    speechParts: [['main', mainSpeech], ['season', seasonSpeech], ['sun', sunSpeech], ['moon', moonSpeech], ['seireki', seirekiLine], ['wareki', warekiLine], ['kyureki', kyurekiSpeech], ['eto', etoSpeech], ['nenga', nengaSpeech], ['koku', kokuSpeech], ['closing', KOYOMI_SPEECH_CLOSING]]
      .filter(function(x) { return !!x[1]; })
  };
}

function _koyomiReadInline(base, reading, esc) {
  return esc(base) + (reading ? '<span data-yomi style="font-size:0.75em;font-weight:700;">（' + esc(reading) + '）</span>' : '');
}

var KOYOMI_KOE_WORDS = { concept: '～声といっしょに、今日を読んでみよう～', speak: '▶ いっしょに読む', done: '📖 いっしょに読みました', tabShort: 'みじかく', tabFull: 'ぜんぶ', invite: 'ぜんぶ版にも挑戦してみませんか' };

var _koyomiSentenceLenPage = 'short';

function koyomiSentenceLen() {
  try { if (window._cloudIsLoggedIn && typeof allSettings !== 'undefined' && allSettings && allSettings.ui && (allSettings.ui.sentenceLen === 'short' || allSettings.ui.sentenceLen === 'full')) return allSettings.ui.sentenceLen; } catch (e) {}
  return _koyomiSentenceLenPage === 'full' ? 'full' : 'short';
}

function koyomiSentenceLenSet(len) {
  len = len === 'full' ? 'full' : 'short';
  _koyomiSentenceLenPage = len;
  try {
    if (window._cloudIsLoggedIn && typeof allSettings !== 'undefined' && allSettings) {
      allSettings.ui = allSettings.ui || {};
      if (allSettings.ui.sentenceLen !== len || (len === 'full' && !allSettings.ui.sentenceLenTriedFull)) { allSettings.ui.sentenceLen = len; if (len === 'full') allSettings.ui.sentenceLenTriedFull = true; if (typeof saveAllSettings === 'function') saveAllSettings(); }   // v0.100.70: 全部版を一度選んだら、誘いの一言は出さない
    }
  } catch (e) {}
  return len;
}

function koyomiOrderWithLen(order) { return Object.assign({}, order || {}, { sentenceLen: koyomiSentenceLen() }); }

function koyomiSpeechSeconds(speech, rate) {
  var t = String(speech || ''), n = t.replace(/[。、！？\s]/g, '').length, p = (t.match(/[。、！？]/g) || []).length;
  return (n * 0.25 + p * 0.5) / (Number(rate) > 0 ? Number(rate) : 1);
}

function koyomiSpeechSecondsText(sec) {
  sec = Math.max(0, Number(sec) || 0);
  if (sec < 55) return '約' + Math.max(10, Math.round(sec / 10) * 10) + '秒';
  var half = Math.round(sec / 30) / 2, m = Math.floor(half);
  return '約' + m + '分' + (half - m ? '半' : '');
}

function koyomiReadTogetherDays() {
  try {
    if (typeof allTasks === 'undefined' || !Array.isArray(allTasks)) return 0;
    var days = {}; allTasks.forEach(function(t) { if (t && !t.deleted && t.kind === 'scratch' && /^yomu-\d{4}-\d{2}-\d{2}$/.test(String(t.ritual || ''))) days[t.ritual] = 1; });
    return Object.keys(days).length;
  } catch (e) { return 0; }
}

function koyomiFullInvite() {
  try { if (typeof allSettings !== 'undefined' && allSettings && allSettings.ui && allSettings.ui.sentenceLenTriedFull) return false; } catch (e) {}
  return koyomiSentenceLen() === 'short' && koyomiReadTogetherDays() >= 7;
}

var KOYOMI_KYOU_PAGE_URL = 'https://koyomiru.com/kyou-no-koyomi/';

function koyomiKyouPageUrl(v) {
  var ymd = (v && v.ymd) || getLocalDateStr((v && v.date) || new Date());
  return KOYOMI_KYOU_PAGE_URL + '?d=' + ymd;
}

function koyomiTodaySentenceHtml(v, order, esc) {
  var t = koyomiTodaySentence(v, order);
  var nw = function(x) { return '<span style="display:inline-block;max-width:100%;">' + x + '</span>'; };   // v0.70.5: 入るなら丸ごと次の行へ。幅を超える長さのときだけ、中で折り返す（はみ出さない）
  var canSpeak = (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined');
  var sub = 'font-size:1.0em;font-weight:800;line-height:1.8;';
  // v0.100.70: プレーヤーの帯（上）
  var _voiceOk = (canSpeak || (window.koyomiVoice && koyomiVoice.supported()));
  var _rate = koyomiSpeechRate();
  var _other = koyomiTodaySentence(v, Object.assign({}, order, { sentenceLen: t.short ? 'full' : 'short' }));
  var _secS = koyomiSpeechSeconds((t.short ? t : _other).speech, _rate), _secF = koyomiSpeechSeconds((t.short ? _other : t).speech, _rate);
  var _invite = t.short && koyomiFullInvite();
  var _tab = function(len, label, sec, on) {
    return '<button type="button" data-kz="len" data-len="' + len + '" aria-pressed="' + (on ? 'true' : 'false') + '" style="flex:1;padding:8px 6px;border:none;border-radius:12px;cursor:pointer;color:inherit;font-weight:800;font-size:0.92em;line-height:1.3;' +
      (on ? 'background:#fff;box-shadow:0 1px 4px rgba(31,78,140,0.18);' : 'background:transparent;opacity:0.7;') + '">' +
      (len === 'full' && _invite ? '<span data-kz-invite-star aria-hidden="true" style="color:#f0a500;">✦ </span>' : '') + esc(label) + '<br><span data-kz-len-sec data-sec1="' + (sec * _rate).toFixed(1) + '" style="font-size:0.78em;font-weight:700;opacity:0.8;">' + esc(koyomiSpeechSecondsText(sec)) + '</span></button>';
  };
  var _player = '<div data-kz-player style="position:sticky;top:0;z-index:3;margin:6px -6px 10px;padding:10px 8px;border-radius:16px;background:rgba(244,249,255,0.97);box-shadow:0 2px 10px rgba(31,78,140,0.10);">' +
    (_voiceOk ? '<div style="display:flex;gap:8px;align-items:stretch;">' +
      '<button type="button" data-kz="speak" data-speech="' + esc(t.speech) + '" data-speech-parts="' + esc(JSON.stringify(t.speechParts)) + '" style="flex:1;padding:12px 10px;border:none;border-radius:14px;background:#1f4e8c;color:#fff;font-size:1.1em;font-weight:800;cursor:pointer;">' + esc(KOYOMI_KOE_WORDS.speak) + '</button>' +
      '<button type="button" data-kz="rate-toggle" aria-expanded="false" aria-label="読む速さ" style="min-width:3.8em;padding:6px 8px;border:1px solid currentColor;border-radius:14px;background:rgba(255,255,255,0.8);color:inherit;font-size:0.95em;font-weight:800;cursor:pointer;"><span data-kz-rate-chip>' + _rate.toFixed(1) + '倍</span></button>' +
    '</div>' +
    '<div data-kz-rate-row style="display:none;margin-top:10px;align-items:center;justify-content:center;gap:10px;">' +
      '<span style="font-size:0.85em;font-weight:700;">読む速さ</span>' +
      '<input type="range" data-kz="rate" min="0.6" max="1.3" step="0.1" value="' + _rate.toFixed(1) + '" aria-label="読む速さ" style="flex:1;max-width:220px;height:32px;accent-color:currentColor;">' +
      '<span data-kz-rate-num style="font-size:1.3em;font-weight:800;min-width:3.2em;text-align:left;">' + _rate.toFixed(1) + '倍</span>' +
    '</div>' : '') +
    '<div role="group" aria-label="読む長さ" style="display:flex;gap:6px;margin-top:' + (_voiceOk ? '10px' : '0') + ';padding:4px;border-radius:14px;background:rgba(31,78,140,0.08);">' +
      _tab('short', KOYOMI_KOE_WORDS.tabShort, _secS, t.short) + _tab('full', KOYOMI_KOE_WORDS.tabFull, _secF, !t.short) +
    '</div>' +
    (_invite ? '<div data-kz-invite style="margin-top:6px;font-size:0.82em;font-weight:700;text-align:center;">✦ ' + esc(KOYOMI_KOE_WORDS.invite) + '</div>' : '') +
  '</div>';
  // v0.100.59 で左揃えにしたが、v0.100.61: 【権威】2027-01-01 本人「中央揃えのがまし。左揃えは読む気が失せる」→ 中央揃えに戻す
  return '<div data-today-sentence style="margin:6px 0 14px;padding:14px 12px;border-radius:16px;background:rgba(255,255,255,0.75);text-align:center;">' +
    // v0.70.8: 【権威】2026-11-03、「店名とコンセプトを一番上にして、その後に、一度きりの今日を声に出して、みたいな感じで」との指示
      '<div data-koe-brand style="font-size:0.68em;opacity:0.75;letter-spacing:0.05em;text-align:center;">天然こよみ専門店　こよみる</div>' +
      '<div style="font-size:0.68em;opacity:0.75;margin-bottom:6px;text-align:center;">こだわりたい、一回きりの今日がある。</div>' +
      // v0.70.9: 【権威】2026-11-03、「一回きりの今日があると言っているのに、一度きりの今日を声に出して、では言い直している」との指摘
      // v0.76.24: 【権威】2026-11-10「～がスマホだと一行改行になってしまう」「～今日を声に出して味わってみよう～、句読点は要らない」。1行に固定し、狭い画面では字を少し小さく
      '<div data-kaze-concept style="font-size:clamp(11px, 3.9vw, 0.78em);white-space:nowrap;font-weight:700;opacity:0.85;margin-bottom:4px;text-align:center;">' + esc(KOYOMI_KOE_WORDS.concept) + '</div>' +   // v0.100.67: 言葉は1か所
    // v0.100.70: 【権威】2027-01-01 本人「そうだね」→ 上＝読む前に使うもの（プレーヤーの帯）。全部版で下に送っても、上に貼りつく
    //   ①大きな「▶ いっしょに読む」 ②速さは横に「1.0倍」と小さく、押すとつまみが開く ③長さは「みじかく 約◯秒｜ぜんぶ 約◯分」（読みの文から目安）
    _player +
    // ① 今日
    '<div data-sentence-main style="font-size:1.25em;font-weight:800;line-height:1.6;">' +
      (t.wafuOn
        ? (t.yearDisp ? nw(esc(t.yearDisp).replace(/^皇紀/, _koyomiReadInline('皇紀', 'こうき', esc)) + '、') : '') + nw(t.month) + nw(_koyomiReadInline(t.wafu, t.wafuReading, esc) + 'の' + t.day) + nw(t.weekday + '。')
        : nw(esc(t.yearDisp || '').replace(/^皇紀/, _koyomiReadInline('皇紀', 'こうき', esc)) + t.md) + nw(t.weekday + '。')) +
    '</div>' +
    // ② 季節
    (t.season && t.season.length ? '<div data-sentence-season style="' + sub + 'margin-top:6px;">' +
      t.season.map(function(x) {
        // v0.63.4: 読みを後ろに添えると長くなるので、「七十二候は／霜始降（よみ）／の5日目。」の区切りで折り返す
        return nw(_koyomiReadInline(x.labelBase, x.labelReading, esc) + 'は') + nw(_koyomiReadInline(x.name, x.reading, esc)) + nw((x.day ? 'の' + x.day + '日目' : '') + '。');
      }).join(' ') + '</div>' : '') +
    // ③ 月
    // ②の2 日の出（v0.100.73：東京の日の出の時刻と、方角の度数）
    (t.sun ? '<div data-sentence-sun style="' + sub + '">' + nw('東京の' + (t.sun.labelReading ? _koyomiReadInline(t.sun.label, t.sun.labelReading, esc) : esc(t.sun.label)) + 'は' + esc(t.sun.time) + '、') + nw(_koyomiReadInline(t.sun.dir, t.sun.dirYomi, esc) + 'の' + t.sun.deg + '度から。') + '</div>' : '') +
    // ③ 月（v0.100.64：月齢と形の名前を先に、旧暦の日の呼び名を後ろに）
    (t.moon ? '<div data-sentence-moon style="' + sub + '">' + nw('今日の月は、' + (t.moon.age != null ? '月齢' + t.moon.age.toFixed(1) + '、' : '')) +
      nw(_koyomiReadInline(t.moon.shape.name, t.moon.shape.reading, esc) + (t.moon.shape.alt ? '・' + _koyomiReadInline(t.moon.shape.alt.name, t.moon.shape.alt.reading, esc) : '') + (t.moon.shape.phaseWord ? '、' : '。')) +
      (t.moon.shape.phaseWord ? nw(_koyomiReadInline(t.moon.shape.phaseWord.name, t.moon.shape.phaseWord.reading, esc) + 'のころ。') : '') +
      (t.moon.showLunar && t.moon.dayNames.length ? nw('旧暦' + t.moon.lunarDay + '日の') : '') + t.moon.dayNames.map(function(x, i) { return nw(_koyomiReadInline(x.name, x.reading, esc) + (i < t.moon.dayNames.length - 1 ? '、' : '。')); }).join('') +
      (t.moon.phase ? ' ' + nw(esc(t.moon.phase)) : '') + '</div>' : '') +
    // ④ 西暦でいうと
    // 区切り（西暦でいうと、／2026年10月27日、／火曜日。）でだけ折り返す
    (t.seirekiLine ? '<div data-sentence-seireki style="' + sub + 'margin-top:4px;">' + esc(t.seirekiLine).replace(/^(西暦でいうと、)(.+?日、)(.+)$/, function(m, a, b, c) { return nw(a) + nw(b) + nw(c); }) + '</div>' : '') +
    // ④の2 和暦でいうと（v0.100.59）
    (t.warekiLine ? '<div data-sentence-wareki style="' + sub + '">' + esc(t.warekiLine).replace(/^(和暦でいうと、)(.+)$/, function(m, a, b) { return nw(a) + nw(b); }) + '</div>' : '') +
    // ⑤ 旧暦でいうと（「旧暦って？」は、一文の下の1行に置く）
    // v0.62.4: 【権威】2026-10-27、「丙午(ひのえうま)、こういうふうに、ふりがなをふって読みやすくして」との指示。干支は、上に乗せる小さな読み仮名ではなく、すぐ後ろに読みを添える
    (t.kyureki ? '<div data-sentence-kyureki style="' + sub + '">' +
        nw('旧暦でいうと、' + esc(t.kyureki.era) + '、') +
        nw(_koyomiReadInline(t.kyureki.eto, t.kyureki.etoReading, esc) + 'の年の、') +
        nw((t.kyureki.leap ? _koyomiReadInline('閏', 'うるう', esc) : '') + t.kyureki.month + '月' + t.kyureki.day + '日。') +
      '</div>' : '') +
    // ⑤の2 旧暦の年が替わる日（v0.100.61：1月1日〜旧正月の前日だけ）
    (t.kyureki && t.kyureki.newYear ? '<div data-sentence-kyunewyear style="' + sub + '">' +
        nw('旧暦で' + esc(t.kyureki.newYear.era) + '、') + nw(_koyomiReadInline(t.kyureki.newYear.eto, t.kyureki.newYear.etoReading, esc) + 'の年になるのは、') +
        nw(_koyomiReadInline('旧正月', 'きゅうしょうがつ', esc) + 'の' + esc(t.kyureki.newYear.date) + '、') + nw('あと' + t.kyureki.newYear.left + '日。') + '<br>' +
        nw('旧暦の1月は、' + _koyomiReadInline('雨水', 'うすい', esc) + 'を含む月。') + nw('その月が始まる新月の日が、旧正月。') +
      '</div>' : '') +
    // ⑥ 干支でいうと（こい味の人だけ。昔の暦の言い直しなので、旧暦のすぐ後ろ）
    (t.etoParts && t.etoParts.length ? '<div data-sentence-eto style="' + sub + '">' + nw('干支でいうと、') +
      t.etoParts.map(function(x, i) { return nw(x[0] + _koyomiReadInline(x[1].name, x[1].reading, esc) + (i < t.etoParts.length - 1 ? '、' : '。')); }).join('') + '</div>' : '') +
    // ⑥の2 年の干支の2つの数え方（v0.100.53〜54：1月1日〜立春の前日だけ。暦の干支と年賀状の干支がずれて見える間）
    (t.nenga ? '<div data-sentence-nenga style="' + sub + '">' + nw('年の干支の替わり目は、2つ。') + '<br>' +
      nw(_koyomiReadInline('新暦', 'しんれき', esc) + 'でいうと、1月1日から。') + nw('今年は' + _koyomiReadInline(t.nenga.eto.name, t.nenga.eto.reading, esc) + '。') + '<br>' +
      nw(_koyomiReadInline('節切り', 'せつぎり', esc) + 'でいうと、' + _koyomiReadInline('立春', 'りっしゅん', esc) + 'から。') +
      (t.nenga.risshun && t.nenga.left > 0 ? nw('暦の上で' + _koyomiReadInline(t.nenga.eto.name, t.nenga.eto.reading, esc) + 'になるのは' + esc(t.nenga.risshun) + '、') + nw('あと' + t.nenga.left + '日。') : '') + '</div>' : '') +
    // ⑦ そして今は、◯の刻。（締め）
    (t.koku ? '<div data-sentence-koku style="' + sub + 'margin-top:4px;">' + nw('そして今は、') + (t.nowText ? '<span data-sentence-now>' + _koyomiNowPhraseHtml(t.nowText, esc, nw) + '</span>' : '') + nw((t.abroad ? '日本の' : '') + _koyomiReadInline(t.kokuHow || '不定時法', t.kokuHow === '定時法' ? 'ていじほう' : 'ふていじほう', esc) + 'でいうと、') + nw(_koyomiReadInline(t.koku.name, t.koku.reading, esc) + 'の刻。') + (t.kokuRange ? nw((t.abroad ? '日本の' : '今日の') + esc(t.koku.name) + 'の刻は、') + (t.abroad ? nw('現地時間で') : '') + nw(esc(t.kokuRange) + '。') : '') + '</div>' :
      // v0.76.31: 超こってりでない人にも、開いた瞬間の時刻だけは締めに出す
      (t.nowText ? '<div data-sentence-nowline style="' + sub + 'margin-top:4px;">' + nw('そして今は、') + '<span data-sentence-now>' + _koyomiNowPhraseHtml(t.nowText, esc, nw) + '</span>' + '</div>' : '')) +   // v0.76.23
    '<div data-sentence-closing style="' + sub + 'margin-top:6px;">' + esc(KOYOMI_SPEECH_CLOSING) + '</div>' +   // v0.100.61: 締めの言葉
    // v0.100.70: 下＝読んだ後に使うもの（分かち合う）
    '<div data-kz-share-row style="margin-top:12px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
      '<button type="button" data-kz="sentence-image" style="padding:9px 16px;border:1px solid currentColor;border-radius:999px;background:rgba(255,255,255,0.6);color:inherit;font-size:0.9em;font-weight:700;cursor:pointer;">📤 画像でシェア</button>' +
      '<button type="button" data-kz="sentence-x" style="padding:9px 16px;border:1px solid currentColor;border-radius:999px;background:rgba(255,255,255,0.6);color:inherit;font-size:0.9em;font-weight:700;cursor:pointer;">𝕏 で投稿</button>' +
    '</div>' +
  '</div>';
}

function bindKoyomiTodaySentence(topEl, v, order, opt) {
  opt = opt || {};
  var _sp = topEl.querySelector('[data-kz="speak"]');
  var _box = (_sp && _sp.closest && _sp.closest('[data-today-sentence]')) || topEl;
  var _parts = null; try { _parts = JSON.parse(_sp && _sp.getAttribute('data-speech-parts') || 'null'); } catch (e) {}
  if (_sp) _sp.onclick = function() {   // v0.99.566: ボタンに準備中・止めるを出す
    _koyomiReadFollow = true;   // v0.100.67: 読み始めは追いかける。指で動かしたら止める
    // v0.100.68: こよみるの声の道では、1文ずつ字の上を追う（追えた行は、行ごとの塗りを外す）。追えない道は行ごとに塗り、読み終えた行から星
    var _pst = { key: '', sents: [], spoken: 0, done: 0 }, _ptrOn = false;
    var _spokenOf = function(k) { var t = ''; (_parts || []).forEach(function(x) { if (x[0] === k) t = x[1]; }); return (String(t).match(/[。！？!?]/g) || []).length; };
    speakKoyomiText(_sp.getAttribute('data-speech'), _sp, { onDone: opt.onDone, mp3: opt.mp3, parts: _parts,
      onLine: function(k) { koyomiReadHighlight(_box, k, { star: !_ptrOn }); _ptrOn = false; },
      onChunk: function(k, txt, au) {
        if (_pst.key !== k) _pst.spoken = _spokenOf(k);
        _ptrOn = koyomiReadPointer(_box, k, txt, au, _pst);
        if (_ptrOn) _box.querySelectorAll('[data-reading]').forEach(function(x) { x.removeAttribute('data-reading'); });
        else if (k) koyomiReadHighlight(_box, k);
      } });
  };
  if (_sp && !window._koyomiReadFollowBound) {
    window._koyomiReadFollowBound = true;
    var _stopFollow = function(e) { try { if (e && e.target && e.target.closest && e.target.closest('[data-kz]')) return; } catch (x) {} _koyomiReadFollow = false; };   // ボタンやつまみに触れたときは追いかけをやめない
    ['touchstart', 'wheel'].forEach(function(ev) { document.addEventListener(ev, _stopFollow, { passive: true, capture: true }); });
  }
  // v0.100.67: 読む速さのつまみ。数字はすぐ変わる。読んでいる途中でも止めずに新しい速さ
  var _rt = topEl.querySelector('[data-kz="rate"]'), _rn = topEl.querySelector('[data-kz-rate-num]');
  if (_rt) {
    _rt.value = koyomiSpeechRate().toFixed(1); if (_rn) _rn.textContent = koyomiSpeechRate().toFixed(1) + '倍';
    var _chip = topEl.querySelector('[data-kz-rate-chip]');
    _rt.oninput = function() { var r = _koyomiSpeechRateClamp(_rt.value); if (_rn) _rn.textContent = r.toFixed(1) + '倍'; if (_chip) _chip.textContent = r.toFixed(1) + '倍'; topEl.querySelectorAll('[data-kz-len-sec]').forEach(function(x) { x.textContent = koyomiSpeechSecondsText(Number(x.getAttribute('data-sec1')) / r); }); try { koyomiVoice.setRate(r); if (_koyomiMp3) _koyomiMp3.playbackRate = r; } catch (e) {} _koyomiSpeechRatePage = r; };
    _rt.onchange = function() { koyomiSpeechRateSet(_rt.value); };
  }
  // v0.99.566: 声の表記（CC BY）。読み上げボタンのある箱の下に、畳んで置く
  if (_sp && _sp.closest && _sp.closest('[data-today-sentence]') && !topEl.querySelector('[data-voice-credit]')) {
    var _vc = document.createElement('details'); _vc.setAttribute('data-voice-credit', '');
    _vc.style.cssText = 'margin-top:8px;font-size:0.66em;opacity:0.7;text-align:left;line-height:1.6;';
    var _vs = document.createElement('summary'); _vs.textContent = '声について'; _vs.style.cssText = 'cursor:pointer;text-align:center;';
    var _vt = document.createElement('div'); _vt.textContent = KOYOMI_VOICE_CREDIT;
    _vc.appendChild(_vs); _vc.appendChild(_vt); _sp.closest('[data-today-sentence]').appendChild(_vc);
  }
  var _si = topEl.querySelector('[data-kz="sentence-image"]');   // v0.62.5
  if (_si) _si.onclick = function() { shareKoyomiCanvas(drawKoyomiTodayCanvas(v, koyomiOrderWithLen(order)), 'koyomiru-today.png', koyomiXCaption(v, order, opt.url)); };   // v0.63.7: 共有するときも、その日の文を添える（v0.100.68: 画像は選んでいる方の版）
  // v0.100.68: 短い版・全部版の切り替え。読んでいたら止め、箱だけ描き直してつなぎ直す
  topEl.querySelectorAll('[data-kz="len"]').forEach(function(_ln) { _ln.onclick = function() {
    if (_ln.getAttribute('aria-pressed') === 'true') return;   // v0.100.70: 選んでいる方のタブは何もしない
    koyomiSentenceLenSet(_ln.getAttribute('data-len'));
    koyomiReadStopAll();   // v0.100.69: 読んでいたら止め、線と塗りを消す
    var esc = opt.esc || function(x) { var d = document.createElement('div'); d.textContent = String(x == null ? '' : x); return d.innerHTML.split('"').join('&quot;'); };
    var box = _ln.closest('[data-today-sentence]'); if (!box) return;
    var holder = document.createElement('div'); holder.innerHTML = koyomiTodaySentenceHtml(v, koyomiOrderWithLen(order), esc);
    var nb = holder.firstElementChild; if (!nb) return;
    box.parentNode.replaceChild(nb, box);
    bindKoyomiTodaySentence(topEl, v, order, opt);
    try { if (nb.getBoundingClientRect().top < 0) nb.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {}
  }; });
  // v0.100.70: 速さは「1.0倍」を押すとつまみが開く（いつもは場所を取らない）
  var _rtg = topEl.querySelector('[data-kz="rate-toggle"]'), _rrow = topEl.querySelector('[data-kz-rate-row]');
  if (_rtg && _rrow) _rtg.onclick = function() { var open = _rrow.style.display === 'none'; _rrow.style.display = open ? 'flex' : 'none'; _rtg.setAttribute('aria-expanded', open ? 'true' : 'false'); };
  var _sx = topEl.querySelector('[data-kz="sentence-x"]');
  if (_sx) _sx.onclick = function() { postKoyomiTodayToX(v, order, opt.url); };
}

var KOYOMI_VOICE_BASE = '/voice/v1/';

var KOYOMI_VOICE_CAST = {
  usa: { name: 'うさっぴー', v: 'th', p: [1.0, 0, 0, 1, -2] },        // 明るい声そのまま（本人「すごいいい感じ」）
  ohi: { name: 'おひたん', v: 'th', p: [1.05, 1.5, 0, 1, -2] },       // 本人「そのまま採用」
  tsuki: { name: 'つきっぴー', v: 'th', p: [0.92, -2, 0, 1, -2] },    // 低め・ゆっくり
  fuji: { name: 'ふじたん', v: 'kh', p: [0.97, -1.5, 0, 1, 9] },      // 明るめの男性の声を少し低く
  hokyoku: { name: 'ほっきょくたん', v: 'kh', p: [1.02, 1.5, 0, 1, 9] }, // 明るめの男性の声を少し高く
  saku: { name: 'さくたん', v: 'th', p: [0.97, 0.5, 0.02, 1, -2] },   // まだ決めていない（案）
  shiira: { name: 'シーラたん', v: 'th', p: [1.08, 2.5, 0, 1.15, -2] } // v0.99.607 仮決め：おちゃめ・反応が良い→明るい声を少し高く・少し速く・抑揚を少し大きく
};

var KOYOMI_VOICE_CREDIT = '音声合成：Open JTalk・hts_engine API（Modified BSD License）／辞書：NAIST Japanese Dictionary（BSD）／声：HTS voice tohoku-f01（happy）© 2015 Intelligent Communication Network (Ito-Nose) Laboratory, Tohoku University, CC BY 4.0（https://creativecommons.org/licenses/by/4.0/）、HTS Voice "Takumi" © 2017-2018 Nagoya Institute of Technology, CC BY 3.0（https://creativecommons.org/licenses/by/3.0/）。高さ・速さ・音量は、こよみるでキャラごとに変えています。';

function koyomiVoiceWhoNow(d) { var h = (d || new Date()).getHours(); return (h >= 5 && h < 17) ? 'ohi' : 'tsuki'; }

function koyomiVoiceWav(chunks, sr) {
  var len = 0; chunks.forEach(function(c) { len += c.length; });
  var b = new ArrayBuffer(44 + len * 2), v = new DataView(b);
  var s = function(o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, len * 2, true);
  var o = 44; chunks.forEach(function(c) { new Int16Array(b, o, c.length).set(c); o += c.length * 2; });
  return new Blob([b], { type: 'audio/wav' });
}

var koyomiVoice = (function() {
  var st = { state: 'none', w: null, id: 0, jobs: {}, q: [], playing: false, au: null, got: 0, total: 0 };
  function supported() {
    try { return typeof Worker === 'function' && typeof WebAssembly === 'object' && typeof DecompressionStream === 'function' && typeof Blob === 'function' && typeof URL.createObjectURL === 'function' && typeof Audio === 'function'; }
    catch (e) { return false; }
  }
  function audio() {
    if (!st.au) { st.au = new Audio(); st.au.preload = 'auto'; st.au.onended = next; st.au.onerror = function() { failAll('play'); }; }
    return st.au;
  }
  // v0.100.67: 鳴らす速さ（音の高さはそのまま）。読んでいる途中で変えても、その場で新しい速さになる
  var rate = 1;
  function applyRate(a) { try { a.preservesPitch = true; a.webkitPreservesPitch = true; a.mozPreservesPitch = true; a.playbackRate = rate; a.defaultPlaybackRate = rate; } catch (e) {} }
  function setRate(r) { r = Number(r); if (!(r > 0)) r = 1; rate = r; if (st.au) applyRate(st.au); }
  // 押した瞬間に1回鳴らしておくと、あとから作った音も鳴らせる（iPhone）
  function unlock() {
    if (!supported()) return;
    try { navigator.audioSession && (navigator.audioSession.type = 'playback'); } catch (e) {}
    try { var a = audio(); if (st.playing) return; a.src = URL.createObjectURL(koyomiVoiceWav([new Int16Array(2400)], 48000)); var pr = a.play(); if (pr && pr.catch) pr.catch(function() {}); } catch (e) {}
  }
  function failAll(why) {
    var jobs = st.jobs; st.jobs = {}; st.q.forEach(function(x) { try { URL.revokeObjectURL(x.url); } catch (e) {} }); st.q = []; st.playing = false;
    if (why === 'init') { st.state = 'failed'; try { st.w && st.w.terminate(); } catch (e) {} st.w = null; }
    Object.keys(jobs).forEach(function(k) { var j = jobs[k]; if (j.onFail && !j.started) { try { j.onFail(); } catch (e) {} } else if (j.onEnd) { try { j.onEnd(); } catch (e) {} } });
  }
  function worker() {
    if (st.w) return st.w;
    st.w = new Worker(KOYOMI_VOICE_BASE + 'worker.js');
    st.state = 'loading';
    st.w.onmessage = function(e) {
      var m = e.data || {};
      if (m.t === 'prog') { st.got = m.got; st.total = m.total; Object.keys(st.jobs).forEach(function(k) { var j = st.jobs[k]; if (j.onProgress) try { j.onProgress(m.got / m.total); } catch (x) {} }); return; }
      if (m.t === 'ready') { st.state = 'ready'; return; }
      if (m.t === 'err') { if (st.state !== 'ready') failAll('init'); else if (m.id != null && st.jobs[m.id]) { var j = st.jobs[m.id]; delete st.jobs[m.id]; if (j.onFail && !j.started) j.onFail(); } return; }
      if (m.t === 'pcm') {
        var job = st.jobs[m.id]; if (!job) return;
        if (m.pcm && m.pcm.length) st.q.push({ id: m.id, url: URL.createObjectURL(koyomiVoiceWav([m.pcm], m.sr)), last: m.last, i: m.i, txt: m.txt });   // v0.100.68: txt＝この音のもとの文（読んでいる所を追うため）
        else if (m.last) st.q.push({ id: m.id, url: '', last: true });
        if (!st.playing) next();
      }
    };
    st.w.onerror = function() { failAll('init'); };
    st.w.postMessage({ t: 'init' });
    return st.w;
  }
  function next() {
    var x = st.q.shift();
    if (!x) { st.playing = false; return; }
    var job = st.jobs[x.id];
    if (!job) { try { URL.revokeObjectURL(x.url); } catch (e) {} return next(); }
    if (!x.url) { delete st.jobs[x.id]; if (job.onDone) try { job.onDone(); } catch (e) {} if (job.onEnd) try { job.onEnd(); } catch (e) {} return next(); }   // v0.100.67: onDone は最後まで読んだときだけ
    st.playing = true; job.started = true;
    var a = audio(), prev = a.src;
    a.onended = function() { try { URL.revokeObjectURL(x.url); } catch (e) {} if (x.last) { delete st.jobs[x.id]; if (job.onDone) try { job.onDone(); } catch (e) {} if (job.onEnd) try { job.onEnd(); } catch (e) {} } next(); };
    a.src = x.url; applyRate(a);
    if (job.onPlay && !job.playCalled) { job.playCalled = true; try { job.onPlay(); } catch (e) {} }
    if (job.onChunk) { try { job.onChunk(x.txt, a, !!x.last); } catch (e) {} }   // v0.100.68: いま鳴らし始めた1文（と、その音）
    var pr = a.play();
    if (pr && pr.catch) pr.catch(function(err) {
      // 鳴らすのを止められた（押していないときに鳴らそうとした など）→ この読み上げはスマホの声へ
      st.playing = false; delete st.jobs[x.id]; job.started = false;
      if (job.onFail) try { job.onFail(); } catch (e) {}
    });
    if (prev && /^blob:/.test(prev)) { try { URL.revokeObjectURL(prev); } catch (e) {} }
  }
  // 読み上げる。使えるなら true（音は後から鳴る）、使えないなら false（呼ぶ側がスマホの声で読む）
  // o: { queue: 今の読み上げに続ける, onFail, onEnd（止めたときも）, onDone（最後まで読んだときだけ。v0.100.67）, onPlay, onProgress(0〜1) }
  function speak(text, who, o) {
    o = o || {};
    text = String(text || '').trim();
    if (!text || !supported() || st.state === 'failed') return false;
    var cast = KOYOMI_VOICE_CAST[who] || KOYOMI_VOICE_CAST.usa;
    if (!o.queue) stop();
    unlock();
    var w = worker(), id = ++st.id;
    st.jobs[id] = { onFail: o.onFail, onEnd: o.onEnd, onDone: o.onDone, onPlay: o.onPlay, onProgress: o.onProgress, onChunk: o.onChunk, started: false };
    if (st.state === 'loading' && st.total && o.onProgress) try { o.onProgress(st.got / st.total); } catch (e) {}
    w.postMessage({ t: 'speak', id: id, text: text, v: cast.v, p: cast.p });
    return true;
  }
  function stop() {
    Object.keys(st.jobs).forEach(function(k) { if (st.w) st.w.postMessage({ t: 'stop', id: +k }); });
    var jobs = st.jobs; st.jobs = {};
    st.q.forEach(function(x) { try { URL.revokeObjectURL(x.url); } catch (e) {} }); st.q = [];
    if (st.au) { try { st.au.pause(); } catch (e) {} }
    st.playing = false;
    Object.keys(jobs).forEach(function(k) { if (jobs[k].onEnd) try { jobs[k].onEnd(); } catch (e) {} });
  }
  function busy() { return Object.keys(st.jobs).length > 0; }
  // 先に準備だけ始める（過去問の読み上げをオンにしたとき）
  function prepare() { if (supported() && st.state !== 'failed') worker(); }
  // テスト用：最初の状態に戻す（作業場は閉じる）
  function _reset() { stop(); try { st.w && st.w.terminate(); } catch (e) {} st = { state: 'none', w: null, id: 0, jobs: {}, q: [], playing: false, au: null, got: 0, total: 0 }; }
  return { speak: speak, stop: stop, busy: busy, unlock: unlock, prepare: prepare, supported: supported, setRate: setRate, rate: function() { return rate; }, state: function() { return st.state; }, _reset: _reset };
})();

var _koyomiDeviceSpeakGen = 0;

var _koyomiMp3 = null;

function _koyomiPlayMp3(url, btn, label, onDone, onFail) {
  try {
    if (typeof Audio !== 'function' || !url) return false;
    if (_koyomiMp3) { try { _koyomiMp3.pause(); } catch (e) {} }
    var a = new Audio(url); _koyomiMp3 = a;
    try { a.preservesPitch = true; a.webkitPreservesPitch = true; a.playbackRate = koyomiSpeechRate(); a.defaultPlaybackRate = koyomiSpeechRate(); } catch (e) {}
    a.onended = function() { if (_koyomiMp3 === a) _koyomiMp3 = null; if (btn) btn.textContent = label; if (onDone) try { onDone(); } catch (e) {} };
    a.onerror = function() { if (_koyomiMp3 !== a) return; _koyomiMp3 = null; if (btn) btn.textContent = label; if (onFail) onFail(); };
    if (btn) btn.textContent = '■ 止める';
    var pr = a.play(); if (pr && pr.catch) pr.catch(function() { if (_koyomiMp3 !== a) return; _koyomiMp3 = null; if (btn) btn.textContent = label; if (onFail) onFail(); });
    return true;
  } catch (e) { return false; }
}

var KOYOMI_SPEECH_RATE_MIN = 0.6, KOYOMI_SPEECH_RATE_MAX = 1.3;

var _koyomiSpeechRatePage = 1.0;

function _koyomiSpeechRateClamp(r) { r = Math.round(Number(r) * 10) / 10; return isFinite(r) && r > 0 ? Math.min(KOYOMI_SPEECH_RATE_MAX, Math.max(KOYOMI_SPEECH_RATE_MIN, r)) : 1.0; }

function koyomiSpeechRate() {
  try { if (window._cloudIsLoggedIn && typeof allSettings !== 'undefined' && allSettings && allSettings.ui && allSettings.ui.speechRate != null) return _koyomiSpeechRateClamp(allSettings.ui.speechRate); } catch (e) {}
  return _koyomiSpeechRateClamp(_koyomiSpeechRatePage);
}

function koyomiSpeechRateSet(r) {
  r = _koyomiSpeechRateClamp(r);
  _koyomiSpeechRatePage = r;
  try {
    if (window._cloudIsLoggedIn && typeof allSettings !== 'undefined' && allSettings) {
      allSettings.ui = allSettings.ui || {};
      if (allSettings.ui.speechRate !== r) { allSettings.ui.speechRate = r; if (typeof saveAllSettings === 'function') saveAllSettings(); }
    }
  } catch (e) {}
  try { koyomiVoice.setRate(r); } catch (e) {}
  try { if (_koyomiMp3) _koyomiMp3.playbackRate = r; } catch (e) {}
  return r;
}

var _koyomiPtr = { raf: 0, root: null };

function _koyomiPtrCan() { try { return typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight === 'function' && typeof document.createRange === 'function'; } catch (e) { return false; } }

function _koyomiPtrStyle() {
  if (typeof document === 'undefined' || document.getElementById('koyomiPtrStyle')) return;
  var st = document.createElement('style'); st.id = 'koyomiPtrStyle';
  st.textContent = '::highlight(koyomi-read-sent){background-color:rgba(255,206,84,0.28);}::highlight(koyomi-read-ptr){background-color:rgba(255,190,40,0.75);}' +
    '.koyomi-star{position:fixed;pointer-events:none;z-index:2147483000;font-size:16px;line-height:1;color:#ffbf1f;text-shadow:0 0 6px rgba(255,200,60,0.9);animation:koyomiStar 0.9s ease-out forwards;will-change:transform,opacity;}' +
    '@keyframes koyomiStar{0%{transform:translate(0,0) scale(0.6);opacity:0;}20%{opacity:1;}100%{transform:translate(var(--sx,18px),var(--sy,-26px)) scale(1.1) rotate(40deg);opacity:0;}}';
  (document.head || document.documentElement).appendChild(st);
}

function koyomiReadStar(x, y) {
  try {
    if (!isFinite(x) || !isFinite(y)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    _koyomiPtrStyle();
    var el = document.createElement('span'); el.className = 'koyomi-star'; el.textContent = Math.random() < 0.5 ? '✦' : '★'; el.setAttribute('aria-hidden', 'true');
    el.style.left = Math.round(x - 8) + 'px'; el.style.top = Math.round(y - 12) + 'px';
    el.style.setProperty('--sx', Math.round(8 + Math.random() * 22) + 'px'); el.style.setProperty('--sy', Math.round(-18 - Math.random() * 20) + 'px');
    document.body.appendChild(el); setTimeout(function() { if (el.parentNode) el.remove(); }, 1000);
  } catch (e) {}
}

function _koyomiPtrSentences(els) {
  var chars = [];
  els.forEach(function(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('button,details')) continue;
      var yomi = !!(n.parentNode && n.parentNode.closest && n.parentNode.closest('[data-yomi]'));
      for (var i = 0; i < n.data.length; i++) chars.push({ node: n, off: i, ch: n.data[i], yomi: yomi, w: 0 });
    }
  });
  var isKanji = function(c) { return /[\u3400-\u9fff々〆]/.test(c); };
  for (var i = 0; i < chars.length; i++) {
    var c = chars[i];
    if (c.yomi) continue;
    if (/\s/.test(c.ch)) { c.w = 0; continue; }
    c.w = isKanji(c.ch) ? 2 : (/[0-9０-９]/.test(c.ch) ? 1.5 : 1);
  }
  // 振り仮名（data-yomi）の字数を、すぐ前の漢字のまとまりに分け合う
  for (var j = 0; j < chars.length; j++) {
    if (!chars[j].yomi || (j > 0 && chars[j - 1].yomi)) continue;
    var k = j, L = 0; while (k < chars.length && chars[k].yomi) { if (!/[（）()]/.test(chars[k].ch)) L++; k++; }
    var run = [], b = j - 1; while (b >= 0 && !chars[b].yomi && isKanji(chars[b].ch)) { run.unshift(chars[b]); b--; }
    run.forEach(function(x) { x.w = L / run.length; });
  }
  var out = [], cur = [];
  chars.forEach(function(c) { if (!cur.length && (/\s/.test(c.ch) || c.yomi)) return; cur.push(c); if (!c.yomi && /[。！？!?]/.test(c.ch)) { out.push(cur); cur = []; } });
  if (cur.some(function(c) { return c.w > 0; })) out.push(cur);
  return out;
}

function _koyomiPtrRange(list, upto) {
  var r = document.createRange(), a = list[0], z = list[Math.max(0, Math.min(list.length - 1, upto))];
  r.setStart(a.node, a.off); r.setEnd(z.node, z.off + 1); return r;
}

function _koyomiPtrRepaint(root) {
  try {
    var b = root && root.closest ? (root.closest('[data-today-sentence]') || root) : root; if (!b || !b.style) return;
    b.style.opacity = '0.999'; void b.offsetHeight;
    var back = function() { b.style.opacity = ''; };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(back); else back();
  } catch (e) {}
}

function _koyomiPtrStop() {
  if (_koyomiPtr.raf) { try { cancelAnimationFrame(_koyomiPtr.raf); } catch (e) {} _koyomiPtr.raf = 0; }
  var had = false;
  try { if (_koyomiPtrCan()) { had = CSS.highlights.has ? (CSS.highlights.has('koyomi-read-sent') || CSS.highlights.has('koyomi-read-ptr')) : true; CSS.highlights.delete('koyomi-read-sent'); CSS.highlights.delete('koyomi-read-ptr'); } } catch (e) {}
  if (had && _koyomiPtr.root) _koyomiPtrRepaint(_koyomiPtr.root);
  _koyomiPtr.list = null;
}

function koyomiReadStopAll() {
  try { if (_koyomiMp3) { _koyomiMp3.pause(); _koyomiMp3 = null; } } catch (e) {}
  try { koyomiVoice.stop(); } catch (e) {}
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); _koyomiDeviceSpeakGen++; } catch (e) {}
  _koyomiPtrStop();
  try { document.querySelectorAll('[data-reading]').forEach(function(x) { x.removeAttribute('data-reading'); }); } catch (e) {}
  try { document.querySelectorAll('[data-today-sentence] [data-kz="speak"]').forEach(function(b) { b.textContent = KOYOMI_KOE_WORDS.speak; }); } catch (e) {}
}

function koyomiReadPointer(root, key, txt, au, st) {
  _koyomiPtrStop();
  if (!root || !key || !txt || !au || !_koyomiPtrCan()) return false;
  _koyomiPtr.root = root;
  try {
    if (st.key !== key) {
      var sel = { kyureki: '[data-sentence-kyureki],[data-sentence-kyunewyear]', koku: '[data-sentence-koku],[data-sentence-nowline]' }[key] || '[data-sentence-' + key + ']';
      st.key = key; st.sents = _koyomiPtrSentences(Array.prototype.slice.call(root.querySelectorAll(sel))); st.done = 0; st.open = false;
    }
    var idx = st.done, endsSentence = /[。！？!?]\s*$/.test(txt), splitSent = !endsSentence || !!st.open;
    st.open = !endsSentence;   // 長い文を、で分けて読むとき（その文の中の時刻は分からないので、文を塗るだけにする）
    if (endsSentence) st.done++;
    if (st.sents.length !== st.spoken || idx >= st.sents.length) return false;   // 画面の文と読みの文の数が合わない → 追わない（ずれた光は出さない）
    var list = st.sents[idx], total = 0; list.forEach(function(c) { total += c.w; });
    if (!(total > 0)) return false;
    _koyomiPtr.list = list;
    _koyomiPtrStyle();
    CSS.highlights.set('koyomi-read-sent', new Highlight(_koyomiPtrRange(list, list.length - 1)));
    if (splitSent) { if (endsSentence) { try { var re = _koyomiPtrRange(list, list.length - 1).getBoundingClientRect(); setTimeout(function() { koyomiReadStar(re.right, re.top + re.height / 2); }, Math.max(0, (au.duration || 0) * 1000 / (au.playbackRate || 1) - 150)); } catch (e) {} } return true; }
    // 見えなければ見える所へ（指で動かしたら追いかけない）
    if (_koyomiReadFollow) { try { var rr = _koyomiPtrRange(list, 0).getBoundingClientRect(), h = window.innerHeight || document.documentElement.clientHeight; if (rr.top < 40 || rr.bottom > h - 40) list[0].node.parentNode.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }
    var lastStarAt = -1, commas = [];
    var acc = 0; list.forEach(function(c, i) { acc += c.w; if (!c.yomi && /[、。！？]/.test(c.ch)) commas.push({ i: i, at: acc / total }); });
    var tick = function() {
      var dur = au.duration, p = (dur && isFinite(dur) && dur > 0) ? Math.min(1, au.currentTime / dur) : 0;
      // 時間の進み p を、字の重みの合計で割り振る
      var goal = p * total, s = 0, upto = 0;
      for (var i = 0; i < list.length; i++) { s += list[i].w; upto = i; if (s >= goal) break; }
      try { CSS.highlights.set('koyomi-read-ptr', new Highlight(_koyomiPtrRange(list, upto))); } catch (e) {}
      // 区切り（、。）を読み終えたら、その字のあたりから星を1つ
      commas.forEach(function(c) {
        if (c.i > lastStarAt && p >= c.at - 0.001 && p > 0) { lastStarAt = c.i; try { var b = _koyomiPtrRange(list, c.i); b.setStart(list[c.i].node, list[c.i].off); var rc = b.getBoundingClientRect(); koyomiReadStar(rc.right, rc.top + rc.height / 2); } catch (e) {} }
      });
      if (!au.paused && !au.ended && p < 1) _koyomiPtr.raf = requestAnimationFrame(tick); else _koyomiPtr.raf = 0;
    };
    _koyomiPtr.raf = requestAnimationFrame(tick);
    return true;
  } catch (e) { _koyomiPtrStop(); return false; }
}

function koyomiReadPointerFinish() {
  try {
    if (_koyomiPtr.raf) { cancelAnimationFrame(_koyomiPtr.raf); _koyomiPtr.raf = 0; }
    if (_koyomiPtrCan() && _koyomiPtr.list && _koyomiPtr.list.length && CSS.highlights.has && CSS.highlights.has('koyomi-read-ptr')) CSS.highlights.set('koyomi-read-ptr', new Highlight(_koyomiPtrRange(_koyomiPtr.list, _koyomiPtr.list.length - 1)));
  } catch (e) {}
}

var _koyomiReadFollow = true;

function _koyomiReadStyle() {
  if (typeof document === 'undefined' || document.getElementById('koyomiReadingStyle')) return;
  var st = document.createElement('style'); st.id = 'koyomiReadingStyle';
  st.textContent = '[data-reading]{background:rgba(255,206,84,0.42);border-radius:10px;box-shadow:0 0 0 4px rgba(255,206,84,0.42);transition:background .2s,box-shadow .2s;}';
  (document.head || document.documentElement).appendChild(st);
}

function koyomiReadHighlight(root, key, opt) {
  if (!root) return;
  opt = opt || {};
  var prev = root.querySelectorAll('[data-reading]');
  // v0.100.68: 文の中を追えない道（スマホの声など）では、行を読み終えたときに星を1つ
  if (opt.star && prev.length) { try { var pr = prev[prev.length - 1].getBoundingClientRect(); koyomiReadStar(pr.left + pr.width / 2, pr.bottom - 10); } catch (e) {} }
  prev.forEach(function(x) { x.removeAttribute('data-reading'); });
  if (!key) { _koyomiPtr.root = _koyomiPtr.root || root; _koyomiPtrStop(); if (prev.length) _koyomiPtrRepaint(root); return; }
  var sel = { kyureki: '[data-sentence-kyureki],[data-sentence-kyunewyear]', koku: '[data-sentence-koku],[data-sentence-nowline]' }[key] || '[data-sentence-' + key + ']';
  var els = root.querySelectorAll(sel); if (!els.length) return;
  _koyomiReadStyle();
  els.forEach(function(x) { x.setAttribute('data-reading', ''); });
  if (_koyomiReadFollow) {
    try {
      var r = els[0].getBoundingClientRect(), h = window.innerHeight || document.documentElement.clientHeight;
      if (r.top < 0 || r.bottom > h) els[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (e) {}
  }
}

function speakKoyomiText(text, btn, opt) {
  opt = opt || {};
  var label = KOYOMI_KOE_WORDS.speak;
  var setBtn = function(s) { if (btn) btn.textContent = s; };
  var line = function(k) { if (opt.onLine) try { opt.onLine(k); } catch (e) {} };
  var parts = (Array.isArray(opt.parts) && opt.parts.length) ? opt.parts.filter(function(x) { return x && x[1]; }) : [['', text]];
  var rate = koyomiSpeechRate();
  var device = function() {
    try {
      if (!('speechSynthesis' in window)) return false;
      var gen = ++_koyomiDeviceSpeakGen;
      window.speechSynthesis.cancel();
      parts.forEach(function(x, i) {
        var u = new SpeechSynthesisUtterance(String(x[1]));
        u.lang = 'ja-JP'; u.rate = 0.9 * rate;
        u.onstart = function() { if (gen === _koyomiDeviceSpeakGen && x[0]) line(x[0]); };
        if (i === parts.length - 1) u.onend = function() { if (gen === _koyomiDeviceSpeakGen) { _koyomiDeviceSpeakGen++; line(null); if (opt.onDone) try { opt.onDone(); } catch (e) {} } };
        window.speechSynthesis.speak(u);
      });
      return true;
    } catch (e) { return false; }
  };
  var mp3 = function() { line(null); return !!(opt.mp3 && _koyomiPlayMp3(opt.mp3, btn, label, opt.onDone, device)); };   // 音声ファイルは文ごとの時刻が分からないので光らせない
  var failed = false;
  var fallback = function() { if (failed) return; failed = true; koyomiVoice.stop(); setBtn(label); line(null); if (!mp3()) device(); };
  if (_koyomiMp3) { try { _koyomiMp3.pause(); } catch (e) {} _koyomiMp3 = null; setBtn(label); return true; }
  if (koyomiVoice.busy()) { koyomiVoice.stop(); setBtn(label); line(null); return true; }
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); _koyomiDeviceSpeakGen++; } catch (e) {}
  koyomiVoice.setRate(rate);
  var who = koyomiVoiceWhoNow(), ok = true, natural = false;
  for (var i = 0; i < parts.length && ok; i++) {
    (function(x, last) {
      ok = koyomiVoice.speak(x[1], who, {
        queue: i > 0,
        onProgress: function(r) { if (!failed) setBtn('🔊 声を準備中 ' + Math.min(99, Math.round(r * 100)) + '%'); },
        onPlay: function() { if (!failed) { setBtn('■ 止める'); if (x[0]) line(x[0]); } },
        onChunk: function(txt, au, lastChunk) { if (!failed && opt.onChunk) opt.onChunk(x[0], txt, au, lastChunk); },
        onEnd: last ? function() { if (failed) return; setBtn(label); if (natural) { natural = false; koyomiReadPointerFinish(); setTimeout(function() { if (!koyomiVoice.busy()) line(null); }, 400); } else line(null); } : null,   // v0.100.69: 最後まで読んだら、線を文の終わりまで進めてから消す
        onDone: last ? function() { natural = true; if (opt.onDone) opt.onDone(); } : null,
        onFail: fallback
      });
    })(parts[i], i === parts.length - 1);
  }
  if (ok) { if (koyomiVoice.state() === 'loading' && !failed) setBtn('🔊 声を準備中…'); return true; }
  koyomiVoice.stop(); failed = true;
  if (mp3()) return true;
  return device();
}

function shareKoyomiCanvas(cv, fileName, text) {
  try {
    cv.toBlob(function(blob) {
      if (!blob) return;
      var file = null;
      try { file = new File([blob], fileName, { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], text: text }).catch(function() {});
        return;
      }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function() { URL.revokeObjectURL(a.href); }, 4000);
      if (typeof showToast === 'function') showToast('🖼 画像を保存しました。Xなどに上げてみてください', { type: 'ok' });
    }, 'image/png');
  } catch (e) {}
}

function koyomiXCaption(v, order, url) {   // v0.100.67: url＝最後の行のアドレス（v0.100.75: 何も渡さなければ、今日の暦のページのその日 koyomiKyouPageUrl）
  order = order || getKoyomiOrder();
  var lines = [KOYOMI_KOE_WORDS.concept], tags = [];   // v0.76.24: 見出しと同じ一文   // v0.71.6: 見出しにそろえ、ですます調をやめる
  var today = [];
  if (v.sekki) { today.push(v.sekki + (v.sekkiDay === 1 ? 'に入りました' : 'の' + v.sekkiDay + '日目')); tags.push(v.sekki); }
  if (v.kou) today.push(v.kou + (v.kouTotal && v.kouDay === v.kouTotal ? 'の最後の日' : (v.kouDay === 1 ? 'のはじまりの日' : 'の' + v.kouDay + '日目')));
  var mn = '';
  if (order.moon !== 'none') { var mdx = koyomiMoonOfDay(v.date || new Date()); if (mdx) { mn = mdx.name; tags.push(mn); } }   // v0.63.9: 旧暦の日の呼び名
  var pmx = (order.moon !== 'none') ? koyomiMoonPhaseMoment(v.date || new Date()) : null;
  // v0.76.35: ハッシュタグは「節気・月・こよみる」の3つにそろえる（新月・満月などの名前は本文にだけ）
  if (today.length || mn) lines.push(today.join('、') + (today.length ? '。' : '') + (mn ? '今日の月は' + mn + '。' : '') + (pmx ? '今日の' + _koyomiTimeJaAP(pmx.time) + 'が、' + pmx.name + '。' : ''));
  if (order.kyureki !== 'none' && typeof koyomiLunarDate === 'function') {
    var lu = koyomiLunarDate(v.date || new Date(), 9);
    if (lu) lines.push('今日は、旧暦' + (lu.leap ? '閏' : '') + lu.month + '月' + lu.day + '日。');
  }
  try {
    (koyomiCalendarCards(v, order) || []).forEach(function(c) {
      var name = String(c.title || '').split('・')[0];
      if (name && lines.join('').indexOf(c.title) === -1) { lines.push('今日は、' + c.title + '。'); }   // v0.76.35: 行事は本文にだけ（ハッシュタグは3つ）   // v0.63.9: 月の名前と行事の名前が同じ十五夜でも、行事の文は出す
    });
  } catch (e) {}
  // v0.76.34: 安全のための見直し（くわしい経緯は運営の手元の記録にある）
  var _np = koyomiNowPhrase(v.date || new Date()), _abroad = /^現地時間/.test(_np);
  if (_np) lines.push('そして今は、' + (_abroad ? _np.replace('、日本時間', '（日本時間') + '）' : _np) + '。');
  // v0.64.1: 【権威】2026-10-28、「こよみるで1枚で作れます、は野暮。試しに作ってみてください、という感じ」との指示
  lines.push('こだわりたい、一回きりの今日がある。');   // v0.70.7: 看板の言葉
  // v0.76.35: 【権威】2026-11-10「B：海外だけ『あなたの今日の1枚も…』を外す」。海外は時刻の行が長いので、この一行を外してタグ3つを残す
  if (!_abroad) lines.push('あなたの今日の1枚も、作ってみよう。');
  lines.push('🔊 声といっしょに読む → ' + (url || koyomiKyouPageUrl(v)));   // v0.100.75: koyomiru.com だけの行をやめ、今日の暦のページ（その日）へ
  // v0.76.35: 【権威】2026-11-10「C：ハッシュタグは節気・月・こよみるの3つにそろえる」。日本も海外も同じ。いつも同じ長さで、削れ方が日によって変わらない
  tags.push('こよみる');
  var seen = {};
  tags = tags.filter(function(x) { x = String(x).replace(/\s/g, ''); if (!x || seen[x]) return false; seen[x] = 1; return true; });
  var _cap = function() { return lines.join('\n') + '\n' + tags.map(function(x) { return '#' + x.replace(/\s/g, ''); }).join(' '); };
  // v0.76.35: 行事の日など本文が長くてあふれたら、まず「あなたの今日の1枚も…」を外す（海外と同じ考え方）。それでも足りなければタグを減らす
  if (koyomiXWeight(_cap()) > 280) { var _inv = lines.indexOf('あなたの今日の1枚も、作ってみよう。'); if (_inv !== -1) lines.splice(_inv, 1); }
  // v0.76.34: どんな組み合わせでも X の上限（280）を超えないよう、超えたら後ろのハッシュタグから外す（#こよみる は残す）
  // v0.100.75: それでもあふれたら、ハッシュタグより先に看板の一行を外す（今日の暦のページへの行を入れたので。タグは見つけてもらう入口）
  if (koyomiXWeight(_cap()) > 280) { var _kb = lines.indexOf('こだわりたい、一回きりの今日がある。'); if (_kb !== -1) lines.splice(_kb, 1); }
  while (koyomiXWeight(_cap()) > 280 && tags.length > 1) { var _ix = tags.length - 2; if (_ix < 0) break; tags.splice(_ix, 1); }
  return _cap();
}

function koyomiXWeight(text) {
  var w = 0;
  String(text || '').replace(/https?:\/\/\S+/g, function() { w += 23; return ''; }).replace(/(?:[a-z0-9-]+\.)+(?:com|jp|net|org)\b\S*/gi, function() { w += 23; return ''; })
    .split('').forEach(function(ch) { w += /[\u0000-\u10FF\u2000-\u200D\u2010-\u201F\u2032-\u2037]/.test(ch) ? 1 : 2; });
  return w;
}

function postKoyomiTodayToX(v, order, url) {
  var caption = koyomiXCaption(v, order, url);
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(caption).catch(function() {}); } catch (e) {}
  var cv = drawKoyomiTodayCanvas(v, order);
  try {
    cv.toBlob(function(blob) {
      if (!blob) return;
      var file = null;
      try { file = new File([blob], 'koyomiru-today.png', { type: 'image/png' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        navigator.share({ files: [file], text: caption }).catch(function() {});
        return;
      }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'koyomiru-today.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function() { URL.revokeObjectURL(a.href); }, 4000);
      try { window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(caption), '_blank', 'noopener'); } catch (e) {}
      if (typeof showToast === 'function') showToast('🖼 画像を保存しました。Xの投稿画面に文を入れたので、保存した画像を添えて投稿してください', { type: 'ok' });
    }, 'image/png');
  } catch (e) {}
}

function drawKoyomiTodayCanvas(v, order) {
  // v0.63.6: 【権威】2026-10-27、「声に出して、とあるが、逆に映えるかな？」との問いに、
  // 月の絵・今日の季節の色・文字の強弱・koyomiru.com の4つを足した（「はい」との指示）
  order = order || getKoyomiOrder();
  var t = koyomiTodaySentence(v, order);
  var d = v.date || new Date();
  var cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350;
  var g = cv.getContext('2d'), W = 1080, H = 1350, maxW = 880;
  // 背景：今日の七十二候の色
  var col = { from: '#fdf3e7', to: '#f6d9bd', text: '#7a3b1e' };
  try {
    var kk = getCurrentShichijuniKou(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12));
    if (kk && typeof getShichijuniKouColor === 'function') col = getShichijuniKouColor(kk.sekkiName, kk.kouOrder) || col;
  } catch (e) {}
  var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, col.from); bg.addColorStop(1, col.to);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  (function(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); })(60, 60, W - 120, H - 120, 48);
  var tc = col.text || '#7a3b1e';
  // 文字を、幅に合わせて分ける（少しだけはみ出す行は字を小さくして1行に。読点の後ろで折れやすく）
  var layout = function(text, px) {
    for (var sz = px; sz >= Math.round(px * 0.82); sz -= 2) {
      g.font = 'bold ' + sz + 'px sans-serif';
      if (g.measureText(text).width <= maxW) return { size: sz, lines: [text] };
    }
    g.font = 'bold ' + px + 'px sans-serif';
    var line = '', out = [];
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
      if (g.measureText(line + c).width > maxW && line) {
        var cut = Math.max(line.lastIndexOf('、'), line.lastIndexOf('。'));
        if (cut > line.length * 0.5 && cut < line.length - 1) { out.push(line.slice(0, cut + 1)); line = line.slice(cut + 1) + c; }
        else { out.push(line); line = c; }
      } else line += c;
    }
    if (line) out.push(line);
    return { size: px, lines: out };
  };
  // 文の強弱：日付がいちばん大きく、季節と月は中くらい、言い直し（西暦・旧暦・干支）は小さめ
  // 文が長いときは、先に文字を少し小さくし、月の絵はできるだけ大きく残す
  var makeBlocks = function(scale) {
    return t.lines.map(function(l, i) {
      var re = /^(西暦でいうと|和暦でいうと|旧暦でいうと|旧暦で|旧暦の1月は|干支でいうと|年の干支の替わり目は|新暦（しんれき）でいうと|節切り（せつぎり）でいうと|そして今は)/.test(l);
      var px = Math.round((i === 0 ? 60 : (re ? 34 : 40)) * scale);
      var lay = layout(l, px);
      return { lay: lay, lh: Math.round(lay.size * 1.45), gap: Math.round((i === 0 ? 34 : 16) * scale), alpha: re ? 0.8 : 1 };
    });
  };
  var heightOf = function(bl) { return bl.reduce(function(sum, b) { return sum + b.lay.lines.length * b.lh + b.gap; }, 0); };
  var headTop = 130, footH = 180, room = H - 40 - headTop - footH - (80 + 60 + 20 + 40);   // v0.100.75: 下にQRとアドレスの分   // v0.70.8: 上に店名と看板（80px）、下は koyomiru.com だけ
  var blocks = null, bodyH = 0, moonD = 230;
  [1, 0.94, 0.88, 0.82].some(function(sc) {
    blocks = makeBlocks(sc); bodyH = heightOf(blocks);
    if (bodyH + 230 <= room) { moonD = 230; return true; }
    if (bodyH + 180 <= room) { moonD = Math.min(230, room - bodyH); return true; }
    return false;
  });
  if (bodyH + moonD > room) moonD = Math.max(120, room - bodyH);
  var headH = 80 + 60 + 20 + moonD + 40;
  var y = headTop + Math.max(0, ((H - footH - headTop) - (headH + bodyH)) / 2);
  g.textAlign = 'center'; g.fillStyle = tc;
  g.globalAlpha = 0.8; g.font = 'bold 26px sans-serif'; g.fillText('天然こよみ専門店　こよみる', W / 2, y + 26);
  g.font = '22px sans-serif'; g.fillText('こだわりたい、一回きりの今日がある。', W / 2, y + 60); g.globalAlpha = 1;
  y += 80;
  g.font = 'bold 36px sans-serif'; g.fillText(KOYOMI_KOE_WORDS.concept, W / 2, y + 42);   // v0.76.24
  y += 60 + 20;
  // 月の絵（季節の風だよりと同じ描き方を、丸く切り抜いて）
  try {
    var tmp = document.createElement('canvas'); tmp.id = '__koyomiImgMoon'; tmp.style.display = 'none'; document.body.appendChild(tmp);
    _drawMoonCanvas('__koyomiImgMoon', v.moonAge, (typeof _currentMoonTiltDeg === 'function') ? _currentMoonTiltDeg() : 0);
    g.save(); g.beginPath(); g.arc(W / 2, y + moonD / 2, moonD / 2, 0, Math.PI * 2); g.closePath(); g.clip();
    g.drawImage(tmp, W / 2 - moonD / 2, y, moonD, moonD); g.restore();
    tmp.remove();
  } catch (e) {}
  y += moonD + 40;
  blocks.forEach(function(b) {
    g.font = 'bold ' + b.lay.size + 'px sans-serif'; g.globalAlpha = b.alpha; g.fillStyle = tc;
    b.lay.lines.forEach(function(l) { y += b.lh; g.fillText(l, W / 2, y - Math.round(b.lh * 0.28)); });   // v0.100.61: 中央揃えに戻す（本人「中央揃えのがまし」）
    y += b.gap; g.globalAlpha = 1;
  });
  // 下：店の名前と入口
  g.globalAlpha = 0.75; g.fillStyle = tc;
  // v0.70.7: 【権威】2026-11-03、看板の言葉「こだわりたい、一回きりの今日がある。」を、外に出ていく画像にも
  // v0.70.8: 店名と看板は上に出したので、下は koyomiru.com だけ
  // v0.100.75: 【権威】2027-01-01 本人「（画像に）今日の暦のページに飛ばすリンクがない。致命的弱点」→ 下は今日の暦のページのアドレス（その日）と、小さなQRコード
  //   画像だけ転送されても、QRを読めばその日の暦をいっしょに読める。アドレスは koyomiKyouPageUrl の1か所
  var _url = koyomiKyouPageUrl(v), _qm = null;
  try { _qm = (typeof qrGenerateMatrix === 'function') ? qrGenerateMatrix(_url) : null; } catch (eQ) { _qm = null; }
  var _qs = 128, _qx = 150, _qy = H - 40 - 18 - _qs;
  if (_qm) {
    var _qn = _qm.length, _cell = _qs / (_qn + 4);
    g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(_qx, _qy, _qs, _qs); g.fillStyle = '#000';
    for (var _r = 0; _r < _qn; _r++) for (var _c = 0; _c < _qn; _c++) if (_qm[_r][_c]) g.fillRect(_qx + (_c + 2) * _cell, _qy + (_r + 2) * _cell, Math.ceil(_cell), Math.ceil(_cell));
    g.globalAlpha = 0.85; g.fillStyle = tc; g.textAlign = 'left';
    g.font = 'bold 34px sans-serif'; g.fillText('🔊 声といっしょに読む', _qx + _qs + 28, _qy + 52);
    g.font = 'bold 26px sans-serif'; g.fillText(_url.slice(_url.indexOf(':') + 3), _qx + _qs + 28, _qy + 100);
    g.textAlign = 'center';
  } else {
    g.font = 'bold 30px sans-serif'; g.fillText(_url.slice(_url.indexOf(':') + 3), W / 2, H - 70);
  }
  g.globalAlpha = 1;
  return cv;
}

function _naojGetNearestNewMoon(ts) {
  // v0.63.8: 表ではなく計算で、ts より前の、いちばん近い新月の時刻（ミリ秒）を返す。期限なし
  var jd = ts / 86400000 + 2440587.5;
  var k = Math.floor((jd - 2451550.09766) / 29.530588861) + 1;
  for (var i = 0; i < 4; i++, k--) {
    var ut = _rkNewMoonJD(k) - _koyomiDeltaTDays(2000 + k / 12.3685);
    if (ut <= jd) return Math.round((ut - 2440587.5) * 86400000);
  }
  return null;
}

var ROKUYO_NAMES = ['大安','赤口','先勝','友引','先負','仏滅'];

function _rkNewMoonJD(k) {
  var T = k / 1236.85;
  var jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.000000150 * T * T * T;
  var E = 1 - 0.002516 * T - 0.0000074 * T * T;
  var rad = Math.PI / 180;
  var M  = (2.5534 + 29.10535670 * k - 0.0000014 * T * T) * rad;
  var Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * rad;
  var F  = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * rad;
  var O  = (124.7746 - 1.56375588 * k + 0.0020672 * T * T) * rad;
  var c = -0.40720 * Math.sin(Mp) + 0.17241 * E * Math.sin(M) + 0.01608 * Math.sin(2 * Mp)
    + 0.01039 * Math.sin(2 * F) + 0.00739 * E * Math.sin(Mp - M) - 0.00514 * E * Math.sin(Mp + M)
    + 0.00208 * E * E * Math.sin(2 * M) - 0.00111 * Math.sin(Mp - 2 * F) - 0.00057 * Math.sin(Mp + 2 * F)
    + 0.00056 * E * Math.sin(2 * Mp + M) - 0.00042 * Math.sin(3 * Mp) + 0.00042 * E * Math.sin(M + 2 * F)
    + 0.00038 * E * Math.sin(M - 2 * F) - 0.00024 * E * Math.sin(2 * Mp - M) - 0.00017 * Math.sin(O)
    - 0.00007 * Math.sin(Mp + 2 * M);
  return jde + c;
}

function _rkToJD(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  var a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
}

function _rkSunLon(jd) {
  var T = (jd - 2451545.0) / 36525;
  var L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * Math.PI / 180;
  var C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
        + 0.000289 * Math.sin(3 * M);
  return ((L + C) % 360 + 360) % 360;
}

function _koyomiDeltaTDays(y) {
  var t = y - 2000;   // NASA の近似式（2005〜2050年）。範囲外も大きくは外れない
  return (62.92 + 0.32217 * t + 0.005589 * t * t) / 86400;
}

function _koyomiSunApparentLon(jdUT) {
  var jd = jdUT + _koyomiDeltaTDays(2000 + (jdUT - 2451545.0) / 365.25);
  var T = (jd - 2451545.0) / 36525;
  var om = (125.04 - 1934.136 * T) * Math.PI / 180;
  return (((_rkSunLon(jd) - 0.00569 - 0.00478 * Math.sin(om)) % 360) + 360) % 360;
}

function _koyomiDayNum(y, m, d) { return Math.floor(_rkToJD(y, m, d) + 0.5); }

function _koyomiNewMoonDay(k, tz) {
  var jdUT = _rkNewMoonJD(k) - _koyomiDeltaTDays(2000 + k / 12.3685);
  return Math.floor(jdUT + tz / 24 + 0.5);
}

function _koyomiSunLonAtDayStart(dayNum, tz) { return _koyomiSunApparentLon(dayNum - 0.5 - tz / 24); }

function _koyomiWinterSolsticeDay(y, tz) {
  var jd = _rkToJD(y, 12, 21);
  for (var i = 0; i < 8; i++) {
    var diff = ((270 - _koyomiSunApparentLon(jd) + 540) % 360) - 180;
    jd += diff / 0.98564736;
  }
  return Math.floor(jd + tz / 24 + 0.5);
}

function _koyomiMonth11K(y, tz) {
  var ws = _koyomiWinterSolsticeDay(y, tz);
  var k = Math.round((_rkToJD(y, 12, 21) - 2451550.09766) / 29.530588861);
  while (_koyomiNewMoonDay(k, tz) > ws) k--;
  while (_koyomiNewMoonDay(k + 1, tz) <= ws) k++;
  return k;
}

var _koyomiLunarCache = {};

function koyomiLunarDate(dateOrStr, tz) {
  try {
    tz = (typeof tz === 'number') ? tz : 9;
    var dt = dateOrStr instanceof Date ? dateOrStr : new Date(String(dateOrStr || '').replace(/-/g, '/'));
    if (isNaN(dt.getTime())) return null;
    var y = dt.getFullYear(), m = dt.getMonth() + 1, d = dt.getDate();
    var key = tz + ':' + y + '-' + m + '-' + d;
    if (_koyomiLunarCache[key]) return _koyomiLunarCache[key];
    var D = _koyomiDayNum(y, m, d);
    var kA = _koyomiMonth11K(y - 1, tz), kB = _koyomiMonth11K(y, tz);
    if (D >= _koyomiNewMoonDay(kB, tz)) { kA = kB; kB = _koyomiMonth11K(y + 1, tz); }
    // 閏月：11月から次の11月までに月が13回あるとき、最初の「中気を含まない月」
    var leapK = -1;
    if (kB - kA === 13) {
      for (var j = kA + 1; j < kB; j++) {
        var a = Math.floor(_koyomiSunLonAtDayStart(_koyomiNewMoonDay(j, tz), tz) / 30);
        var b = Math.floor(_koyomiSunLonAtDayStart(_koyomiNewMoonDay(j + 1, tz), tz) / 30);
        if (a === b) { leapK = j; break; }
      }
    }
    // 11月から次の11月の前まで、月を順に並べる（閏月は前の月と同じ番号で、閏の印）
    var months = [], mo = 11;
    for (var kk = kA; kk < kB; kk++) {
      if (kk === kA) { months.push({ k: kk, month: 11, leap: false }); continue; }
      if (kk === leapK) months.push({ k: kk, month: mo, leap: true });
      else { mo = mo % 12 + 1; months.push({ k: kk, month: mo, leap: false }); }
    }
    var cur = months[0], first = null;
    months.forEach(function(e) {
      if (_koyomiNewMoonDay(e.k, tz) <= D) cur = e;
      if (!first && e.month === 1 && !e.leap) first = e;
    });
    var day = D - _koyomiNewMoonDay(cur.k, tz) + 1;
    var month = cur.month, leap = cur.leap;
    // 旧暦の年：1月が始まった日の西暦の年。11月・12月で、まだ1月が来ていなければ前の年
    var firstDay = first ? _koyomiNewMoonDay(first.k, tz) : null;
    var firstYear = firstDay != null ? new Date((firstDay - 2440587.5) * 86400000 + 43200000).getUTCFullYear() : y;
    var lunarYear = (first && cur.k >= first.k) ? firstYear : firstYear - 1;
    var r = { year: lunarYear, month: month, day: day, leap: leap };
    if (Object.keys(_koyomiLunarCache).length > 3000) _koyomiLunarCache = {};   // 長く開いていても大きくなりすぎないように
    _koyomiLunarCache[key] = r;
    return r;
  } catch (e) { return null; }
}

var _WAREKI_ERAS = [
  { name: '令和', y: 2019, m: 5, d: 1 },
  { name: '平成', y: 1989, m: 1, d: 8 },
  { name: '昭和', y: 1926, m: 12, d: 25 },
  { name: '大正', y: 1912, m: 7, d: 30 },
  { name: '明治', y: 1868, m: 1, d: 25 }
];

var _koyomiEraIntl = null;

function _koyomiEraFromIntl(y, m, d) {
  try {
    if (y < 1873 || typeof Intl === 'undefined' || !Intl.DateTimeFormat) return null;   // 今の暦（明治6年）より前は表で
    if (_koyomiEraIntl === null) {
      _koyomiEraIntl = false;
      var f = new Intl.DateTimeFormat('ja-JP-u-ca-japanese', { era: 'long', year: 'numeric', timeZone: 'Asia/Tokyo' });
      if (f.resolvedOptions && f.resolvedOptions().calendar === 'japanese' && f.formatToParts) _koyomiEraIntl = f;
    }
    if (!_koyomiEraIntl) return null;
    var parts = _koyomiEraIntl.formatToParts(new Date(Date.UTC(y, m - 1, d, 3))), era = '', yr = '';
    parts.forEach(function(p) { if (p.type === 'era') era = p.value; else if (p.type === 'year') yr = p.value; });
    var n = yr === '元' ? 1 : parseInt(yr, 10);
    if (!/^[\u4e00-\u9fff]{1,4}$/.test(era) || !(n >= 1 && n < 200)) return null;   // 和暦として読めないときは表へ
    return { name: era, year: n, startYear: y - n + 1, src: 'intl' };
  } catch (e) { return null; }
}

function koyomiEraOf(y, m, d) {
  var r = _koyomiEraFromIntl(y, m, d);
  if (r) return r;
  for (var i = 0; i < _WAREKI_ERAS.length; i++) {
    var e = _WAREKI_ERAS[i];
    if (y > e.y || (y === e.y && (m > e.m || (m === e.m && d >= e.d)))) return { name: e.name, year: y - e.y + 1, startYear: e.y, src: 'table' };
  }
  return null;
}

function _toWareki(y, m, d) {
  var e = koyomiEraOf(y, m, d);
  return e ? e.name + (e.year === 1 ? '元' : e.year) + '年' : null;
}

function _toKoki(y) {
  return '皇紀' + (y + 660) + '年';
}

function _toButsureki(y) {
  return '仏暦' + (y + 543) + '年';
}

function _toMinkoku(y) {
  if (y < 1912) return null;
  return '民国' + (y - 1911) + '年';
}

function _gregorianToJDN(y, m, d) {
  var a = Math.floor((14 - m) / 12);
  var y2 = y + 4800 - a;
  var m2 = m + 12 * a - 3;
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}

var _HIJRI_EPOCH_JDN = _gregorianToJDN(622, 7, 18);

var _HIJRI_LEAP_SET = { 2: 1, 5: 1, 7: 1, 10: 1, 13: 1, 16: 1, 18: 1, 21: 1, 24: 1, 26: 1, 29: 1 };

var _HIJRI_MONTHS = ['ムハッラム', 'サファル', 'ラビー・ウル・アウワル', 'ラビー・ウッ・サーニー',
  'ジュマーダ・ル・ウーラー', 'ジュマーダ・ッ・サーニヤ', 'ラジャブ', 'シャアバーン',
  'ラマダーン', 'シャウワール', 'ズー・ルカイダ', 'ズー・ルヒッジャ'];

function _hijriIsLeap(y) {
  var pos = ((y - 1) % 30 + 30) % 30 + 1;
  return !!_HIJRI_LEAP_SET[pos];
}

function _hijriYearStartJDN(y) {
  return (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + _HIJRI_EPOCH_JDN;
}

function _toHijri(y, m, d) {
  try {
    var jdn = _gregorianToJDN(y, m, d);
    var yEst = Math.floor((jdn - _HIJRI_EPOCH_JDN) / 354.36666667) + 1;
    while (_hijriYearStartJDN(yEst) > jdn) yEst--;
    while (_hijriYearStartJDN(yEst + 1) <= jdn) yEst++;
    var dayOfYear = jdn - _hijriYearStartJDN(yEst) + 1;
    var leap = _hijriIsLeap(yEst);
    var hm = 1;
    while (true) {
      var len = (hm === 12) ? (leap ? 30 : 29) : ((hm % 2 === 1) ? 30 : 29);
      if (dayOfYear <= len) break;
      dayOfYear -= len;
      hm++;
    }
    return { y: yEst, m: hm, d: dayOfYear, monthName: _HIJRI_MONTHS[hm - 1] };
  } catch (e) { return null; }
}

function _toHijriLabel(y, m, d) {
  var h = _toHijri(y, m, d);
  if (!h) return null;
  return 'ヒジュラ暦' + h.y + '年';
}

var _HEBREW_PARTS_PER_HOUR = 1080;

var _HEBREW_PARTS_PER_DAY = 24 * _HEBREW_PARTS_PER_HOUR;

var _HEBREW_MONTH_PARTS = 29 * _HEBREW_PARTS_PER_DAY + 12 * _HEBREW_PARTS_PER_HOUR + 793;

function _hebrewEmod(n, m) { return ((n % m) + m) % m; }

function _hebrewEdiv(n, m) { return Math.floor(n / m); }

function _hebrewLeapInCycle(pos) { return pos === 3 || pos === 6 || pos === 8 || pos === 11 || pos === 14 || pos === 17 || pos === 19; }

function _hebrewIsLeap(year) { return _hebrewEmod(7 * year + 1, 19) < 7; }

function _hebrewMonthsBeforeYear(year) {
  var y = year - 1;
  var cycles = _hebrewEdiv(y, 19);
  var remainder = _hebrewEmod(y, 19);
  var months = cycles * 235;   // 19年 = 12×19+7 = 235ヶ月
  for (var i = 0; i < remainder; i++) months += _hebrewLeapInCycle(i + 1) ? 13 : 12;
  return months;
}

function _hebrewMoladTishrei(year) {
  var monthsElapsed = _hebrewMonthsBeforeYear(year);
  var moladEpoch = _HEBREW_PARTS_PER_DAY + 5 * _HEBREW_PARTS_PER_HOUR + 204; // モラド・ベハラド
  return moladEpoch + monthsElapsed * _HEBREW_MONTH_PARTS;
}

function _hebrewRoshHashanaJDN(year) {
  var molad = _hebrewMoladTishrei(year);
  var day = _hebrewEdiv(molad, _HEBREW_PARTS_PER_DAY);
  var partsInDay = _hebrewEmod(molad, _HEBREW_PARTS_PER_DAY);
  var dow = _hebrewEmod(day, 7);
  var jdn = day + 347996;
  var postpone = 0;
  // 第1：ロー・アドゥ・ロシュ＝日・水・金には新年を置かない
  if (dow === 0 || dow === 3 || dow === 5) postpone = 1;
  // 第2：モラド・ザケン＝正午（18時）以降のモラドは古いとみなし、1日ずらす
  if (partsInDay >= 18 * _HEBREW_PARTS_PER_HOUR) {
    postpone = 1;
    var newDow = _hebrewEmod(dow + 1, 7);
    if (newDow === 0 || newDow === 3 || newDow === 5) postpone = 2;
  }
  // 第3：ガトラド＝平年で火曜9時204部以降なら木曜へ
  if (!_hebrewIsLeap(year) && dow === 2 && partsInDay >= 9 * _HEBREW_PARTS_PER_HOUR + 204) postpone = 2;
  // 第4：ベトゥトゥクパト＝閏年の翌年、月曜15時589部以降なら火曜へ
  if (_hebrewIsLeap(year - 1) && dow === 1 && partsInDay >= 15 * _HEBREW_PARTS_PER_HOUR + 589) postpone = 1;
  return jdn + postpone;
}

function _hebrewYearDays(year) { return _hebrewRoshHashanaJDN(year + 1) - _hebrewRoshHashanaJDN(year); }

var _HEBREW_COMMON_MONTHS = ['ティシュレー', 'ヘシュヴァン', 'キスレヴ', 'テヴェット', 'シェヴァット', 'アダル', 'ニサン', 'イヤル', 'シヴァン', 'タムズ', 'アヴ', 'エルル'];

var _HEBREW_LEAP_MONTHS = ['ティシュレー', 'ヘシュヴァン', 'キスレヴ', 'テヴェット', 'シェヴァット', 'アダル1', 'アダル2', 'ニサン', 'イヤル', 'シヴァン', 'タムズ', 'アヴ', 'エルル'];

function _hebrewMonthDays(year, name, yearLen) {
  switch (name) {
    case 'ティシュレー': return 30;
    case 'ヘシュヴァン': return (yearLen % 10 === 5) ? 30 : 29;   // 完全な年だけ30日
    case 'キスレヴ': return (yearLen % 10 === 3) ? 29 : 30;       // 不足の年だけ29日
    case 'テヴェット': return 29;
    case 'シェヴァット': return 30;
    case 'アダル': return 29;
    case 'アダル1': return 30;
    case 'アダル2': return 29;
    case 'ニサン': return 30;
    case 'イヤル': return 29;
    case 'シヴァン': return 30;
    case 'タムズ': return 29;
    case 'アヴ': return 30;
    case 'エルル': return 29;
  }
  return 29;
}

function _toHebrew(y, m, d) {
  try {
    var jdn = _gregorianToJDN(y, m, d);
    var yEst = Math.floor((jdn - 347996) / 365.25) + 1;
    while (_hebrewRoshHashanaJDN(yEst + 1) <= jdn) yEst++;
    while (_hebrewRoshHashanaJDN(yEst) > jdn) yEst--;
    var dayOfYear = jdn - _hebrewRoshHashanaJDN(yEst);
    var isLeap = _hebrewIsLeap(yEst);
    var months = isLeap ? _HEBREW_LEAP_MONTHS : _HEBREW_COMMON_MONTHS;
    var yearLen = _hebrewYearDays(yEst);
    var remaining = dayOfYear, monthIdx = 0;
    for (var i = 0; i < months.length; i++) {
      var md = _hebrewMonthDays(yEst, months[i], yearLen);
      if (remaining < md) { monthIdx = i; break; }
      remaining -= md;
      monthIdx = i;
    }
    return { y: yEst, m: monthIdx + 1, d: remaining + 1, monthName: months[monthIdx] };
  } catch (e) { return null; }
}

function _toHebrewLabel(y, m, d) {
  var h = _toHebrew(y, m, d);
  if (!h) return null;
  return 'ユダヤ暦' + h.y + '年';
}

function getRokuyo(dateOrStr) {
  // v0.62.0: 【権威】2026-10-26、旧暦の計算を作り直したときに分かった。前の計算は、3月21日を過ぎると
  // その年の12月の冬至を基準に月を数えていて、閏月のある年（13か月の年）だけ、月が1つずれていた
  // （2000〜2050年で1582日）。正しい旧暦（koyomiLunarDate・日本時間）から出す。閏月は、その月と同じ番号で数える
  try {
    var r = koyomiLunarDate(dateOrStr, 9);
    if (!r) return null;
    return ROKUYO_NAMES[(r.month + r.day) % 6];
  } catch (e) { return null; }
}

function calcMoonAgeNAOJ(date) {
  // v0.63.8: 新月を計算で出して数える（前は表で、2027年12月で切れ、そのあとは平均の周期で数える予備の計算だった）。
  // 今この瞬間の月齢（リアルタイム）。正午の月齢がほしい所は、呼ぶ側で正午の時刻を渡す
  if (!date) date = new Date();
  var ts = date.getTime();
  var nm = _naojGetNearestNewMoon(ts);
  if (nm === null) return null;
  return Math.round((ts - nm) / 86400000 * 10) / 10;
}

var _QR_LOG = new Array(256);

var _QR_EXP = (function() {
  var E = new Array(512), x = 1;
  for (var i = 0; i < 255; i++) { E[i] = x; _QR_LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  for (var j = 255; j < 512; j++) E[j] = E[j - 255];
  return E;
})();

function _qrMul(a, b) { if (!a || !b) return 0; return _QR_EXP[_QR_LOG[a] + _QR_LOG[b]]; }

function _qrRsPoly(n) {
  var p = [1];
  for (var i = 0; i < n; i++) {
    var np = new Array(p.length + 1); for (var z = 0; z < np.length; z++) np[z] = 0;
    for (var j = 0; j < p.length; j++) { np[j] ^= p[j]; np[j + 1] ^= _qrMul(p[j], _QR_EXP[i]); }
    p = np;
  }
  return p;
}

function _qrRsEncode(data, ecLen) {
  var gen = _qrRsPoly(ecLen), res = new Array(ecLen);
  for (var z = 0; z < ecLen; z++) res[z] = 0;
  for (var i = 0; i < data.length; i++) {
    var factor = data[i] ^ res[0];
    res.shift(); res.push(0);
    for (var j = 0; j < ecLen; j++) res[j] ^= _qrMul(gen[j + 1], factor);
  }
  return res;
}

var _QR_CAP = {
  1:{ec:7,g:[[1,19]]}, 2:{ec:10,g:[[1,34]]}, 3:{ec:15,g:[[1,55]]}, 4:{ec:20,g:[[1,80]]},
  5:{ec:26,g:[[1,108]]}, 6:{ec:18,g:[[2,68]]}, 7:{ec:20,g:[[2,78]]}, 8:{ec:24,g:[[2,97]]},
  9:{ec:30,g:[[2,116]]}, 10:{ec:18,g:[[2,68],[2,69]]}
};

var _QR_ALIGN = {1:[],2:[6,18],3:[6,22],4:[6,26],5:[6,30],6:[6,34],7:[6,22,38],8:[6,24,42],9:[6,26,46],10:[6,28,50]};

function _qrBytes(text) {
  var out = [], s = String(text);
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      var c2 = s.charCodeAt(++i), cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
      out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
  }
  return out;
}

function _qrPickVersion(len) {
  for (var v = 1; v <= 10; v++) {
    var c = _QR_CAP[v], words = 0;
    for (var i = 0; i < c.g.length; i++) words += c.g[i][0] * c.g[i][1];
    if (4 + (v < 10 ? 8 : 16) + len * 8 <= words * 8) return v;
  }
  return null;
}

function _qrBuildData(bytes, ver) {
  var c = _QR_CAP[ver], words = 0, i, j;
  for (i = 0; i < c.g.length; i++) words += c.g[i][0] * c.g[i][1];
  var bits = [];
  var push = function(val, n) { for (var k = n - 1; k >= 0; k--) bits.push((val >> k) & 1); };
  push(4, 4); push(bytes.length, ver < 10 ? 8 : 16);
  for (i = 0; i < bytes.length; i++) push(bytes[i], 8);
  var cap = words * 8;
  for (i = 0; i < 4 && bits.length < cap; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  var pad = [0xEC, 0x11], pi = 0;
  while (bits.length < cap) push(pad[pi++ % 2], 8);
  var cws = [];
  for (i = 0; i < bits.length; i += 8) { var v = 0; for (j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; cws.push(v); }
  var blocks = [], ecs = [], p = 0;
  for (i = 0; i < c.g.length; i++) for (var n = 0; n < c.g[i][0]; n++) {
    var k = c.g[i][1], b = cws.slice(p, p + k); p += k;
    blocks.push(b); ecs.push(_qrRsEncode(b, c.ec));
  }
  var out = [], maxK = 0;
  for (i = 0; i < blocks.length; i++) if (blocks[i].length > maxK) maxK = blocks[i].length;
  for (i = 0; i < maxK; i++) for (j = 0; j < blocks.length; j++) if (i < blocks[j].length) out.push(blocks[j][i]);
  for (i = 0; i < c.ec; i++) for (j = 0; j < ecs.length; j++) out.push(ecs[j][i]);
  return out;
}

function _qrMakeMatrix(ver, cws, mask) {
  var size = 17 + ver * 4, i, j, r, c;
  var m = []; for (i = 0; i < size; i++) { m.push([]); for (j = 0; j < size; j++) m[i].push(null); }
  var put = function(rr, cc, v) { if (rr >= 0 && rr < size && cc >= 0 && cc < size) m[rr][cc] = v; };
  var finder = function(fr, fc) {
    for (var a = -1; a <= 7; a++) for (var b = -1; b <= 7; b++) {
      var on = (a >= 0 && a <= 6 && (b === 0 || b === 6)) || (b >= 0 && b <= 6 && (a === 0 || a === 6)) ||
               (a >= 2 && a <= 4 && b >= 2 && b <= 4);
      put(fr + a, fc + b, on ? 1 : 0);
    }
  };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
  for (i = 8; i < size - 8; i++) { if (m[6][i] === null) m[6][i] = (i % 2 === 0) ? 1 : 0; if (m[i][6] === null) m[i][6] = (i % 2 === 0) ? 1 : 0; }
  var al = _QR_ALIGN[ver];
  for (var ai = 0; ai < al.length; ai++) for (var aj = 0; aj < al.length; aj++) {
    r = al[ai]; c = al[aj];
    if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
    for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++)
      put(r + i, c + j, (Math.abs(i) === 2 || Math.abs(j) === 2 || (i === 0 && j === 0)) ? 1 : 0);
  }
  put(size - 8, 8, 1);
  for (i = 0; i < 9; i++) { if (m[8][i] === null) m[8][i] = 'F'; if (m[i][8] === null) m[i][8] = 'F'; }
  for (i = 0; i < 8; i++) { if (m[8][size - 1 - i] === null) m[8][size - 1 - i] = 'F'; if (m[size - 1 - i][8] === null) m[size - 1 - i][8] = 'F'; }
  var bits = []; for (i = 0; i < cws.length; i++) for (j = 7; j >= 0; j--) bits.push((cws[i] >> j) & 1);
  var bi = 0, up = true;
  for (var col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (var k = 0; k < size; k++) {
      var row = up ? size - 1 - k : k;
      var cols = [col, col - 1];
      for (var ci = 0; ci < 2; ci++) {
        var cc = cols[ci];
        if (m[row][cc] !== null) continue;
        var b = bi < bits.length ? bits[bi++] : 0, inv;
        switch (mask) {
          case 0: inv = ((row + cc) % 2 === 0); break;
          case 1: inv = (row % 2 === 0); break;
          case 2: inv = (cc % 3 === 0); break;
          case 3: inv = ((row + cc) % 3 === 0); break;
          case 4: inv = ((Math.floor(row / 2) + Math.floor(cc / 3)) % 2 === 0); break;
          case 5: inv = (((row * cc) % 2) + ((row * cc) % 3) === 0); break;
          case 6: inv = (((((row * cc) % 2) + ((row * cc) % 3)) % 2) === 0); break;
          default: inv = (((((row + cc) % 2) + ((row * cc) % 3)) % 2) === 0); break;
        }
        m[row][cc] = inv ? (b ^ 1) : b;
      }
    }
    up = !up;
  }
  var d = (1 << 3) | mask, v = d << 10;
  for (i = 14; i >= 10; i--) if ((v >> i) & 1) v ^= 0x537 << (i - 10);
  var fmt = (((d << 10) | v) ^ 0x5412);
  // v0.45.2068: 【権威】2026-09-04、自作したQRをiPhoneのカメラが読み取らない、との報告。
  // 基準となる実装（segno）と1ビットずつ突き合わせたところ、
  // 形式情報の並びが逆になっていた。
  // ビット列そのものは公表値と一致していたが、置く順番を確かめていなかった。
  // 「計算が合っている」ことと「正しい場所に置けている」ことは別である。
  //
  // 形式情報は上位ビット（14番目）から順に置く。
  var fb = function(x) { return (fmt >> (14 - x)) & 1; };
  for (i = 0; i <= 5; i++) m[8][i] = fb(i);
  m[8][7] = fb(6); m[8][8] = fb(7); m[7][8] = fb(8);
  for (i = 9; i <= 14; i++) m[14 - i][8] = fb(i);
  for (i = 0; i <= 6; i++) m[size - 1 - i][8] = fb(i);
  for (i = 7; i <= 14; i++) m[8][size - 15 + i] = fb(i);
  m[size - 8][8] = 1;
  return m;
}

function _qrPenalty(m) {
  var n = m.length, p = 0, r, c, run, dark = 0;
  for (r = 0; r < n; r++) { run = 1; for (c = 1; c < n; c++) { if (m[r][c] === m[r][c-1]) run++; else { if (run >= 5) p += 3 + (run - 5); run = 1; } } if (run >= 5) p += 3 + (run - 5); }
  for (c = 0; c < n; c++) { run = 1; for (r = 1; r < n; r++) { if (m[r][c] === m[r-1][c]) run++; else { if (run >= 5) p += 3 + (run - 5); run = 1; } } if (run >= 5) p += 3 + (run - 5); }
  for (r = 0; r < n - 1; r++) for (c = 0; c < n - 1; c++) { var v = m[r][c]; if (v === m[r][c+1] && v === m[r+1][c] && v === m[r+1][c+1]) p += 3; }
  for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (m[r][c]) dark++;
  p += Math.floor(Math.abs(dark * 100 / (n * n) - 50) / 5) * 10;
  return p;
}

function qrGenerateMatrix(text) {
  var bytes = _qrBytes(text), ver = _qrPickVersion(bytes.length);
  if (!ver) return null;
  var cws = _qrBuildData(bytes, ver), best = null, bestP = Infinity;
  for (var mask = 0; mask < 8; mask++) {
    var m = _qrMakeMatrix(ver, cws, mask), p = _qrPenalty(m);
    if (p < bestP) { bestP = p; best = m; }
  }
  return best;
}

var _KOYOMI_MOON_B_TERMS = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],
  [2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200]];

function _koyomiMoonLatDistTT(jde) {
  var r = Math.PI / 180, T = (jde - 2451545) / 36525;
  var Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T;
  var Mp = 134.9633964 + 477198.8675055 * T, F = 93.2720950 + 483202.0175233 * T, E = 1 - 0.002516 * T;
  var A1 = 119.75 + 131.849 * T, A3 = 313.45 + 481266.484 * T, b = 0;
  _KOYOMI_MOON_B_TERMS.forEach(function(t) { var c = t[4]; if (Math.abs(t[1]) === 1) c *= E; b += c * Math.sin((t[0] * D + t[1] * M + t[2] * Mp + t[3] * F) * r); });
  b += -2235 * Math.sin(Lp * r) + 382 * Math.sin(A3 * r) + 175 * Math.sin((A1 - F) * r) + 175 * Math.sin((A1 + F) * r) + 127 * Math.sin((Lp - Mp) * r) - 115 * Math.sin((Lp + Mp) * r);
  var dist = 385000.56 - 20905.355 * Math.cos(Mp * r) - 3699.111 * Math.cos((2 * D - Mp) * r) - 2955.968 * Math.cos(2 * D * r) - 569.925 * Math.cos(2 * Mp * r);
  return { lat: b / 1e6, dist: dist };
}

function _koyomiEclToHorizon(lonDeg, latDeg, jdUT, lat, lng, parallaxDeg) {
  var r = Math.PI / 180, T = (jdUT - 2451545.0) / 36525;
  var eps = (23.439291 - 0.0130042 * T + 0.00256 * Math.cos((125.04 - 1934.136 * T) * r)) * r;
  var l = lonDeg * r, b = latDeg * r;
  var ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l));
  var dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l));
  var lst = _koyomiSiderealDeg(jdUT, lng);
  var H = (lst * r - ra), phi = lat * r;
  var alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / r;
  var az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / r + 180 + 360) % 360;
  if (parallaxDeg) alt -= parallaxDeg * Math.cos(alt * r);   // 地球の表面から見たときのずれ（月だけ大きい）
  return { alt: alt, az: az };
}

function _koyomiRefract(alt) {   // 大気で浮き上がって見えるぶん（度）。地平線で約0.5度
  if (alt < -2) return alt;
  var h = Math.max(alt, -1.9);
  return alt + (1.02 / Math.tan((h + 10.3 / (h + 5.11)) * Math.PI / 180)) / 60;
}

function koyomiSkyBodies(ms, lat, lng) {
  var jd = ms / 86400000 + 2440587.5, jde = jd + _koyomiDeltaTDays(2000 + (jd - 2451545) / 365.25);
  var sLon = _koyomiSunApparentLon(jd);
  var sun = _koyomiEclToHorizon(sLon, 0, jd, lat, lng, 0.0024);
  var mLon = _koyomiMoonLonTT(jde), ml = _koyomiMoonLatDistTT(jde);
  var moon = _koyomiEclToHorizon(mLon, ml.lat, jd, lat, lng, Math.asin(6378.14 / ml.dist) * 180 / Math.PI);
  var r = Math.PI / 180;
  var cosE = Math.cos(ml.lat * r) * Math.cos((mLon - sLon) * r);   // 太陽と月の離れ具合
  var elong = ((mLon - sLon) % 360 + 360) % 360;
  return {
    sun: { alt: _koyomiRefract(sun.alt), az: sun.az, trueAlt: sun.alt },
    moon: { alt: _koyomiRefract(moon.alt), az: moon.az, trueAlt: moon.alt, distKm: ml.dist,
            lit: (1 - cosE) / 2, waxing: elong < 180, elong: elong }
  };
}

function koyomiDirName(az) {
  var n = ['北','北北東','北東','東北東','東','東南東','南東','南南東','南','南南西','南西','西南西','西','西北西','北西','北北西'];
  return n[Math.round((((az % 360) + 360) % 360) / 22.5) % 16];
}

var KOYOMI_DIR_YOMI = { '北': 'きた', '北北東': 'ほくほくとう', '北東': 'ほくとう', '東北東': 'とうほくとう', '東': 'ひがし', '東南東': 'とうなんとう', '南東': 'なんとう', '南南東': 'なんなんとう',
  '南': 'みなみ', '南南西': 'なんなんせい', '南西': 'なんせい', '西南西': 'せいなんせい', '西': 'にし', '西北西': 'せいほくせい', '北西': 'ほくせい', '北北西': 'ほくほくせい' };

var _koyomiSunriseCache = {};

function koyomiSunriseOf(ymd) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ''));
  if (!m || typeof koyomiNextCrossing !== 'function' || typeof _TOKYO_GEO === 'undefined') return null;
  if (_koyomiSunriseCache[ymd] !== undefined) return _koyomiSunriseCache[ymd];
  var start = Date.UTC(+m[1], +m[2] - 1, +m[3]) - 9 * 3600000, out = null;   // 日本時間のその日の0時
  try {
    var ev = koyomiNextCrossing('sun', start, _TOKYO_GEO.lat, _TOKYO_GEO.lng, true);
    if (ev && ev.ms < start + 24 * 3600000) {
      var az = ((ev.az % 360) + 360) % 360, j = new Date(ev.ms + 9 * 3600000), h = j.getUTCHours(), mi = j.getUTCMinutes(), dir = koyomiDirName(az);
      out = { ms: ev.ms, az: az, deg: Math.round(az), dir: dir, dirYomi: KOYOMI_DIR_YOMI[dir] || '', time: (h < 12 ? '午前' + h : '午後' + (h - 12)) + '時' + mi + '分', first: m[2] === '01' && m[3] === '01' };
    }
  } catch (e) { out = null; }
  _koyomiSunriseCache[ymd] = out;
  return out;
}

function koyomiNextCrossing(body, ms, lat, lng, rising) {
  var top = function(t) {
    var b = koyomiSkyBodies(t, lat, lng);
    // 国立天文台と同じ決め方：太陽は koyomiSunH0（大気で浮く分35分8秒＋太陽の半径）。月は大気で浮く分34分と、距離で変わる半径
    return body === 'sun' ? b.sun.trueAlt - koyomiSunH0(t / 86400000 + 2440587.5) : b.moon.trueAlt + 0.5667 + 0.2725 * 6378.14 / b.moon.distKm * 57.2958 / 1;
  };
  var prev = top(ms), step = 5 * 60000;
  for (var t = ms + step; t <= ms + 26 * 3600000; t += step) {
    var cur = top(t);
    if (rising ? (prev < 0 && cur >= 0) : (prev >= 0 && cur < 0)) {
      var lo = t - step, hi = t;
      while (hi - lo > 1000) { var mid = (lo + hi) / 2, v = top(mid); if ((v >= 0) === rising) hi = mid; else lo = mid; }
      var at = (lo + hi) / 2;
      if (body === 'sun') { var ex = _koyomiSunHorizonMs(lat, lng, at, rising); if (ex !== null && Math.abs(ex - at) < 120000) at = ex; }
      var b2 = koyomiSkyBodies(at, lat, lng);
      return { ms: koyomiRoundMinuteMs(at), az: body === 'sun' ? b2.sun.az : b2.moon.az };
    }
    prev = cur;
  }
  return null;
}

var KOYOMI_KYOU_GEN = '8d936c52ca66';
