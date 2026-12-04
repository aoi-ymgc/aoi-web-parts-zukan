# Webパーツ図鑑

やりたい見た目や動き、困っている症状、コードの断片から探せるWeb制作の逆引き辞典です。検索と入力候補はブラウザ内の辞書を使います。運用にはReact、vinext、Vite、Cloudflare Workersを使用し、実行可能な見本は原則としてHTML、CSS、Vanilla JavaScriptで作成しています。

[Webパーツ図鑑を開く](https://aoi-web-parts-zukan.aoiroymgc.workers.dev/)

## 開発

Node.jsとnpmを使います。以下のコマンドはNode.js 22.18以降を想定しています。スクリプトはNode.jsの型除去機能を使います。Node.js 22.13〜22.17を使う場合は `--experimental-strip-types` を有効にしてください。 [Node.jsの変更記録](https://nodejs.org/en/blog/release/v22.18.0)

```sh
npm ci
npx --no-install playwright install chromium
npm run dev
```

Playwrightは既定でポート3162を使用します。手元で起動したビルド済みWorkerや検証用プレビューに対して実行する場合は、`PLAYWRIGHT_BASE_URL` を指定します。ローカルWorker、評価、検証用プレビュー、本番更新、切り戻しの手順は[運用ガイド](docs/v2.2-operations.md)にあります。

Codex Cloudでは[V2.3からの引き継ぎとLinuxでの検証手順](docs/codex-cloud.md)を参照してください。Playwrightのブラウザをダウンロードできない環境では、`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` にインストール済みChromiumの実行ファイルを指定できます。

## 検証

```sh
npm run validate:catalog
npm run test:search
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

- 掲載データと検索フレーズの棚卸しは `node scripts/audit-catalog.mjs` を使います。登録総数、正規化後の重複除外数、共有辞書を確認できます。
- 独立評価は辞書・検索実装を確定したあとに `node scripts/evaluate-v22-holdout.mjs` で集計します。現在のセットの構成だけを確認する場合は `--manifest` を付けます。
- 実データと負荷用データの処理時間、索引の生成時間、メモリは `node --expose-gc scripts/benchmark-search.mjs` で測定できます。
- `node scripts/render-samples.mjs` でサンプル、`node scripts/capture-evidence.mjs` で本体画面と通信の記録を保存します。保存先は `ZUKAN_EVIDENCE_DIR` で指定できます。

データ編集後は `npm run generate:catalog` で一覧と検索用の要約を再生成します。`npm run dev`、`npm run typecheck`、`npm run build` の実行前にも自動生成されます。詳細本文とサンプルは詳細を開いたときにブラウザが読み込みます。

`npm run verify` はデータ、検索回帰、Lint、型、ビルドを順に検証します。参照先は `npm run test:references`、描画と予想出力は `npm run test:samples`、未登録の最終評価は `npm run test:search:independent -- --gate` で確認します。

## 構成

| 場所 | 内容 |
| --- | --- |
| `app/`、`components/` | 一覧、検索入力、詳細、プレビュー、運営方針 |
| `data/` | 記事スキーマ、技術別の掲載データ、検索辞書、索引の作成 |
| `samples/` | 既存サンプル、実務向けの別版、隔離プレビュー |
| `worker.ts`、`public/_headers` | Worker応答と静的ファイルの配信ヘッダー |
| `scripts/`、`tests/` | データ検査、検索評価、計測、ブラウザ回帰 |

[追加・修正ガイド](docs/editorial-guide.md) · [検証と配信の運用](docs/v2.2-operations.md) · [V2.1のリリース検証](docs/v2.1-release-review.md)

V2.2の独立検索評価、検証用URLと本番判断は [V2.2公開候補の検証](docs/v2.2-release-review.md) を参照してください。

V2.4の検索設計、4版の比較、検証結果、再開手順を記録しています。V2.4は検証版で、本番の最終確認記録はV2.1.2です。 [検索設計](docs/v2.4-search.md) [V2.4検収](docs/v2.4-release-review.md) [V2.3検収](docs/v2.3-release-review.md)

## V2.5の検証記録

V2.4を起点とした検索監査、全記事の検索用データ、開発比較、新規の固定評価、回帰と再開地点を記録しています。本番公開は保留です。 [全1,000件の整備・最新の再開手順](docs/v2.5-progress.md) [初回のV2.5検収](docs/v2.5-search.md) [検索評価の監査](docs/v2.5-audit.md)

## V2.6の作業版

曖昧な日本語の採点、入力途中の候補、JavaScript実務パターンを追加しました。4種類の完成例では操作、処理フロー、状態の確認、コードの取得ができます。公開判断と次に再開する工程は最新の検収記録にあります。 [検索設計](docs/v2.6-search.md) · [実務パターン](docs/v2.6-practice.md) · [第3サイクルの検収と再開](docs/v2.6-resume.md)
