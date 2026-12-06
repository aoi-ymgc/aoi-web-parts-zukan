type Option = readonly [label: string, slug: string];
export type SuggestionFamily = {
  stems: readonly string[];
  options: readonly Option[];
};

export const practicalSuggestionFamilies: readonly SuggestionFamily[] = [
  { stems: ["ホバー", "ほばー", "マウスを乗せる", "カーソルを合わせる"], options: [
    ["マウスが乗った状態をCSSで指定する", "css-selector-hover"],
    ["カードをホバーで少し拡大する", "css-hover-scale"],
    ["キーボードでフォーカスした時も強調する", "css-focus-visible"],
    ["タッチ操作でホバーの色が残る問題を調べる", "fix-touch-hover"],
  ] },
  { stems: ["グリッド", "ぐりっど", "格子", "格子状"], options: [
    ["カード一覧を格子状に並べる", "css-grid-columns"],
    ["子要素の行を外側のグリッドと揃える", "css-grid-subgrid"],
    ["グリッドの列に幅の上下限を設ける", "css-grid-minmax"],
    ["カードが少ないとき空の列を畳む", "css-grid-auto-fit-fill"],
    ["領域に名前を付けてグリッドを組む", "css-grid-template-areas"],
  ] },
  { stems: ["メニュー", "めにゅー", "ナビメニュー"], options: [
    ["複数のカテゴリを大きいメニューで見渡す", "mega-menu"],
    ["画面の横からメニューを出す", "drawer"],
    ["三本線を押すとナビを開く", "hamburger"],
    ["ボタンの直下に選択肢を出す", "dropdown"],
    ["画面全体にナビを開く", "fullscreen-menu"],
  ] },
  { stems: ["ふっと出す", "すっと出す", "すっと表示", "表示のアニメーション", "出すときの動き"], options: [
    ["ふわっと表示する動きを作る", "css-fade-in"],
    ["要素が消える時の動きを作る", "css-fade-out"],
    ["動く速さを区間ごとに調整する", "css-timing-function"],
    ["表示が変わる時間を指定する", "css-transition-duration"],
  ] },
  { stems: ["閉じたとき", "閉じた後", "閉じる処理", "ダイアログを閉じる"], options: [
    ["標準ダイアログを閉じる", "html-dialog"],
    ["閉じた後に起点の操作へフォーカスを戻す", "fix-focus-return"],
    ["独自関数から案内モーダルを開閉する", "js-practice-modal"],
  ] },
  { stems: ["二重登録", "二重実行", "処理が二回", "イベントが重複"], options: [
    ["ボタンを一回押すと処理が二回呼ばれる", "fix-double-event"],
    ["一回だけ実行されるリスナーを登録する", "js-event-listener-once"],
    ["登録したリスナーを解除する", "js-event-listener-remove"],
  ] },
  { stems: ["次のステップ", "次の入力へ進む", "ステップ入力", "段階に分ける", "入力を分ける"], options: [
    ["確認と完了のあるフォームにする", "multi-step-application"],
    ["入力内容を見直して確定する", "recipe-form-review"],
    ["進行中の手順を強調する", "stepper"],
  ] },
  { stems: ["下に固定", "下に案内", "下にボタンを置く", "画面下のボタン", "追従ボタン"], options: [
    ["画面下に追従する案内ボタンを置く", "recipe-sticky-cta"],
    ["スマホで相談しやすいCTAを置く", "recipe-mobile-consultation"],
    ["固定CTAバーを追加する", "sticky-cta-bar"],
    ["ページの途中だけ固定ボタンを表示する", "js-practice-cta"],
  ] },
  { stems: ["前の検索", "検索結果が古い", "検索で前の応答を止める", "検索を続けて打つ", "通信を止める"], options: [
    ["遅く届いた応答で検索結果が戻るのを防ぐ", "fix-stale-response"],
    ["前回の取得をAbortControllerで取り消す", "js-abort-controller"],
    ["入力の間隔に応じて検索の開始を待つ", "js-debounce"],
  ] },
  { stems: ["開いている状態", "開いているかどうか", "開閉状態", "ひらいてる"], options: [
    ["開閉の状態を支援技術に伝える", "html-aria-expanded"],
    ["操作ボタンとその対象をARIAで結ぶ", "html-detail-aria-controls"],
    ["標準HTMLで詳細の開閉を管理する", "html-details"],
    ["FAQの各項目の開閉パターンを見る", "accordion"],
  ] },
  { stems: ["今見ている", "いま読んでいる章", "読んでいる章", "現在位置の目次", "現在地を表示"], options: [
    ["現在の項目にaria-currentを付ける", "html-aria-current"],
    ["見えている章に合わせてナビを切り替える", "js-practice-scrollspy"],
    ["上と横の目次に現在の章を示す", "scroll-linked-page"],
  ] },
  { stems: ["画面に入る", "画面に入ったら", "見えたら", "見える範囲", "交差を監視"], options: [
    ["交差の判定や割合を読み取る", "js-platform-observer-entry"],
    ["要素が見えてから表示する", "scroll-reveal"],
    ["見えている章に連動させる", "scroll-linked-page"],
  ] },
  { stems: ["文章が長い", "文が長い", "長すぎる文字", "長文の表示"], options: [
    ["長い文字を一行で省略する", "css-ellipsis"],
    ["表示する行数を決めて以降を省く", "css-line-clamp"],
    ["枠からこぼれる単語を折り返す", "css-overflow-wrap"],
  ] },
  { stems: ["申込フォーム", "申込欄を作る", "申込の入力欄", "お申し込み欄", "記入欄"], options: [
    ["入力欄に項目名を付ける", "html-label"],
    ["複数の入力をグループにする", "html-fieldset"],
    ["問い合わせフォームの入力を検証する", "recipe-contact-validation"],
    ["確認画面に進める申し込みを作る", "multi-step-application"],
  ] },
  { stems: ["テーマ色", "テーマの色を変える", "テーマの切り替え", "ページの配色", "テーマカラー"], options: [
    ["共通の配色をCSS変数で管理する", "css-variables"],
    ["現在位置に合わせて配色の組を変更する", "js-practice-theme"],
    ["端末で選ばれたライト・ダークの希望を扱う", "css-media-color-scheme"],
    ["ライトとダークの色を一つの記述で選ぶ", "css-value-light-dark"],
  ] },
  { stems: ["写真のサイズ", "写真を同じ幅にする", "画像を同じ大きさ", "写真の縦横比", "サムネイル揃え"], options: [
    ["枠の縦横比を決める", "css-aspect-ratio"],
    ["写真を枠に収めながらサイズを揃える", "css-object-fit"],
    ["写真のどこを基準に切り抜くか決める", "css-object-position"],
  ] },
  { stems: ["送信前", "送る前に確認", "フォームの送信", "送信ボタンを押す"], options: [
    ["送信の既定動作を止める", "js-event-prevent-default"],
    ["入力を確認してから送信する", "recipe-form-review"],
    ["送信のイベントを拾って検証する", "js-event-submit"],
    ["通常の送信手順をプログラムから始める", "js-form-request-submit"],
  ] },
  { stems: ["通信の失敗", "fetchのエラー", "リクエストが失敗", "応答のエラー"], options: [
    ["応答のステータスを調べる", "js-response-ok"],
    ["fetchでHTTPの失敗が例外にならない原因を調べる", "fix-fetch-status"],
    ["失敗をtry・catchで扱う", "js-try-catch"],
  ] },
  { stems: ["枠", "枠線", "わく"], options: [
    ["要素の境界線を描く", "css-border"],
    ["要素の外側に寸法を変えない輪郭線を付ける", "css-outline"],
    ["境界線の角を丸める", "css-border-radius"],
  ] },
  { stems: ["回転", "かいてん", "傾ける"], options: [
    ["要素を決めた角度だけ回転する", "css-rotate"],
    ["回転や拡大の基準点を決める", "css-transform-origin"],
    ["SVG図形を回転・変形する", "svg-transform"],
  ] },
  { stems: ["縦書", "縦書き", "たてがき"], options: [
    ["文章を縦書き・横書きに切り替える", "css-writing-mode"],
    ["縦書きの中の英数字の向きを整える", "css-text-orientation"],
    ["縦書きの中で数字を横に並べる", "css-value-text-combine-upright"],
  ] },
  { stems: ["じこ", "時刻", "時間を選ぶ"], options: [
    ["時刻をブラウザの入力欄で選ぶ", "html-input-time"],
    ["時間ピッカーで時刻を選択する", "time-picker"],
    ["日付と時刻をまとめて入力する", "html-input-datetime-local"],
  ] },
  { stems: ["ふと", "太字", "文字の太さ"], options: [
    ["文字の太さを指定する", "css-font-weight"],
    ["文中の重要な箇所をマークアップで示す", "html-strong"],
  ] },
  { stems: ["字下", "字下げ", "インデント"], options: [
    ["段落の1行目を字下げする", "css-text-indent"],
    ["空白や改行の扱いを指定する", "css-white-space"],
  ] },
  { stems: ["透明", "とうめい", "半透明", "透け"], options: [
    ["要素の透明度を調整する", "css-opacity"],
    ["透明な色を指定する", "css-value-transparent"],
    ["マスクで段階的に透過させる", "svg-mask"],
  ] },
  { stems: ["省略", "しょうりゃく", "三点"], options: [
    ["長い文字を1行で省略する", "css-ellipsis"],
    ["指定した行数で文字を省略する", "css-line-clamp"],
  ] },
];
