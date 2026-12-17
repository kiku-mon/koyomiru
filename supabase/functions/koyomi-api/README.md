# 暦API（koyomi-api） v1

読むだけの暦API。日付を渡すと、二十四節気・七十二候・旧暦・次の節気を返す。

- 本番：`https://xycuxzvejevyylwmkwsk.supabase.co/functions/v1/koyomi-api/v1/day?date=YYYY-MM-DD`
- 鍵：`X-API-Key` ヘッダー。鍵はDBにハッシュだけ置く（表 `koyomiru_api_keys`）
- 鍵を出す：SQL Editor で `select koyomiru_api_issue_key('名前');`（鍵は1回だけ表示）
- 鍵を止める：`select koyomiru_api_revoke_key('kym_xxxxxxxx');`
- 全部止める：Supabaseの秘密 `KOYOMI_API_MODE=closed`
- デプロイ：verify_jwt を切る（鍵は自前で確かめる）

## 暦の正は index.html の1か所

`koyomi-core.gen.js` は `node tools/build-koyomi-core.js` が index.html から写した物。手で直さない。
index.html の暦を直したら、写しを作り直して出し直す（`--check` が push 前と GitHub で食い違いを止める）。

## 点検

`node tools/test-koyomi-api.mjs`（暦の値・境目・閏月・2000〜2100年の全日・HTTPの形）
