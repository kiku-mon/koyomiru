# 暦API（koyomi-api） v1

読むだけの暦API。日付を渡すと、二十四節気・七十二候・旧暦・次の節気を返す。

- 本番：`https://xycuxzvejevyylwmkwsk.supabase.co/functions/v1/koyomi-api/v1/day?date=YYYY-MM-DD`
- 鍵：`X-API-Key` ヘッダー。鍵はDBにハッシュだけ置く（表 `koyomiru_api_keys`）
- 鍵を出す・止める・使われた回数（v0.99.523〜）：こよみるの「🧑‍💻 開発者」画面（アカウントのメニュー／設定の分類。だれでも開ける）。
  ログインした人は自分の鍵を出せる：有効な鍵は1人2本まで・新しく出すのは1日5本まで・上限は1分60回／1日1,000回で固定（無料）。
  運営は本数の制限なし・上限を指定できる（指定なしは1日1万回）・全員の鍵を見て、どれでも止められる。
  中身は DB の `koyomiru_dev_api_keys()`・`koyomiru_dev_api_issue_key(使い道, メモ[, 1分, 1日])`・`koyomiru_dev_api_revoke_key('kym_xxxxxxxx')`。
  どれもログイン必須（匿名ログインは不可）。本人の鍵（`owner_id`）だけ返す・止める。表は RLS あり・ポリシーなし（直接は読めない）
- 使えるサイト（v0.99.524〜、Google Maps の参照元の制限にならう）：鍵ごとに `koyomiru_dev_api_set_origins('kym_xxxxxxxx', array['example.com','*.example.com','localhost:3000'])`（本人の使える鍵だけ・運営はどれでも・10件まで・空でどこからでも）。
  書き方は `[http(s)://]ホスト[:ポート]`。`*.example.com` はサブドメインだけ（example.com 自体は入らない）。方式とポートは書いたときだけ見る。
  入口は `koyomiru_api_check_v2(ハッシュ, origin)` を呼ぶ。origin は Origin ヘッダー、無ければ Referer の origin。サイトを登録した鍵で合わなければ `origin_not_allowed`（403）で、回数に数えない。
  サイト制限はブラウザでの盗用を防ぐもので、サーバーからの悪用は上限と停止で守る。
- SQL Editor から出すとき：`select koyomiru_api_issue_key('名前');`（鍵は1回だけ表示）／止める：`select koyomiru_api_revoke_key('kym_xxxxxxxx');`
- 全部止める：Supabaseの秘密 `KOYOMI_API_MODE=closed`
- デプロイ：verify_jwt を切る（鍵は自前で確かめる）

## 暦の正は index.html の1か所

`koyomi-core.gen.js` は `node tools/build-koyomi-core.js` が index.html から写した物。手で直さない。
index.html の暦を直したら、写しを作り直して出し直す（`--check` が push 前と GitHub で食い違いを止める）。

## 点検

`node tools/test-koyomi-api.mjs`（暦の値・境目・閏月・2000〜2100年の全日・HTTPの形）

## 日本語の読み上げ（v1.2、2026-12-18〜）

- `/v1/day`・`/v1/days` の各日に `audio_url`（MP3のURL、無い日は null）と `audio.ja`（url・format・text・voice・credit）を足した
- MP3は `audio/ja/年/日付.mp3`（koyomiru.com で配る）。一覧は `audio/ja/manifest.json`（日付→文のハッシュ）。API は文のハッシュが合う日だけURLを返す
- 作る：`node tools/build-koyomi-audio.mjs [--from YYYY-MM-DD] [--ahead 400]`（要 python3＋pyopenjtalk、ffmpeg）。文は api.js の `speechJa`
- 自動：`.github/workflows/koyomi-audio.yml` が毎週月曜3:00（日本時間）に先400日ぶんの足りない日を作って main に入れる
- 残り日数の見張り：`/v1/health` の `audio_ja_ahead_days`
- 声を変えるときは build-koyomi-audio.mjs の `VOICE.id` を変える（全部作り直し。作り直すまでの日は null）
- 声（2026-12-21〜）：東北大 tohoku-f01 の happy（`tools/voices/`、前は Mei）。表記（CC BY 4.0）：`audio.ja.credit` をそのまま出してもらう（MP3の中の comment にも同じ表記）

### セクション別の読み上げ（v1.3、2026-12-18〜）
- `audio.ja.sections.kou` / `.lunar` / `.next_sekki`：それぞれ `{ url, text }`。七十二候・旧暦・次の節気だけを読む短い文（Rokid の「選んだ欄だけ読む」ため）
- ファイルは `audio/ja/parts/ハッシュ.mp3`。同じ文の日は同じファイル（七十二候は5日ほど同じ）。一覧の `parts` にハッシュがあるものだけURLを出し、無ければ null
- その日の1本（`audio_url`）はそのまま

## 鍵なしの入口 /v1/public/day（2026-12-18〜、アプリ向け）

