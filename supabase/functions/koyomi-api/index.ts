// こよみる 暦API（読むだけ）v1 の入口  2026-12-17
// 中身は api.js、暦は koyomi-core.gen.js（index.html から写す。tools/build-koyomi-core.js）。
// 鍵の確かめと回数の数えは DB の koyomiru_api_check_v2（サービス用の鍵だけが呼べる）。
// v0.99.524 呼んできたサイト（Origin／Referer）も渡し、鍵の「使えるサイト」に入っていなければ数えずに断る。
// 2026-12-18 鍵なしの入口 /v1/public/day（アプリ向け）。IPと全体の回数は DB の koyomiru_api_public_check（サービス用の鍵だけが呼べる）。
// 止めるとき：Supabase の秘密 KOYOMI_API_MODE=closed（全部）／KOYOMI_PUBLIC_MODE=closed（鍵なしの入口だけ）
import { createHandler } from './api.js';

const SUPABASE_URL = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '');
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

async function checkKey(hash: string, origin: string) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/koyomiru_api_check_v2', {
      method: 'POST',
      headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_hash: hash, p_origin: origin || null }),
      signal: ctl.signal
    });
    if (!r.ok) throw new Error('rpc ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

async function rpc(name: string, body: unknown) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl.signal
    });
    if (!r.ok) throw new Error('rpc ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}
const checkPublic = (ip: string, client: string) => rpc('koyomiru_api_public_check', { p_ip: ip || null, p_client: client || null });

// 読み上げの一覧（koyomiru.com の audio/ja/manifest.json）。10分覚えておき、読めないときは前のを使う
const MANIFEST_URL = 'https://koyomiru.com/audio/ja/manifest.json';
let manCache: { at: number; v: unknown } | null = null;
async function audioManifest() {
  if (manCache && Date.now() - manCache.at < 600000) return manCache.v;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 3000);
  try {
    const r = await fetch(MANIFEST_URL, { signal: ctl.signal });
    if (!r.ok) throw new Error('manifest ' + r.status);
    const v = await r.json();
    manCache = { at: Date.now(), v };
    return v;
  } catch (e) {
    if (manCache) { manCache.at = Date.now() - 540000; return manCache.v; }   // 1分後にもう一度試す
    throw e;
  } finally { clearTimeout(timer); }
}

const handler = createHandler({
  audioManifest,
  mode: () => Deno.env.get('KOYOMI_API_MODE') || 'open',
  publicMode: () => Deno.env.get('KOYOMI_PUBLIC_MODE') || 'open',
  checkKey,
  checkPublic,
  log: (o: unknown) => console.log(JSON.stringify(o))
});
Deno.serve(handler);
