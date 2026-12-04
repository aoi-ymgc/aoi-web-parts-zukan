# 変更箇所の原典照合

50記事の検索表現を記事の目的・コードと照合した。下表では、意味条件と検索案内を変更した技術のうち9件をMDNの公開ソースでも照合した。ブラウザでの動作範囲はブラウザ試験と互換性情報で別に扱う。

| 技術 | 検索表現・役割の条件 |
| --- | --- |
| scrollbar-gutter | stableは従来型のスクロールバー用に余地を確保する。オーバーレイ型では余地を作らない。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/css/reference/properties/scrollbar-gutter/index.md) |
| overscroll-behavior | スクロールできる領域の端から祖先へ操作が伝わる連鎖を制御する。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/css/reference/properties/overscroll-behavior/index.md) |
| :placeholder-shown | 例示の文字を表示している入力要素自体を選択する。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/css/reference/selectors/_colon_placeholder-shown/index.md) |
| ::placeholder | 入力の例示文字を装飾する。適用できるプロパティには制限がある。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/css/reference/selectors/_doublecolon_placeholder/index.md) |
| removeEventListener() | イベントの種類と関数参照を揃え、登録時に指定したcaptureの値で解除する。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/api/eventtarget/removeeventlistener/index.md) |
| addEventListener()のonce | 登録後の最初の呼び出しでリスナーを外す。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/api/eventtarget/addeventlistener/index.md) |
| scrollend | 位置の更新がなくなりスクロールの操作が完了した段階。開始時から位置の更新がない場合は発生しない。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/api/element/scrollend_event/index.md) |
| 追従CTAのセーフエリア | env(safe-area-inset-bottom)で端末下側の安全領域をCSSの余白に反映できる。本文や操作対象と重なる症状はCTA実務記事、表示境界のちらつきは別のトラブル記事へ案内する。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/css/reference/values/env/index.md) |
| Clipboard.writeText() | 安全なコンテキストが必要。既存記事が扱う書き込みを明示する正式な呼び出し形を検索別名に加えた。 [MDN公開ソース](https://github.com/mdn/content/blob/main/files/en-us/web/api/clipboard/writetext/index.md) |

MDNのライセンス条件を確認し、追加フレーズと条件は各記事で試せる内容を基に日本語で執筆した。このサイクルで追加した第三者の文章、コード、画像は0件。既存1,000記事に含まれるコードの出自と利用許諾は記事単位の監査を継続する。 [MDN公開ソースのライセンス](https://github.com/mdn/content/blob/main/LICENSE.md) [既存の監査台帳](../article-review.csv)
