// 暦の読み上げMP3を作る。node tools/build-koyomi-audio.mjs [--from YYYY-MM-DD] [--ahead 400] [--dry]
// 【権威】2026-12-18 きくモンさん「むりょうでつくれ」「おれにつくらせるの？じどうかできる？」
//   → GitHub Actions（.github/workflows/koyomi-audio.yml）が毎週これを流し、先400日ぶんの足りない日だけ作って main に入れる
// 置き場：audio/ja/年/日付.mp3（koyomiru.com で配る）。一覧：audio/ja/manifest.json（日付→文のハッシュ）
// 文は api.js の speechJa（API と同じ物）。文か声が変わった日はハッシュが変わるので作り直す。古い日のファイルは消さない
// 要る物：python3 と pyopenjtalk（pip）、ffmpeg
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const A = await import('../supabase/functions/koyomi-api/api.js');
const OUT = path.join(ROOT, 'audio', 'ja');
const MAN = path.join(OUT, 'manifest.json');
// 声。変えるときは id を変える（全部の日が作り直しになる）
// 【権威】2026-12-21 きくモンさん（聞き比べのあと）「東北大の女性明るいが圧倒的に一番いいから、それにデフォルト差し替えよう」
//   → 声は東北大 tohoku-f01 の happy（CC BY 4.0、表記は credit。声のファイルと使用の決まりは tools/voices/）。前は pyopenjtalk 付属の Mei（openjtalk-mei-normal-v1）
export const VOICE = {
  id: 'openjtalk-tohoku-f01-happy-v1',
  file: 'tools/voices/tohoku-f01-happy.htsvoice',
  name: 'Open JTalk（東北大 tohoku-f01・明るい）',
  credit: '音声合成：Open JTalk（Modified BSD License）／声：HTS voice tohoku-f01（happy） © 2015 Intelligent Communication Network (Ito-Nose) Laboratory, Tohoku University, CC BY 4.0（https://creativecommons.org/licenses/by/4.0/）'
};

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const from = arg('--from', A.todayIn('Asia/Tokyo', Date.now()));
const ahead = +arg('--ahead', '400');
const dry = process.argv.includes('--dry');
if (!A.parseDate(from) || !(ahead >= 0 && ahead <= 1000)) { console.error('--from / --ahead がおかしい'); process.exit(1); }

const man = fs.existsSync(MAN) ? JSON.parse(fs.readFileSync(MAN, 'utf8')) : { version: 1, files: {} };
const sameVoice = man.voice && man.voice.id === VOICE.id;
const jobs = [];
const t0 = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
for (let i = 0; i <= ahead; i++) {
  const d = iso(t0 + i * DAY);
  if (d > A.MAX_DATE) break;
  const sp = A.speechJa(A.koyomiDay(d));
  const h = await A.speechHash(sp.kana, VOICE.id);
  const mp3 = path.join(OUT, d.slice(0, 4), d + '.mp3');
  if (sameVoice && man.files[d] === h && fs.existsSync(mp3)) continue;
  jobs.push({ date: d, hash: h, kana: sp.kana, text: sp.text, mp3 });
}
// セクション別（七十二候・旧暦・次の節気）。ファイル名は文のハッシュ。同じ文の日は1つを使い回す
const oldParts = new Set(sameVoice && Array.isArray(man.parts) ? man.parts : []);
const partJobs = new Map();
for (let i = 0; i <= ahead; i++) {
  const d = iso(t0 + i * DAY);
  if (d > A.MAX_DATE) break;
  const parts = A.speechJa(A.koyomiDay(d)).parts;
  for (const k of A.SPEECH_PARTS) {
    const h = await A.speechHash(parts[k].kana, VOICE.id);
    const mp3 = path.join(OUT, 'parts', h + '.mp3');
    if (partJobs.has(h) || (oldParts.has(h) && fs.existsSync(mp3))) continue;
    partJobs.set(h, { date: 'part ' + k + ' ' + d, hash: h, kana: parts[k].kana, text: parts[k].text, mp3, part: true });
  }
}
jobs.push(...partJobs.values());
console.log('作る日：' + (jobs.length - partJobs.size) + '、セクション別：' + partJobs.size + '（' + from + ' から ' + ahead + ' 日先まで）');
if (dry) { for (const j of jobs.slice(0, 5)) console.log(j.date, j.text, '\n   ', j.kana); process.exit(0); }

if (jobs.length) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'koyomi-audio-'));
  try {
    jobs.forEach((j, i) => { j.wav = path.join(tmp, 'j' + i + '.wav'); });
    fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify(jobs.map((j) => ({ kana: j.kana, wav: j.wav }))));
    execFileSync('python3', [path.join(ROOT, 'tools', 'koyomi_tts.py'), path.join(tmp, 'jobs.json'), path.join(ROOT, VOICE.file)], { stdio: 'inherit' });
    for (const j of jobs) {
      fs.mkdirSync(path.dirname(j.mp3), { recursive: true });
      // 頭に0.25秒の無音（鳴り始めが切れる機械のため）、音量をそろえる、24kHz・モノラル・32kbps
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', j.wav,
        '-af', 'adelay=250,loudnorm=I=-16:TP=-1.5:LRA=11', '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k',
        '-metadata', 'title=こよみる ' + (j.part ? j.text : j.date), '-metadata', 'artist=こよみる', '-metadata', 'comment=' + VOICE.credit,
        '-id3v2_version', '3', j.mp3]);
      if (fs.statSync(j.mp3).size < 2000) throw new Error('mp3 が小さすぎる ' + j.date);
      if (j.part) oldParts.add(j.hash); else man.files[j.date] = j.hash;
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
// 声が変わったら、作り直していない日は一覧から外す（APIが古い声のURLを出さないように）
if (!sameVoice) for (const d of Object.keys(man.files)) if (!jobs.find((j) => j.date === d)) delete man.files[d];
const files = {};
for (const d of Object.keys(man.files).sort()) files[d] = man.files[d];
const dates = Object.keys(files);
// until＝今日から切れ目なく揃っている最後の日
let until = null;
for (let i = 0; ; i++) { const d = iso(t0 + i * DAY); if (!files[d]) break; until = d; }
const next = { version: 1, voice: VOICE, base_url: A.AUDIO_BASE, format: 'audio/mpeg', until, first: dates[0] || null, count: dates.length, files, parts: [...oldParts].sort() };
const before = fs.existsSync(MAN) ? fs.readFileSync(MAN, 'utf8') : '';
const body = JSON.stringify(next, null, 1) + '\n';
if (body !== before) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(MAN, body); }
console.log('揃っている最後の日：' + until + '（全' + dates.length + '日）');
