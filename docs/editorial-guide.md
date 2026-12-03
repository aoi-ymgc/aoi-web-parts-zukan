# 技術記事と検索辞書を更新する

## 技術記事

1. 同じ目的を扱うID、用語、既存の代替実装を検索する。既存の記事の説明で解決できる場合は追記する。
2. `data/html.ts`、`css.ts`、`js.ts`、`extra.ts` の対応するファイルに追加する。 `data/schema.ts` の `Entry` を基準にする。
3. 正式名と日本語名、使う場面、どの値を操作すると何が変わるか、失敗条件、正規の参照先を入れる。理由のある技術カテゴリを複数選べる。
4. 同じ目的の別解は関連IDと比較文で結び、どちらが導入しやすいか、依存、互換性、キーボード操作を説明する。
5. `npm run validate:catalog`、`npm run test:search` と対象のブラウザ試験を実行する。

```ts
const entry: Entry = {
  slug: "html-example-topic",
  kind: "sample",
  name: "技術の正式名",
  nameJa: "利用者が分かる日本語名",
  topics: ["HTML"],
  level: "初級",
  description: "この技術でできること",
  aliases: ["初心者の表現", "別名", "入力しそうな表現"],
  code: { html: "<p>内容</p>" },
  example: "どの場面で使うか",
  expected: "実行すると何が見えるか",
  change: "値や属性を変えた結果",
  caution: "導入時に注意が必要な条件",
  reference: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/p",
};
```

`concept` は snippet、language、expected を必須とし、外部環境が要る例を説明する。 `troubleshooting` は before、after、diagnosis、language を必須とし、発生条件と切り分けの手順を示す。利用場面や配信要件が異なるレガシーのjQuery、Sass、WordPressは現代の代替も記載する。

## 検索辞書

- 言い回しは具体的な操作、対象、症状から書く。英語正式名、カタカナ、誤記、コード断片を混ぜる。共有の表記ゆれは `data/dictionary.ts` で管理する。
- 複数の語が揃ったときだけ意味を判断できる場合は `data/semantic-routes.ts` に対応する語の組と技術ID、理由を追加する。汎用語だけで結果が出ないか確認する。
- レガシーの自然文ルールは `data/legacy.ts` にある。変更は既存テストの11表現でも確認する。
- `tests/search/holdout.mjs` は開発・回帰用。最終評価用に使う文は `tests/search/final-holdout.mjs` などへ分け、正規化した入力が製品辞書と一致した場合は最終指標から外す。評価集合を調整に使ったら次の集合を用意する。
- 失敗は再現用の合成入力、期待IDと許容できる別解、上位候補、原因仮説、変更、再検証日を記録する。辞書・評価ファイルに個人情報・業務文書を収録しない。

## サンプル、出典、検証

- MDN、WHATWG、W3C、TC39、ライブラリ公式を参照し、説明とサンプルは自分の言葉と独自コードで作る。外部素材を使う場合は権利者、URL、ライセンス、必要な表示を記事に明記する。
- 外部通信、外部フォント、追跡、認証情報、実在の顧客データをサンプルに入れない。FetchはResponseや手元の静的な値で代替できる。
- サンプル実行とコピー用コードを同じ記事データから作る。DOMを変更する例はキーボードと初期状態を確認し、アニメーションは `prefers-reduced-motion` を確認する。
- 固定の実行結果があるJavaScript例はHTMLと出力をブラウザで照合する。プレビューを提供できない環境の例は理由、前提、期待結果を記す。構文確認と実動確認を区別する。
- プレビューの素材URL、権限、ヘッダーが増える変更は `worker.ts` と `samples/preview.ts` の両方を確認する。iframeに `allow-same-origin` やトップ遷移許可を追加しない。

## V2.1の更新先

- HTML・CSS・JavaScriptの実務記事はそれぞれ `data/practice-html.ts`、`data/practice-css.ts`、`data/practice-js.ts` へ追加する。レシピ・保守・修正例は `data/practice-recipes.ts`、共同で使う検索の手がかりは `data/practice-intents.ts` を使う。
- 実務例の別版は `samples/variants.ts` へ追加する。操作可能な調整値を列挙し、単独HTMLをコピーして調整結果と一致するか確認する。
- `node scripts/render-samples.mjs` は2幅の画像と実行結果のレポートを保存する。アニメーションや入力後の表示は対象操作を実ブラウザで確認する。
