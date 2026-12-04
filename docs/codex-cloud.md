# Codex Cloudでの開発と検証

## V2.3からの引き継ぎ

GitHubの `web-parts-zukan-v2.3` の先端 `e601763` から `web-parts-zukan-v2.4` を作成した。Cloudに初期配置された `main` 相当の `07102ba` はV2.3の成果を含まない。Cloud環境の保存済み設定を使う場合も、チェックアウトしたコミットを照合する。

```sh
# originがmainのみを追跡する初期チェックアウトで、一度実行する。
git remote set-branches --add origin web-parts-zukan-v2.3 web-parts-zukan-v2.4
git fetch origin
git status --short --branch
git switch web-parts-zukan-v2.4
git merge-base --is-ancestor e601763 HEAD
```

V2.3のソースと辞書は `app/`、`components/`、`data/`、`samples/` にある。データ検証で掲載1,000件、登録フレーズ4,418件、正規化・重複除外後4,352件を確認した。評価入力は `tests/search/`、評価スクリプトは `scripts/`、検証・検収・再開手順と圧縮した評価証跡は `docs/v2.3-*` にある。`README.md` と `AGENTS.md` から各手順を確認できる。 [V2.3検収記録](v2.3-release-review.md) [V2.3評価証跡](v2.3-evidence/)

## Linuxの開発環境

CloudではNode.js 24.22.3、npm 11.19.1、Playwright 1.62.1、Chromium 156.0.8078.79、Wrangler 4.170.0で確認した。依存は `package-lock.json` で固定される。旧ブランチの依存が初期配置されている場合も、対象ブランチに切り替えたあとに `npm ci` を実行する。

```sh
node --version
npm --version
npm ci
npm run verify
npm audit
```

Chrome、Firefox、WebKitのPlaywright同梱ブラウザを使用できる環境では、`npx --no-install playwright install chromium firefox webkit` で取得する。今回のCloudではブラウザ配布先が403を返したため、Chromiumは環境に同梱された実行ファイルを指定した。この変数はE2E、画面採取、サンプル描画に共通。変数を設定しない場合はPlaywright既定のChromiumを使う。FirefoxとWebKitの確認にはPlaywright対応のブラウザと、配布先への接続またはキャッシュ済みのブラウザが必要。

```sh
export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="$(command -v chromium)"
npx --no-install playwright --version
```

## ビルド済みWorkerでの検証

`npm run verify` でビルドしたWorkerを、次のコマンドで起動する。Miniflareの `Request.cf` はローカルの既定値を使用する。図鑑はこの値を参照しない。

```sh
CLOUDFLARE_CF_FETCH_ENABLED=false WRANGLER_WRITE_LOGS=false \
  npx --no-install wrangler dev --config dist/server/wrangler.json \
  --local --ip 127.0.0.1 --port 3163
```

別の端末で、必要に応じてChromiumの実行ファイルを再指定する。

```sh
export PLAYWRIGHT_BASE_URL=http://127.0.0.1:3163
npm run test:e2e
ZUKAN_EVIDENCE_DIR=outputs/quality/cloud/ui node scripts/capture-evidence.mjs
ZUKAN_EVIDENCE_DIR=outputs/quality/cloud/samples npm run test:samples
node scripts/check-browser-compat.mjs
```

最後のコマンドはFirefoxとWebKitの導入後に実行する。全件を順に開く2テストはCloudの処理時間に合わせて全体のタイムアウトを延長した。各URLと個別要素のアサーションは従来どおり行う。320px幅では検索例の最小幅で導入部が押し広げられたため、モバイル用グリッドの列がコンテナ内に収まるようにした。

Cloudではビルド済みWorkerに対するChromiumのE2Eが59件すべて通過した。1,000件の個別URL、検索、コピー、プレビュー隔離を含む。サンプル701本を2幅で描画し、1,402描画で自動検査の指摘は0件だった。本体は320〜1920pxの8幅で、通常操作中のページ例外と外部HTTPリクエスト、および詳細画面の横はみ出しが0件だった。`npm audit` は既知の依存脆弱性0件。ビルドには既存のソースマップとチャンクサイズの警告が出る。

## 検索評価とデータ品質

`npm run verify` はカタログの構造、検索回帰、Lint、型、ビルドを検証する。`npm run audit:catalog` で登録語の重複と件数を確認できる。`npm run test:references` は外部参照先への接続が必要。ネットワーク制限下の到達性エラーは、ページ側でのリンク切れと区別して記録する。

Windowsの作業ツリー名や絶対パスを用意する必要はない。比較対象を同じGit履歴から展開して、V2.3の固定評価を再計測できる。

