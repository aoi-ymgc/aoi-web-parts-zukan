# Holdout10 検索評価データセット作成手法メモ

- **作成日**: 2026-12-07
- **作成主体**: 独立QA評価データセット作成エージェント（`method: "synthetic-manual-by-independent-agent"`）
- **対象プロダクト**: 青いウェブパーツ図鑑（最小カタログ 1,043 件ベース）

## 1. ブラインド隔離（Isolation）方針

評価の独立性を担保するため、以下の隔離ルールを厳守して作成した。

1. **参照許可ファイル**: 親エージェントから提供された最小カタログ `catalog-minimal.json`（`slug`, `name`, `nameJa`, `category`, `description` のみ）のみを参照した。
2. **参照禁止領域**: `data/`, `scripts/`, `app/`, `workers/`, `docs/`, `tests/search/v26-holdout*.json` 配下のファイルは一切参照していない。
3. **クエリ設計方針**: タイトルや要約の丸写しを避け、制作現場の開発者・デザイナー・初学者が日常的に入力する自然な日本語（質問・課題・制約・レスポンシブ・JSなし・アクセシビリティ等）、入力途中のサジェスト入力、複数要件の複合相談、範囲外・曖昧・矛盾ケース、現実的な誤字・タイポを独立に執筆した。
4. **正解スラッグ検証**: すべての `expectedSlugs` および `roles[].expectedSlugs` が `catalog-minimal.json` に完全一致で存在することをスクリプトで自動検証した。

## 2. 生成ファイルと件数内訳（合計 440 件）

### 2.1 `tests/search/v26-holdout10-natural.json`（240 件）
- `kind: "natural"`（ID: `h10-nat-001` .. `h10-nat-240`）
- カテゴリ均等配分（各 40 件 × 6 カテゴリ）:
  - `CSS`: 40 件
  - `HTML`: 40 件
  - `JavaScript`: 40 件
  - `UI・Webパーツ`: 40 件
  - `実務レシピ・パターン`: 40 件
  - `トラブル・比較・設計`: 40 件

### 2.2 `tests/search/v26-holdout10-supplement.json`（150 件）
- `kind: "suggest"`: 96 件（ID: `h10-suggest-001` .. `h10-suggest-096`）
  - `short-ja`（2〜4 文字の日本語プレフィックス）: 24 件
  - `ascii-prefix`（3〜6 文字の英語・構文プレフィックス）: 24 件
  - `partial-phrase`（6〜14 文字の未完日本語フレーズ、句点なし）: 48 件
- `kind: "composite"`: 24 件（ID: `h10-comp-001` .. `h10-comp-024`）
  - 2〜3 ロールを組み合わせた複合要件クエリ（完成レシピ該当ケースおよび単一完成レシピ非該当の複数技術組み合わせケースを含む）
- `kind: "absent"`: 30 件（ID: `h10-abs-001` .. `h10-abs-030`、すべて `expectedSlugs: []`）
  - `out-of-scope`（対象外技術・バックエンド・DB・クラウド等）: 12 件
  - `vague`（具体要件のない抽象的・感覚的な要望）: 9 件
  - `contradiction`（同時に成立しない自己矛盾要件）: 9 件

### 2.3 `tests/search/v26-holdout10-typo.json`（50 件）
- `kind: "typo"`（ID: `h10-typo-001` .. `h10-typo-050`）
- 英語スペルミス（編集距離 1〜2）、カタカナ・ひらがな誤記（長音脱落/過剰・促音/濁点・文字転置）、ローマ字・半角カタカナ混在入力を網羅。

## 3. SHA-256 ダイジェストと形式検証

すべての JSON ファイルについて、UTF-8（BOM なし）・LF 改行・JSON 構文妥当性・全ファイル横断のクエリ重複ゼロ・ID 重複ゼロ・全スラッグ存在確認を実施済み。

| ファイル | 件数 | SHA-256 |
| --- | ---: | --- |
| `tests/search/v26-holdout10-natural.json` | 240 | `9f9ea3bb3bc672e4f89829af30e9ba43955a51ee67da61cca5c904b32df22822` |
| `tests/search/v26-holdout10-supplement.json` | 150 | `256c8330e9a403702063c4937b47b79c2dc00d92ef26a3a41ff17a8fdf34b2c9` |
| `tests/search/v26-holdout10-typo.json` | 50 | `56c38f2a39227b5c02ea029597e905ac23c666645d863320a01a9ef3ca0e6208` |
