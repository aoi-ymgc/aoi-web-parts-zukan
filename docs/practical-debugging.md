# 実務デバッグ：第1弾

既存のカタログをそのまま使い、トップの「デバッグ練習」から実務フローへ移動できるようにした。検索には Call Stack と Scope を追加した。既存のイベント停止・二重実行の解説からも練習へ移動できる。実務テクニックは既存記事を重複量産せず、操作と観察の違いが分かる見本を優先した。

## 受け入れ条件

- デモ2本、ヒント・解答・調査メモ。クリックで変数と呼び出しスタックを確認でき、二重登録の修正前/後が 2/1、4/2、6/3 と再現すること。
- Chrome/Edge、320px、キーボード、記事との往復、配信ヘッダー、公開確認。
- 固定 Holdout13 を回帰として利用。比較対象は実本番のコード `55a7ab0`。新規テーマは評価用の表現を別立てにし、既存ベンチの成績と混同しない。
- 任意コードの貼り付けや実行、外部API、利用者のデータ保存は入れない。固定コードを別ファイルに置き、DevToolsからソース行を見つけやすくした。

## 続きの順序

1. 未使用の評価を用意し、呼び出し元の自然文（前段・親・一つ前など）と、DOMが変わる原因の調査を別の意図として改善。複数条件での完答と未掲載の誤提示も別に測る。
2. CSS上書きと DOM属性変更を練習に追加。症状→停止箇所→証拠→確認操作の導線を維持する。既存のDevTools記事と重複させない。
3. Figma挙動の再現表・確認用TSV、エラー検索の導線を追加。それからローカル専用AST解析を検討。汎用プレイグラウンドは隔離・通信制限・停止・リソース管理が実証できるまで公開しない。

一次資料： [Chrome デバッグ](https://developer.chrome.com/docs/devtools/javascript/) / [Chrome ブレークポイント](https://developer.chrome.com/docs/devtools/javascript/breakpoints/) / [Edge ブレークポイント](https://learn.microsoft.com/en-us/microsoft-edge/devtools/javascript/breakpoints) / [MDN リスナー登録](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener)。確認日 2026-12-10。
