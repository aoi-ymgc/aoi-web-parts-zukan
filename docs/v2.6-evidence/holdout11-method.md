# Holdout11 検索評価データセット作成手法メモ

- **作成日**: 2026-12-07
- **作成方式**: `synthetic-manual-by-independent-agent`（独立した QA 評価データ作成サブエージェントによる新規作成）
- **対象**: 青いウェブパーツ図鑑 検索評価用 Holdout11 フィクスチャ一式（計 440 件）

## 1. ブラインド隔離条件

データ漏洩および既存検索実装・既存ホールドアウトへの過学習を防ぐため、作成プロセスでは以下を厳守した。

- 参照したファイルは最小カタログ JSON（`catalog-minimal.json`、全 1,043 記事の `slug` / `name` / `nameJa` / `category` / `description` のみ）に限定した。
- `data/`、`scripts/`、`app/`、`workers/`、`docs/`、および既存の `tests/search/v26-holdout*.json` は一切参照していない。
- クエリはカタログのタイトル・要約の丸写しを避け、制作者・初学者の自然な日本語表現、入力途中のサジェスト入力、現実的な誤字・脱字・表記揺れ、複数要件の複合クエリ、および対象外・曖昧・矛盾クエリを独立に設計した。

## 2. データセット構成・件数

| ファイル | 種別 (`kind`) | 内訳 (`category` / `group`) | 件数 |
| --- | --- | --- | ---: |
| `tests/search/v26-holdout11-natural.json` | `natural` | `CSS`: 40 / `HTML`: 40 / `JavaScript`: 40 / `UI・Webパーツ`: 40 / `実務レシピ・パターン`: 40 / `トラブル・比較・設計`: 40 | 240 |
| `tests/search/v26-holdout11-supplement.json` | `suggest` | `short-ja`: 24 / `ascii-prefix`: 24 / `partial-phrase`: 48 | 96 |
| `tests/search/v26-holdout11-supplement.json` | `composite` | 複数要件（2〜3 ロール構成） | 24 |
| `tests/search/v26-holdout11-supplement.json` | `absent` | `out-of-scope`: 12 / `vague`: 9 / `contradiction`: 9 | 30 |
| `tests/search/v26-holdout11-typo.json` | `typo` | 英語スペルミス・カタカナ／ひらがな誤記・ローマ字／半角カナ混在 | 50 |
| **合計** | | | **440** |

## 3. 検証結果

Node.js スクリプトにより 3 つの JSON ファイル全体に対して以下を機械検証し、すべて合格した。

- 有効な JSON 構文、UTF-8（BOM なし）、LF 改行（CR なし）
- 全 3 ファイル横断での ID 重複 0 件（一意 ID 計 440 件）
- 全 3 ファイル横断でのクエリ重複 0 件（前後空白除去・小文字化後に一意クエリ計 440 件）
- すべての `expectedSlugs` および `roles[].expectedSlugs` が `catalog-minimal.json` 内に完全一致で存在し、各配列内の重複も 0 件
- `absent` の全 30 件で `expectedSlugs: []` を確認

## 4. SHA-256 ダイジェスト

| ファイル | バイト数 | SHA-256 |
| --- | ---: | --- |
| `tests/search/v26-holdout11-natural.json` | 75,503 | `fa08c0aa2bdebb26c7835da1f4e866f5f38d4c60e0ba808136329297a6a70abc` |
| `tests/search/v26-holdout11-supplement.json` | 48,856 | `e1d49320019cb964aa71e02cf93c37497d98a937129fe88e35561f5b4a81eb99` |
| `tests/search/v26-holdout11-typo.json` | 9,221 | `22b79baacb43f4e641ee8bf2aaaa8d523ee4b7996fb329112113d3d38497007c` |
