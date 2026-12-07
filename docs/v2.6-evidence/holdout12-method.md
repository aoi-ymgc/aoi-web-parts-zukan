# Holdout12 検索評価データセット作成手法メモ

- 作成日: 2026-12-07
- 作成方式: `synthetic-manual-by-independent-agent`（独立したQA評価データ作成エージェントによる完全手動・新規作成）
- 対象プロダクト: 青いウェブパーツ図鑑

## ブラインド隔離条件

- 参照したファイルは最小カタログ JSON（`catalog-minimal.json`、全1,043件の `slug` / `name` / `nameJa` / `category` / `description`）のみ。
- `data/`、`scripts/`、`app/`、`workers/`、`docs/`、および既存の `tests/search/v26-holdout*.json` は一切参照していない。
- 検索実装・辞書・スコア計算・既存テストケースから独立した状態で、日常的な日本語表現・入力途中プレフィックス・複数要件の合成・範囲外／曖昧／矛盾クエリ・現実的なタイプミスを新規設計した。
- すべての `expectedSlugs` および `roles[].expectedSlugs` は最小カタログ内の実在 `slug` と完全一致することを Node 検証スクリプトで確認済み。

## 件数内訳（合計 440 件）

### 1. `tests/search/v26-holdout12-natural.json`（240 件）
- `kind: "natural"`（ID: `h12-nat-001` .. `h12-nat-240`）
- カテゴリ別（各 40 件均等）:
  - `CSS`: 40 件
  - `HTML`: 40 件
  - `JavaScript`: 40 件
  - `UI・Webパーツ`: 40 件
  - `実務レシピ・パターン`: 40 件
  - `トラブル・比較・設計`: 40 件

### 2. `tests/search/v26-holdout12-supplement.json`（150 件）
- `kind: "suggest"`（96 件、ID: `h12-suggest-001` .. `h12-suggest-096`）
  - `group: "short-ja"`: 24 件（2〜4文字の日本語入力プレフィックス）
  - `group: "ascii-prefix"`: 24 件（3〜6文字の英語・CSS/HTML/JS/SVG構文プレフィックス）
  - `group: "partial-phrase"`: 48 件（6〜14文字の未完了日本語フレーズ）
- `kind: "composite"`（24 件、ID: `h12-comp-001` .. `h12-comp-024`）
  - 2〜3ロールを組み合わせた複合要件クエリ（完成レシピ該当および複数技術組み合わせ）
- `kind: "absent"`（30 件、ID: `h12-abs-001` .. `h12-abs-030`）
  - `group: "out-of-scope"`: 12 件
  - `group: "vague"`: 9 件
  - `group: "contradiction"`: 9 件

### 3. `tests/search/v26-holdout12-typo.json`（50 件）
- `kind: "typo"`（ID: `h12-typo-001` .. `h12-typo-050`）
- 英語スペルミス（編集距離1〜2）、カタカナ／ひらがな誤記（長音脱落・拗音／促音・濁点／半濁点誤り）、半角カタカナ・ローマ字入力の混在。

## 検証結果と SHA-256 ダイジェスト

- JSON 構文妥当性・UTF-8（BOMなし）・LF 改行: 全 3 ファイル合格
- 3 ファイル横断のクエリ重複（前後空白除去・小文字化後）: 0 件
- ID 重複: 0 件
- 全 `expectedSlugs` / `roles[].expectedSlugs` の最小カタログ照合: 全件一致

| ファイル | 件数 | SHA-256 |
| --- | ---: | --- |
| `tests/search/v26-holdout12-natural.json` | 240 | `2462b3d0c9479b11e10dd03abd2b15848f91794795436c48c6e214263670ee56` |
| `tests/search/v26-holdout12-supplement.json` | 150 | `bc045554936a9cfdab6720ab7146f2f16cb4ef5ff792e5a2f5ab6c8ac31d4ed9` |
| `tests/search/v26-holdout12-typo.json` | 50 | `b6e29ca7b8aaba5249944de3941ef2caa77d52c5d211a5e5cdc3bf35d7360cd5` |
