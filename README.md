# Webパーツ図鑑

やりたい見た目・動き・困っている症状から検索できるWeb制作の逆引き辞典。ブラウザ内の辞書とインデックスを使います。運用にはReact、vinext、Vite、Cloudflare Workersを使い、サンプルは基本的にHTML、CSS、Vanilla JavaScriptで作成しています。

## 開発

Node.js 22.13以上とnpmを使用します。

```sh
npm ci
npm run dev
npm run validate:catalog
npm run test:search
npm run bench:search
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwrightは既定でローカルポート3162を使用します。既存のサーバーを検証する場合は `PLAYWRIGHT_BASE_URL` を指定します。配信に近いローカル検証では、ビルド後に `npx wrangler dev --config dist/server/wrangler.json --port 3163 --local` を起動し、そのURLを指定します。WindowsでlocalhostがIPv6だけで待ち受けている場合は `http://[::1]:3162` を指定できます。

`npm run validate:catalog` は識別子、スキーマ、関連先、出典URL形式とJavaScript構文を確認します。 `npm run test:search` は名称、辞書到達、独立して作成した曖昧表現、誤記、サジェスト、対象外の語を別々に出力します。 `node --expose-gc scripts/benchmark-search.mjs` でメモリを含む性能を測れます。 `node scripts/capture-evidence.mjs` で `outputs/quality` にキャプチャと通信記録を保存します。

## 構成

| 場所 | 内容 |
| --- | --- |
| `app/` | 一覧、詳細、プレビュー、運営方針 |
| `data/` | スキーマ、既存メタデータ、技術別の追加記事、検索辞書とインデックス |
| `samples/` | 既存サンプル、隔離プレビュー |
| `worker.ts`、`public/_headers` | Workerと静的ファイルの配信ヘッダー |
| `scripts/`、`tests/` | データの検査、検索評価、測定、ブラウザ回帰 |

[追加・修正ガイド](docs/editorial-guide.md)と[検収・バックログ・公開手順](docs/v2-release-review.md)を参照してください。

V2.1の変更・評価結果は [リリース検証](docs/v2.1-release-review.md) を参照してください。
