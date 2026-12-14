# 初心者向けのクラス指定とID検索の検証（2026-12-14）

基準は origin/main の 7ed38e64b6d0dadca6a0651252796ce5f71ce40f。掲載は1,052件から1,054件。既存の詳細度・null・実行順の解説と、単独で試せる2例を相互にリンクした。検索ロジックの変更はない。

## 症状からの入口

| 入力 | 変更前の1位 | 変更後の1位 |
| --- | --- | --- |
| CSSを書いたのに反映されない | fix-specificity | beginner-css-class-match |
| JavaScript が要素を見つけられない | fix-script-order | beginner-js-id-match |
| CSSでクラスを指定しても効かない | fix-specificity | beginner-css-class-match |
| クラス名を付けたのに色が変わらない | fix-specificity | beginner-css-class-match |
| getElementByIdでnullになる | js-get-element-by-id | 同じ。新しい実例は2位 |
| IDを指定したのに要素が取れない | js-get-element-by-id | beginner-js-id-match |
| CSSが効かない | fix-specificity | 同じ |
| Cannot read properties of null | fix-null | 同じ |

上記は開発用の確認で、登録語を含む。未知の入力に対する精度の推定には使わない。

## 固定回帰

- scripts/evaluate-v26-holdout.mjs の --regression で v26-holdout13-{natural,supplement,typo}.json を使用。評価用コピーをGitのLF原本と照合し、スクリプト内の3つのSHA-256に一致。474件、除外なし。正答の初出順位は全件不変。
- 自然文240件は前後ともTop1 207件（86.25%）、Top3 236件（98.33%）、Top5 240件（100%）。MRR 0.9225、nDCG@5 0.8992。誤入力57/60、サジェストは入力115/120、候補153/163。複合15/24、誤提示12/30も変化なし。
- 初版で候補153/164、nDCG@5 0.8985になったため、JS記事の見出しと検索語をID指定の症状に絞った。最終版で候補リストが変わったのはカウントダウンの2位削除と queySelector の4位追加のみ。
- scripts/evaluate-search.mjs の --baseline-corpus に基準版を指定した8,240件は前後のJSONが同一。既存のGit検索語3件の未到達などは残る。現行の正式名等は3,117/3,117、登録語は4,880/4,883。

## ローカル確認

npm run verify でカタログ・検索生成物・検索回帰・Lint・型・ビルドが完了。vinextのソースマップとルート判定等の警告あり。開発サーバーはlocalhostのIPv6で待ち受けたため、PLAYWRIGHT_BASE_URL=http://localhost:3162 を指定。CSPは維持し、開発用Reactのeval警告を確認した。

Chrome 158で beginner-recipes、beginner-symptoms、search-ready、search-filters、v26-search の14件、Edge 159で前2ファイルの5件が成功。新規2件は320pxで検索、詳細、プレビュー、すべてコピー、単独HTML、クラスの移動・ID指定の誤り、関連解説との往復を確認。コピーしたHTMLからのHTTP通信と実行例外は検出なし。全ブラウザ全件の検証や公開判定は対象外。
