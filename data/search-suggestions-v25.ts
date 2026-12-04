type Option = readonly [label: string, slug: string];

// Longer stems preserve the difference between an object and a partially entered task.
export const additionalSuggestionGroups: readonly { stems: readonly string[]; options: readonly Option[] }[] = [
  { stems: ["文字", "もじ", "テキスト", "文章"], options: [
    ["文字を中央に揃える", "css-center"],
    ["文字を一行に省略する", "css-ellipsis"],
    ["文字が長いときに改行する", "css-overflow-wrap"],
    ["文字の色を変える", "css-color"],
    ["文字の間隔を調整する", "css-letter-spacing"],
    ["段落の行間を調整する", "css-line-height"],
    ["文字やリンクに下線を付ける", "css-text-decoration"],
  ] },
  { stems: ["折り返し", "おりかえし", "改行"], options: [
    ["長いURLや単語を枠内で折り返す", "css-overflow-wrap"],
    ["入りきらないボタンやカードを次の行へ送る", "css-flex-wrap"],
    ["長い単語の途中で改行する", "css-word-break"],
    ["書いた改行や空白を保って表示する", "css-white-space"],
    ["折り返してよい位置をHTMLで指定する", "html-wbr"],
  ] },
  { stems: ["余白", "よはく", "すき間", "隙間", "間隔"], options: [
    ["並んだ部品の間だけに余白を付ける", "css-gap"],
    ["箱の外側に余白を付ける", "css-margin"],
    ["枠から文字までの内側に余白を付ける", "css-padding"],
    ["本文の行間を広げる", "css-line-height"],
    ["移動先が固定ヘッダーに隠れないよう余白を取る", "css-scroll-margin"],
  ] },
  { stems: ["ダイアログ", "だいあろぐ", "モーダル", "もーだる", "確認窓"], options: [
    ["HTML標準のダイアログを開く", "html-dialog"],
    ["本文の手前に入力や詳細を表示する", "modal"],
    ["削除などを確定する前に確認する", "confirmation-dialog"],
    ["ボタンの近くに補足を出す", "popover"],
  ] },
  { stems: ["必須", "ひっす", "未入力", "空欄"], options: [
    ["未入力のまま送れない欄にする", "html-required-attribute"],
    ["問い合わせフォームの入力内容をチェックする", "recipe-contact-validation"],
    ["入力エラーの要約から該当する欄へ移動する", "recipe-error-summary"],
    ["間違えた欄の近くに説明を表示する", "validation"],
  ] },
  { stems: ["フォームが送れない", "送信できない"], options: [
    ["フォームが送れない原因を調べる", "fix-submit"],
    ["送信ボタンのクリックと送信イベントを区別する", "js-event-submit"],
    ["入力内容のエラーを画面で伝える", "recipe-error-summary"],
  ] },
  { stems: ["通知", "つうち", "お知らせ"], options: [
    ["操作の完了を短く知らせて自動で消す", "toast"],
    ["重要な警告を本文に残す", "alert"],
    ["取り消しボタン付きの通知を出す", "snackbar"],
    ["画面の更新を読み上げで知らせる", "html-aria-live"],
    ["未読と過去のお知らせをまとめて見る", "notification-center"],
  ] },
  { stems: ["表", "ひょう", "テーブル"], options: [
    ["項目を行と列に並べて比較する", "table"],
    ["金額や日付で行を並べ替える", "sortable-table"],
    ["入力した条件で表の行を絞る", "filterable-table"],
    ["画面が狭い時に表だけ横にスクロールする", "recipe-plan-comparison"],
    ["表で読み上げる行や列の見出しを指定する", "html-table-scope"],
  ] },
  { stems: ["スクロール", "すくろーる", "スクロールする", "スクロールに合わせ"], options: [
    ["スクロール位置や量を取得する", "js-event-scroll"],
    ["見出しまでスクロールして移動する", "js-scroll-into-view"],
    ["スクロールで要素が見えた時に表示する", "scroll-reveal"],
    ["表示中の章をナビに反映する", "js-practice-scrollspy"],
    ["読んでいる章に合わせて背景色を変える", "js-practice-theme"],
    ["ページ途中から案内ボタンを表示する", "js-practice-cta"],
    ["スクロールが止まった時点を検知する", "js-event-scroll-end"],
  ] },
  { stems: ["色を変える", "色を変えたい", "配色"], options: [
    ["本文や見出しの色を変える", "css-color"],
    ["箱やページの背景色を変える", "css-background-color"],
    ["選んだ状態に合わせて配色を変える", "js-practice-theme"],
    ["好きな色を選べる入力欄にする", "color-picker"],
  ] },
  { stems: ["読み上げ", "読み上げを", "よみあげ"], options: [
    ["ボタンの意味を読み上げ用に指定する", "html-aria-label"],
    ["更新された結果を読み上げる", "html-aria-live"],
    ["エラーや補足を入力欄に関連付ける", "html-aria-describedby"],
    ["文のまとまりを一度で読み上げる", "html-detail-aria-atomic"],
  ] },
  { stems: ["影", "かげ", "影を付ける"], options: [
    ["カードの枠に影を付ける", "css-shadow"],
    ["文字の輪郭に影を付ける", "css-text-shadow"],
    ["枠の内側に影を付ける", "css-value-inset-box-shadow"],
  ] },
  { stems: ["空白", "くうはく", "空白を"], options: [
    ["入力文字の前後の余分な空白を削除する", "js-string-trim"],
    ["先頭の空白だけを削除する", "js-string-trim-start"],
    ["末尾の空白だけを削除する", "js-string-trim-end"],
    ["空白や改行を入力どおりに表示する", "css-white-space"],
  ] },
  { stems: ["data-", "データ属性", "でーた属性", "dataset"], options: [
    ["選択、開閉、対象の識別子をdata属性に入れる", "js-practice-data"],
    ["HTMLに独自のdata属性を設定する", "html-data-attributes"],
    ["JavaScriptでdata属性の値を取得する", "js-dataset"],
    ["現在の配色をdata-themeで切り替える", "js-practice-theme"],
  ] },
];
