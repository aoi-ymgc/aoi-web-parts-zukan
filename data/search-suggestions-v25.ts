type Option = readonly [label: string, slug: string];

// Longer stems preserve the difference between an object and a partially entered task.
export const additionalSuggestionGroups: readonly { stems: readonly string[]; options: readonly Option[] }[] = [
  { stems: ["文字", "もじ", "テキスト", "文章"], options: [
    ["段落内の文字を中央に揃える", "css-text-align"],
    ["文字の色を変える", "css-color"],
    ["長い文字を一行で省略する", "css-ellipsis"],
    ["文字の間隔を調整する", "css-letter-spacing"],
    ["段落の行間を調整する", "css-line-height"],
    ["文字やリンクに下線を付ける", "css-text-decoration"],
    ["表示される文字を透明な状態から出す", "css-fade-in"],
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
];
