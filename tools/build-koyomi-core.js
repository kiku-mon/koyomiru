#!/usr/bin/env node
// 暦APIの計算部品を index.html から写す（v0.99.522〜）
// 【権威】2026-12-17 きくモンさん「もう作っちゃえばいいんじゃないの？作って、相手が企業だと思った感じで作っとけよ」
// 暦の正（SSOT）は index.html の1か所。API（supabase/functions/koyomi-api）はここで写した物を使い、手では直さない。
//
// 使い方：
//   node tools/build-koyomi-core.js          写し直す（index.html の暦を直したら必ず流す。そのあと API を出し直す）
//   node tools/build-koyomi-core.js --check  写しが index.html と同じか確かめるだけ（違えば 1 で終わる。push の前に流れる）
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'supabase/functions/koyomi-api/koyomi-core.gen.js');

// 写す物（index.html の一番外に書いてある宣言の名前）。並びは index.html の中と同じでなくてよい
const NAMES = [
  'NIJUSHISEKKI_READING', 'getNijushiSekkiReading', 'NIJUSHISEKKI_DESC', 'getNijushiSekkiDesc',
  'NIJUSHISEKKI_SOLAR_LONGITUDE', 'NIJUSHISEKKI_ORDER', 'SHICHIJUNI_KOU', 'NIJUSHISEKKI_INTL', 'SHICHIJUNI_KOU_INTL',
  '_VSOP_L', '_VSOP_R', '_NUT_Y', '_NUT_AB', 'calcSolarLongitudeForShichijuniKou',
  '_sekkiJdCache', 'calcNijushiSekkiJulianDate', 'convertDateToJulianDateForKou', 'getCurrentShichijuniKou',
  '_rkNewMoonJD', '_rkToJD', '_rkSunLon', '_koyomiDeltaTDays', '_koyomiSunApparentLon', '_koyomiDayNum',
  '_koyomiNewMoonDay', '_koyomiSunLonAtDayStart', '_koyomiWinterSolsticeDay', '_koyomiMonth11K',
  '_koyomiLunarCache', 'koyomiLunarDate',
  // 月（v0.99.525）：月齢・名前・朔弦望・光る割合・傾き。アプリと同じ計算を写す
  '_TOKYO_GEO', '_moonGeoPosition', '_calcMoonTiltDeg', '_moonSunAltDeg', '_moonViewTime',
  '_naojGetNearestNewMoon', 'calcMoonAgeNAOJ', 'KOYOMI_MOON_DAY_NAMES', 'koyomiMoonEmoji',
  '_KOYOMI_MOON_L_TERMS', '_koyomiMoonLonTT', '_KOYOMI_MOON_B_TERMS', '_koyomiMoonLatDistTT',
  '_koyomiEclToHorizon', '_koyomiRefract', 'koyomiSkyBodies', 'koyomiDirName',
  '_moonPhaseJDE', '_DT_TABLE', '_deltaTSeconds', 'MOON_PHASE_NAMES', 'MOON_PHASE_ICONS',
  '_moonPhaseCache', '_p2z', '_jstDateTime', 'getMoonPhaseEvents',
  // 月の形の名前（v0.100.64）：風だより・暦の一文と同じ表（弓張月・下弦など）
  'MOON_PHASE_NAMES_JA', 'moonShapeInfo',
  // 日の出の時刻と方角（v0.100.73）：今の空の日の出（koyomiNextCrossing）と同じ計算
  'koyomiNextCrossing', '_koyomiSiderealDeg', 'koyomiSunH0', 'koyomiRoundMinuteMs', '_koyomiSunHorizonMs', 'KOYOMI_DIR_YOMI', '_koyomiSunriseCache', 'koyomiSunriseOf'
];
const EXPORTS = ['NIJUSHISEKKI_ORDER', 'NIJUSHISEKKI_SOLAR_LONGITUDE', 'SHICHIJUNI_KOU', 'NIJUSHISEKKI_INTL', 'SHICHIJUNI_KOU_INTL', 'getNijushiSekkiReading', 'getNijushiSekkiDesc', 'getCurrentShichijuniKou', 'koyomiLunarDate', 'calcNijushiSekkiJulianDate', '_rkNewMoonJD', '_koyomiDeltaTDays',
  '_TOKYO_GEO', '_calcMoonTiltDeg', '_moonSunAltDeg', '_moonViewTime', 'calcMoonAgeNAOJ', 'KOYOMI_MOON_DAY_NAMES', 'koyomiMoonEmoji', 'koyomiSkyBodies', 'koyomiDirName', 'getMoonPhaseEvents', 'moonShapeInfo', 'koyomiSunriseOf'];

// 宣言の終わりを探す（文字列・コメントの中の括弧は数えない）
function endOf(src, start, isFunc) {
  let depth = 0, i = start, seenBrace = false;
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { i = src.indexOf('\n', i); if (i < 0) throw new Error('コメントが閉じていない'); continue; }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i + 2) + 1; continue; }
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
      continue;
    }
    if (c === '{' || c === '[' || c === '(') { depth++; if (c === '{') seenBrace = true; }
    else if (c === '}' || c === ']' || c === ')') {
      depth--;
      if (isFunc && depth === 0 && seenBrace && c === '}') return i + 1;
    } else if (!isFunc && c === ';' && depth === 0) return i + 1;
  }
  throw new Error('終わりが見つからない');
}

function extract(html) { return extractNames(html, NAMES); }
// 名前の並びを渡して写す（今日の暦のページ tools/build-kyou-no-koyomi.js でも使う）
function extractNames(html, names) {
  const parts = [];
  for (const name of names) {
    const re = new RegExp('^[ \\t]*(var ' + name.replace(/\$/g, '\\$') + '\\s*=|function ' + name.replace(/\$/g, '\\$') + '\\s*\\()', 'gm');
    const hits = [...html.matchAll(re)];
    if (hits.length !== 1) throw new Error(name + ' の宣言が ' + hits.length + ' 個（1個のはず）');
    const st = hits[0].index;
    const isFunc = /^\s*function/.test(hits[0][0]);
    const body = html.slice(st, endOf(html, st, isFunc)).replace(/^[ \t]+/, '');
    parts.push(body);
  }
  return parts.join('\n\n');
}

function build(html) {
  const code = extract(html);
  const hash = crypto.createHash('sha256').update(code).digest('hex').slice(0, 12);
  return '// 自動で作ったファイル。手で直さない。\n' +
    '// 元：index.html（node tools/build-koyomi-core.js で写す）。暦の正は index.html の1か所。\n' +
    '/* eslint-disable */\n' +
    code + '\n\n' +
    'export const DATA_VERSION = \'' + hash + '\';\n' +
    'export { ' + EXPORTS.join(', ') + ' };\n';
}

if (require.main === module) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const out = build(html);
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== out) {
      console.error('暦APIの写し（supabase/functions/koyomi-api/koyomi-core.gen.js）が index.html と違います。node tools/build-koyomi-core.js で写し直し、APIを出し直してください。');
      process.exit(1);
    }
    console.log('暦APIの写し：index.html と同じ');
  } else {
    fs.writeFileSync(OUT, out);
    console.log('写しました：' + path.relative(ROOT, OUT));
  }
}
module.exports = { build, extract, extractNames, endOf };
