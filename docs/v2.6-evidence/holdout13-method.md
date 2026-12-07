# Holdout13 検索評価データセット作成手法メモ

- **作成日**: 2026-12-07
- **作成方式**: `synthetic-manual-by-independent-agent`（独立したQA評価データ作成サブエージェントによるブラインド作成）
- **対象カタログ**: `catalog-minimal.json`（全 1043 件の slug / name / nameJa / category / description のみ参照）

## ブラインド隔離条件

1. 参照したファイルは最小カタログ JSON（`catalog-minimal.json`）のみ。
2. プロジェクト内の `data/`・`scripts/`・`app/`・`workers/`・`docs/`・既存の `tests/search/v26-holdout*.json` は一切閲覧していない。
3. タイトルや要約の逐語コピーを避け、実務者・初学者が日常的に検索欄へ入力する自然な日本語表現、入力途中の部分文字列、複合要件、スコープ外／曖昧／矛盾クエリ、英字・カナ・ローマ字・半角混在のタイプミスを独立して設計した。
4. すべての `expectedSlugs` および `roles[].expectedSlugs` は `catalog-minimal.json` に存在する slug と完全一致することを自動検証済み。

## ファイル構成と件数

| ファイル | 種別 / 内訳 | 件数 | SHA-256 |
| --- | --- | ---: | --- |
| `tests/search/v26-holdout13-natural.json` | `natural`（6カテゴリ均等各40件: CSS / HTML / JavaScript / UI・Webパーツ / 実務レシピ・パターン / トラブル・比較・設計） | 240 | `58347aaf9cabbaa93737602388fe3aae3d4a51b2ecda32749e2e92182d544302` |
| `tests/search/v26-holdout13-supplement.json` | `suggest` 120件（`short-ja` 30 / `ascii-prefix` 30 / `partial-phrase` 60）、`composite` 24件、`absent` 30件（`out-of-scope` 12 / `vague` 9 / `contradiction` 9） | 174 | `665feeff41ae9d65ab539967e5d42ea03e28814ca6002cbbc05f38955494527f` |
| `tests/search/v26-holdout13-typo.json` | `typo`（英字スペルミス・カタカナ／ひらがな誤記・ローマ字／半角混在） | 60 | `465ae2e86bef9703c7612eafa27bea0444abb264c7f6bb843acf672ded27e4b1` |
| **合計** | — | **474** | — |

## 品質検証結果

- JSON 構文検証: 全3ファイル OK
- 文字コード・改行コード: UTF-8（BOM なし）・LF 統一 OK
- クエリ重複（トリム＋小文字正規化後）: 0 件
- ID 重複・連番整合: 0 件（`h13-nat-001..240` / `h13-suggest-001..120` / `h13-comp-001..024` / `h13-abs-001..030` / `h13-typo-001..060`）
- 全 `expectedSlugs` / `roles[].expectedSlugs` の実在性検証（対 `catalog-minimal.json`）: 全件合格