- Rokid などのアプリのコードに秘密の鍵を入れずに済むための入口。中身は `/v1/day` と同じ（`date`・`tz` も同じ。1日分だけ）。`meta.access` が `public`
- 名札：`X-Koyomiru-Client: rokid-glasses`（無ければ `?client=`）。数える・見分けるためだけ。まねできるので認証ではない。無い・形が違えば `unknown`
- 回数（正は表 `koyomiru_api_public_config` の1行）：IPごとに1分60回・1日2,000回、入口全体で1日1万回（Supabase無料プランの Edge Function 月50万回から逆算）。IPv6 は /64 ごと
  - 変える：`update public.koyomiru_api_public_config set all_day = 20000, updated_at = now() where id = 1;`
  - 数えるのは DB の `koyomiru_api_public_check`（全体がもう上限なら何も数えずに断る → IPの1分 → IPの1日 → 全体を「上限未満のときだけ +1」）。同時に来ても全体の上限は超えない
  - IPは生のまま置かない（秘密＋日付でHMACした先頭32文字。日が変わると別の値）
- 答え：超えたら 429（`rate_limited`／`quota_exceeded`／`capacity_exceeded`、Retry-After つき）。止めたとき・DBが落ちたときは 503
- 止める：秘密 `KOYOMI_PUBLIC_MODE=closed`（この入口だけ）。`KOYOMI_API_MODE=closed` は全部。`/v1/health` の `public_day` が open／closed
- 今日の回数：`select subject, kind, count from koyomiru_api_public_usage where kind in ('all','cli') and bucket = date_trunc('day', now() at time zone 'Asia/Tokyo') at time zone 'Asia/Tokyo';`
- IPの見出しの形を確かめる：`X-Koyomiru-Debug-Ip: 1` を付けて呼ぶと、ログに見出しの数と一致だけを書く（IPの値は書かない）

## 月 moon（v1.4、2026-12-18〜）

`/v1/day`・`/v1/days`・`/v1/public/day` の1日分に `moon` が入る（足しただけ。前からの項目は変えない）。計算はアプリ（index.html）の物を写して使う。

```json
"moon": {
  "age": 9.1, "age_time": "2026-12-18T12:00+09:00",
  "lunar_day": 10, "name": "十日月", "reading": "とおかづき",
  "emoji": "🌓", "phase": "first_quarter",
  "event": null,
  "view": {
    "at": "2026-12-18T18:30+09:00", "basis": "night",
    "place": { "name": "東京", "lat": 35.6895, "lng": 139.6917 },
    "illumination": 0.619, "waxing": true, "tilt_deg": -24.7,
    "altitude_deg": 61.4, "azimuth_deg": 182.7, "direction": "南"
  },
  "display": { "line": "月齢9.1・十日月" }
}
```

- `age`：その日の正午（日本時間）の月齢（国立天文台と同じ決め方）。`name` は旧暦の日で決まる名前（アプリと同じ表）
- `phase`：new / waxing_crescent / first_quarter / waxing_gibbous / full / waning_gibbous / last_quarter / waning_crescent（8つ）
- `event`：その日（日本時間）に新月・上弦・満月・下弦の瞬間があれば `{ type, name, time }`、なければ null
- `view`：月を見る時刻の値。見る場所は東京
  - `at` の決め方（アプリと同じ）：日付の指定あり・`/v1/days` → その夜、空が暗く（太陽-6度以下）月がいちばん高い時刻。夜に出ない日はその日の昼のいちばん高い時刻。日付の指定なし（今）→ 今、月が5度以上出ていれば今
  - `basis`：`now`（今の空）・`night`（その夜）・`daytime`（夜に出ない日の昼）
  - `illumination`：光っている割合 0〜1。`tilt_deg`：明るい側の向き。0＝右、90＝上、-90＝下、±180＝左（地平線から測る）
- 描くとき：円を描き、光っている割合ぶんだけ、`tilt_deg` の向きの側を明るくする（計算はしない）
- 照らし合わせ（2026-12〜2027-05 の毎日）：astronomy-engine と比べて月齢0.04日以内、光る割合0.002以内、傾き平均0.1度・最大0.5度。朔弦望の時刻は1分ほど
- 声の文（`audio`）には月を入れていない（MP3を作り直さないため）

## 月の使用量の見張り（2026-12-18〜）

Supabase 無料プランの Edge Function 呼び出し（月50万回）を超えないための見張り。毎時（時計 `koyomiru-api-budget-hourly`、毎時7分）に DB の `koyomiru_api_budget_tick()` が動く。

- 数えるもの：時計（pg_cron）から Edge Function を呼んだ回数（毎分の通知など、1日約1,440回）＋暦APIのDBの数（鍵つき・鍵なし・鍵なしで断った数）。日ごとに表 `koyomiru_api_usage_daily` へ
- 数えられないもの：画面からの通知の試し・決済・Claude連携・暦APIの401や `/v1/health`。2026-12-18 に Supabase のログ（24時間）と照合し、見積もりは実際より約5%少なかった（1,507／1,578）
- 予算（正は表 `koyomiru_api_budget` の1行）：`month_budget` 475,000（50万から約5%を引いた）、`levels` {70,85,95}
- 今月の合計が予算の各割合を初めて超えたら、管理者へ通知（notify-send の op=admin）。同じ月・同じ割合は1回だけ（表 `koyomiru_api_budget_alerts`）。一度に2段上がったら上の段だけ送り、下の段も送ったことにする
- 今の数を見る（書かない・送らない）：`select public.koyomiru_api_budget_tick(true);`
- 予算を変える：`update public.koyomiru_api_budget set month_budget = 400000, updated_at = now() where id = 1;`
- 2026-12-01〜11 はログが消えていたため1日1,440回の見積もり（`estimated` = true）
- Supabase 全体の正しい呼び出し数・DBの大きさ・転送量は、プロジェクトの中からは取れない（Supabase の管理用の鍵が要る）。ダッシュボードの Usage で見る
