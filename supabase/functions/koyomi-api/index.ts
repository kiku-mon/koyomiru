// こよみる 暦API（読むだけ）v1 の入口  2026-12-17
// 中身は api.js、暦は koyomi-core.gen.js（index.html から写す。tools/build-koyomi-core.js）。
// 鍵の確かめと回数の数えは DB の koyomiru_api_check（サービス用の鍵だけが呼べる）。
// 止めるとき：Supabase の秘密 KOYOMI_API_MODE=closed
import { createHandler } from './api.js';

const SUPABASE_URL = (Deno.env.get('SUPABASE_URL') || '').replace(/\/$/, '');
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

async function checkKey(hash: string) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/koyomiru_api_check', {
      method: 'POST',
      headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_hash: hash }),
      signal: ctl.signal
    });
    if (!r.ok) throw new Error('rpc ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}

const handler = createHandler({
  mode: () => Deno.env.get('KOYOMI_API_MODE') || 'open',
  checkKey,
  log: (o: unknown) => console.log(JSON.stringify(o))
});
Deno.serve(handler);