```sh
mkdir -p outputs/quality/cloud
zukan_baselines=$(mktemp -d)
git worktree add --detach "$zukan_baselines/v212" 10e0a85
git worktree add --detach "$zukan_baselines/v22" 26842da
node scripts/compare-v23-search.mjs "$zukan_baselines/v212" "$zukan_baselines/v22" . \
  --final --details=outputs/quality/cloud/v23-recheck.json \
  > outputs/quality/cloud/v23-summary.json
git worktree remove "$zukan_baselines/v212"
git worktree remove "$zukan_baselines/v22"
rmdir "$zukan_baselines"
```

Cloudの再計測で、V2.3の自然文はTop 3・Top 5とも36/54（66.7%）、正式名はTop 1が2,956/2,956、誤入力はTop 5が10/10だった。自然文は既出評価の回帰結果。公開判定には、採点前に固定した新しい評価を使う。従来の公開目標は自然文Top 3が85%、Top 5が95%。 [評価の運用](v2.2-operations.md#検索評価) [V2.3の検収と公開判定](v2.3-release-review.md)

## デザイン資料

- Design Masterのクラウド版と品質基準を参照できる。Human Quality KnowledgeのREADMEとWeb・アプリ制作の検査フローは、権限のあるGoogle Driveから参照できた。Codex Localのワークスペースに置かれていた `DESIGN.md` と当時のファイル一式はCloudの初期配置に含まれていなかった。
- Anything Frontend Art Directionの公開版を参照できる。既存の画面では、検索、候補、結果、詳細への導線、和欧混植、余白、フォーカスとサンプルの操作を実画面で確認する。 [Anything Frontend Art Direction](https://github.com/RNA4219/anything-frontend-art-direction)
- プロジェクトの品質基準と過去の適用内容はリポジトリの資料でも確認できる。 [編集ガイド](editorial-guide.md) [V2.1検収](v2.1-release-review.md) [V2.2検収](v2.2-release-review.md) [V2.3検収](v2.3-release-review.md)

## Cloudflare Workersと本番権限

`worker.ts` と `public/_headers` が配信ヘッダーを定義する。生成された `dist/server/wrangler.json` は `nodejs_compat` と `ASSETS` を使い、D1、R2は未使用。生成設定の既定名は `sites-project`。本番向けの操作では `--name aoi-web-parts-zukan` を明示する。

```sh
WRANGLER_WRITE_LOGS=false npx --no-install wrangler versions upload --dry-run \
  --config dist/server/wrangler.json --name aoi-web-parts-zukan
```

Cloudで上のdry runが通過した。ローカルのWorkersランタイムでトップ、クエリ付きの運営方針、faviconがHTTPからHTTPSへ308で転送されることも確認した。Cloudflareのエッジでの挙動は配信前後に別途確認する。

過去の運用ではWranglerで対象Workerにバージョンをアップロードし、プレビュー検証後に配信した。最後の確認記録ではV2.1.2（Git `10e0a85`、Worker `fc7c755a-a3ec-4d06-a51a-05aad6c561b4`）が100%配信。今回のCloudでは `wrangler whoami` が未認証を返し、Cloudflare APIと本番URLへの接続もネットワーク設定で拒否された。配信履歴のライブ照合には、Cloud設定での接続許可と、対象アカウントの権限が必要。

Cloudから配信する場合は、`api.cloudflare.com` と検証対象のWorkersホストへの接続を許可し、対象アカウントに限定した `Workers Scripts: Edit` のAPIトークンをCloudのシークレットとして `CLOUDFLARE_API_TOKEN` に割り当てる。必要に応じて `CLOUDFLARE_ACCOUNT_ID` もCloud設定に登録する。トークン値はリポジトリやログに出力しない。設定後は `wrangler whoami` と `wrangler deployments list --name aoi-web-parts-zukan` で接続先と配信状況を確認し、公開判断は既存の手順に従う。 [プレビュー・公開・切り戻し](v2.2-operations.md#プレビューと本番) [CloudflareのAPIトークン認証](https://developers.cloudflare.com/workers/wrangler/commands/general/#authentication)

## V2.6の再開

GitHubの `web-parts-zukan-v2.6` の現在の先端を使用します。比較用に `f78a10a`、`10e0a85`、第3サイクルの開始コミット `d6c1507` を別々のworktreeに展開します。ビルド成果物を検収するときは `dist` を別のパスにコピーし、その中の `server/wrangler.json` でローカルWorkerを起動します。 [最新の検索・配信判断と再開工程](v2.6-resume.md)
