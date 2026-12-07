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
  ] },
  { stems: ["メニュー", "めにゅー", "ナビメニュー"], options: [
    ["複数のカテゴリを大きいメニューで見渡す", "mega-menu"],
    ["画面の横からメニューを出す", "drawer"],
    ["三本線を押すとナビを開く", "hamburger"],
    ["ボタンの直下に選択肢を出す", "dropdown"],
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
  { stems: ["文章が長い", "文が長い", "長すぎる文字", "長文の表示", "長いテキスト", "長い文字", "長い文章"], options: [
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
  { stems: ["るー", "るーぷ", "ループ", "繰り返し処理"], options: [
    ["回数を決めて処理を繰り返す", "js-statement-for"],
    ["条件を満たす間だけ繰り返す", "js-statement-while"],
    ["配列や一覧の要素を順に処理する", "js-for-of"],
  ] },
  { stems: ["冒頭", "ぼうとう", "ファーストビュー"], options: [
    ["ページ冒頭に主見出しと行動ボタンを置く", "hero"],
    ["企業・法人サービスの冒頭導入を作る", "recipe-service-hero"],
    ["ページやセクションのヘッダーを定義する", "html-header-element"],
  ] },
  { stems: ["faq", "よくある質問"], options: [
    ["質問を押して回答を開閉するアコーディオン", "accordion"],
    ["標準HTMLだけで質問と回答を開閉する", "html-details"],
    ["相談や手続きのFAQ一覧を作る", "recipe-consultation-faq"],
  ] },
  { stems: ["目次", "もくじ"], options: [
    ["ページ内の見出し一覧とジャンプ目次", "table-of-contents"],
    ["固定ヘッダーで見出しが隠れないページ内リンク", "recipe-anchor-header"],
    ["指定した見出しへリンクで移動する", "html-anchor-link"],
  ] },
  { stems: ["等幅", "とうはば", "ソースコード表示"], options: [
    ["改行と空白を保ったまま等幅で表示する", "html-pre"],
    ["文章中のプログラムコードを等幅で示す", "html-code"],
    ["コピーボタン付きのコード表示枠を作る", "code-block"],
  ] },
  { stems: ["個数", "こすう", "数量"], options: [
    ["プラスとマイナスで個数を増減する", "quantity-stepper"],
    ["数値だけを入力できるフォーム欄を作る", "html-input-number"],
    ["入力欄の値を数値として取得する", "js-input-value-as-number"],
  ] },
  { stems: ["箇条", "かじょう", "箇条書き"], options: [
    ["順番のない項目を点で並べる", "html-ul"],
    ["番号付きで手順や順序を並べる", "html-ol"],
    ["箇条書きマーカーの種類を変える", "css-list-style"],
  ] },
  { stems: ["幅", "はば", "横幅"], options: [
    ["画面幅に合わせて文字や要素サイズを滑らかに変える", "css-clamp"],
    ["親や候補のうち小さい幅を採用する", "css-value-min"],
    ["幅の最小値を確保する", "css-min-width"],
    ["幅の上限を決める", "css-max-width"],
  ] },
  { stems: ["高", "高さ", "たかさ"], options: [
    ["内容の高さに上限を付ける", "css-max-height"],
    ["内容量が少なくても高さを確保する", "css-min-height"],
    ["画面の高さいっぱいに合わせる", "css-value-dvh-svh-lvh"],
  ] },
  { stems: ["横", "よこ"], options: [
    ["複数の要素を横に並べる", "css-flex-row"],
    ["カード一覧を格子状に並べる", "css-grid-columns"],
    ["表だけを横にスクロールできるようにする", "css-overflow-inline"],
    ["ページが横にはみ出す原因を調べる", "fix-horizontal-overflow"],
  ] },
  { stems: ["横並び", "横並", "よこならび"], options: [
    ["複数の要素を横に並べる", "css-flex-row"],
    ["カード一覧を格子状に並べる", "css-grid-columns"],
    ["入りきらない横並び要素を折り返す", "css-flex-wrap"],
  ] },
  { stems: ["角", "角丸", "かどまる"], options: [
    ["要素や枠の角を丸める", "css-border-radius"],
    ["画像を丸く切り抜く", "css-round-image"],
  ] },
  { stems: ["隠", "かくす", "非表示", "消す", "消したい"], options: [
    ["初期状態で内容を隠す", "html-hidden-attribute"],
    ["スマホのときだけ要素を隠す", "css-mobile-hide"],
    ["要素がふわっと消える動きを作る", "css-fade-out"],
    ["装飾要素を音声読み上げから隠す", "html-aria-hidden"],
  ] },
  { stems: ["戻", "もどる", "もどす"], options: [
    ["長いページの先頭へ戻る固定ボタン", "back-to-top"],
    ["モーダルを閉じた後に元のボタンへフォーカスを戻す", "fix-focus-return"],
    ["戻る履歴を増やさずURLを更新する", "js-history-replace-state"],
  ] },
  { stems: ["動", "うごく", "アニメーション", "あにめーしょん"], options: [
    ["要素をふわっと表示する", "css-fade-in"],
    ["アニメーションの変化を段階ごとに書く", "css-platform-animation-keyframes"],
    ["変化の速度や緩急を調整する", "css-timing-function"],
    ["動きを減らす端末設定に対応する", "css-media-reduced-motion"],
  ] },
  { stems: ["押", "くりっく", "クリック", "タップ"], options: [
    ["クリックしたときに処理を実行する", "js-event-click"],
    ["押すたびにクラスを付け外しする", "js-class-toggle"],
    ["ボタンが反応しない原因を調べる", "fix-click"],
  ] },
  { stems: ["配列", "はいれつ"], options: [
    ["配列の基本と要素の扱い", "js-array"],
    ["配列の各要素を変換して新しい配列を作る", "js-map"],
    ["条件に合う要素だけを配列から抽出する", "js-filter"],
    ["配列の要素を1つの値へ集計する", "js-reduce"],
  ] },
  { stems: ["日付", "ひづけ"], options: [
    ["カレンダーから日付を選択するピッカー", "date-picker"],
    ["開始日と終了日の期間を選ぶ", "date-range-picker"],
    ["日付を見やすい形式に整える", "js-datetimeformat"],
    ["日付オブジェクトを作成して扱う", "js-date-constructor"],
  ] },
  { stems: ["カレンダー", "かれんだー"], options: [
    ["月間の予定や日付を一覧表示するカレンダー", "calendar-view"],
    ["カレンダーから日付を選択するピッカー", "date-picker"],
    ["開始日と終了日の期間を選ぶ", "date-range-picker"],
  ] },
  { stems: ["ボーダー", "ぼーだー"], options: [
    ["要素の境界線を描く", "css-border"],
    ["境界線の角を丸める", "css-border-radius"],
    ["要素の外側に寸法を変えない輪郭線を付ける", "css-outline"],
  ] },
  { stems: ["パディング", "ぱでぃんぐ"], options: [
    ["要素内側の余白を指定する", "css-padding"],
    ["書字方向に沿って左右の内側余白をまとめる", "css-logical-padding"],
  ] },
  { stems: ["マージン", "まーじん"], options: [
    ["要素外側の余白を指定する", "css-margin"],
    ["段落の前後余白をまとめて指定する", "css-logical-margin"],
    ["左右の余白を自動にして中央へ寄せる", "css-margin-inline-auto"],
  ] },
  { stems: ["トランジション", "とらんじしょん"], options: [
    ["スタイルが変化する時間を指定する", "css-transition-duration"],
    ["変化の進む速さや緩急を調整する", "css-timing-function"],
    ["トランジション終了後に処理を実行する", "js-event-transition-end"],
  ] },
  { stems: ["フレックス", "ふれっくす"], options: [
    ["複数の要素を横に並べる", "css-flex-row"],
    ["Flexの並びを縦・横に切り替える", "css-flex-direction"],
    ["入りきらないFlex項目を折り返す", "css-flex-wrap"],
    ["Flexの子が縮まず横にはみ出す原因を直す", "fix-flex-min-width"],
  ] },
  { stems: ["ポジション", "ぽじしょん"], options: [
    ["要素をどの基準で配置するか決める", "css-position"],
    ["画面上の同じ位置に固定する", "css-position-fixed"],
    ["スクロール途中で親の範囲内に貼り付ける", "css-sticky"],
  ] },
  { stems: ["オパシティ", "おぱしてぃ"], options: [
    ["要素の透明度を調整する", "css-opacity"],
    ["透明な状態からふわっと表示する", "css-fade-in"],
  ] },
  { stems: ["グラデーション", "ぐらでーしょん"], options: [
    ["背景に線形グラデーションを付ける", "css-gradient"],
    ["SVGの線形グラデーションを定義する", "svg-linear-gradient"],
  ] },
  { stems: ["フォーカス", "ふぉーかす"], options: [
    ["キーボード操作時だけフォーカス枠を表示する", "css-focus-visible"],
    ["中の入力欄にフォーカスしたとき親枠を強調する", "css-selector-focus-within"],
    ["モーダルを閉じた後に元のボタンへフォーカスを戻す", "fix-focus-return"],
  ] },
  { stems: ["プロミス", "ぷろみす"], options: [
    ["あとで完了する非同期処理を扱う", "js-promise"],
    ["複数の非同期処理の完了をまとめて待つ", "js-promise-all"],
    ["最初に終わった非同期処理の結果を使う", "js-promise-race"],
  ] },
  { stems: ["フェッチ", "ふぇっち"], options: [
    ["サーバーからデータを非同期に取得する", "js-fetch"],
    ["fetchでHTTPエラーが例外にならない理由と対策", "fix-fetch-status"],
    ["通信の応答ステータスが成功か確認する", "js-response-ok"],
  ] },
  { stems: ["バリデーション", "ばりでーしょん"], options: [
    ["入力内容に応じてエラーや成功を伝えるUI", "validation"],
    ["問い合わせフォームの入力を検証する", "recipe-contact-validation"],
    ["ブラウザ標準の検証状態を読み取る", "js-platform-form-validity-state"],
  ] },
  { stems: ["フォント", "ふぉんと"], options: [
    ["使える書体を優先順で指定する", "css-font-family"],
    ["文字の太さを指定する", "css-font-weight"],
    ["フォント読込中の文字表示を制御する", "css-value-font-display"],
  ] },
  { stems: ["アコーディオン", "あこーでぃおん"], options: [
    ["情報を折りたたんで必要なときだけ開くUI", "accordion"],
    ["標準HTMLだけで詳細を開閉する", "html-details"],
    ["注意事項やFAQの開閉を連動させる", "js-practice-accordion"],
  ] },
  { stems: ["カルーセル", "かるーせる"], options: [
    ["複数の画像やバナーを横に送るカルーセル", "carousel"],
    ["項目ごとにピタッと止まる横スクロール", "css-scroll-snap"],
  ] },
  { stems: ["スライダー", "すらいだー"], options: [
    ["つまみを動かして数値を調整するスライダー", "slider"],
    ["二つのつまみで範囲を指定するスライダー", "range-slider"],
    ["複数の画像やバナーを横に送るカルーセル", "carousel"],
  ] },
  { stems: ["ツールチップ", "つーるちっぷ"], options: [
    ["ホバーやフォーカス時に短い補足を表示する", "tooltip"],
    ["ボタンの近くに補助情報の小窓を浮かせる", "popover"],
  ] },
  { stems: ["ポップオーバー", "ぽっぷおーばー"], options: [
    ["ボタンの近くに補助情報の小窓を浮かせる", "popover"],
    ["標準HTMLのpopover属性で小窓を開く", "html-detail-popover-native"],
    ["ホバーやフォーカス時に短い補足を表示する", "tooltip"],
  ] },
  { stems: ["ボタン", "ぼたん"], options: [
    ["行動を明確に伝える基本ボタン", "button"],
    ["HTMLのbutton要素の基本とtype属性", "html-button"],
    ["送信中など処理中を示すローディングボタン", "loading-button"],
    ["画面隅に浮かせるフローティングボタン", "floating"],
  ] },
  { stems: ["リンク", "りんく"], options: [
    ["別ページや見出しへ移動するリンク", "html-anchor-link"],
    ["新しいタブで安全にリンクを開く", "html-link-target-blank"],
    ["固定ヘッダーで見出しが隠れないページ内リンク", "recipe-anchor-header"],
  ] },
  { stems: ["タブ", "たぶ"], options: [
    ["同じ階層の内容を切り替えて比較するタブUI", "tabs"],
    ["タブとパネルの状態をJavaScriptで同期する", "js-practice-tab"],
    ["選択中のタブを支援技術に伝える", "html-detail-aria-selected"],
  ] },
  { stems: ["カード", "かーど"], options: [
    ["関連情報をひとまとまりに見せるカードUI", "card"],
    ["カード一覧を格子状に並べる", "css-grid-columns"],
    ["重要な数値を大きく見せる数値カード", "metric-card"],
  ] },
  { stems: ["ダークモード", "だーくもーど"], options: [
    ["端末の明暗テーマ設定をCSSで読み取る", "css-media-color-scheme"],
    ["ライトとダークの色を一つの記述で切り替える", "css-value-light-dark"],
    ["配色スキームの対応を宣言する", "css-color-scheme"],
  ] },
  { stems: ["レスポンシブ", "れすぽんしぶ"], options: [
    ["画面幅ごとにCSSの条件を切り替える", "css-media-width-range"],
    ["親要素の幅に合わせてレイアウトを変える", "css-container"],
    ["スマホで表だけを横にスクロールさせる", "css-overflow-inline"],
  ] },
  { stems: ["ページ内リンク", "ぺーじないりんく", "ページないりんく", "アンカーリンク"], options: [
    ["同じページ内の見出しへ移動するリンク", "html-anchor-link"],
    ["固定ヘッダーで見出しが隠れないページ内リンク", "recipe-anchor-header"],
    ["移動先がヘッダーに隠れないよう余白を取る", "css-scroll-margin"],
    ["ページ内移動をなめらかにスクロールする", "css-platform-scroll-behavior"],
  ] },
  { stems: ["入力チェック", "にゅうりょくちぇ", "入力ちぇ"], options: [
    ["入力内容に応じてエラーや成功を伝えるUI", "validation"],
    ["問い合わせフォームの入力を検証する", "recipe-contact-validation"],
    ["未入力のまま送れない必須欄にする", "html-required-attribute"],
    ["ブラウザ標準の検証状態を読み取る", "js-platform-form-validity-state"],
  ] },
  { stems: ["スマホ画面幅", "画面幅", "がめんはば", "ブレイクポイント"], options: [
    ["スマホのときだけ要素を隠す", "css-mobile-hide"],
    ["モバイル端末での表示幅を正しく設定する", "html-viewport"],
    ["viewport未指定でメディアクエリが効かない原因を調べる", "fix-media-missing-viewport"],
    ["レイアウトを切り替える画面幅の目安", "term-breakpoint"],
  ] },
  { stems: ["ぼかし", "ぼかす", "すりガラス"], options: [
    ["要素や画像をぼかす", "css-value-blur"],
    ["背後の背景だけをすりガラス状にぼかす", "css-value-backdrop-filter"],
    ["明るさやぼかしなど視覚フィルターをかける", "css-filter"],
  ] },
  { stems: ["コピー", "こぴー", "クリップボード"], options: [
    ["コピーボタン付きのコード表示枠を作る", "code-block"],
    ["ボタンを押して文字をクリップボードへコピーする", "term-clipboard"],
    ["元データを壊さずにオブジェクトや配列を深く複製する", "js-structured-clone"],
  ] },
  { stems: ["背景", "はいけい"], options: [
    ["箱やページの背景色を変える", "css-background-color"],
    ["要素に背景画像を設定する", "css-background-image"],
    ["背景画像の表示サイズを調整する", "css-background-size"],
    ["背景に線形グラデーションを付ける", "css-gradient"],
  ] },
  { stems: ["中央", "ちゅうおう", "真ん中"], options: [
    ["要素や文字を縦と横の中央に揃える", "css-center"],
    ["Flexboxで要素を中央揃えにする", "css-flex-center"],
    ["左右の余白を自動にしてブロックを中央へ寄せる", "css-margin-inline-auto"],
  ] },
  { stems: ["保存", "ほぞん", "ストレージ"], options: [
    ["ブラウザに設定や状態を保存する（localStorage）", "term-local-storage"],
    ["タブを閉じるまで一時的に設定を保存する（sessionStorage）", "term-session-storage"],
  ] },
  { stems: ["通信", "つうしん", "リクエスト"], options: [
    ["サーバーからデータを非同期に取得する（fetch）", "js-fetch"],
    ["通信の応答ステータスが成功か確認する", "js-response-ok"],
    ["前の通信リクエストを途中で中断する", "js-abort-controller"],
  ] },
  { stems: ["音声", "おんせい", "オーディオ"], options: [
    ["標準操作で音声ファイルを再生する（audio）", "html-audio-element"],
    ["ボタンや画面の更新を音声読み上げで伝える", "html-aria-live"],
  ] },
  { stems: ["動画", "どうが", "ビデオ"], options: [
    ["再生操作付きのビデオプレーヤーを埋め込む", "video-player"],
    ["動画に字幕やキャプションを付ける", "html-video-tracks"],
    ["再生前に動画の表紙画像を表示する", "html-video-poster"],
  ] },
  { stems: ["印刷", "いんさつ"], options: [
    ["印刷時の用紙向けに表示を切り替える", "css-media-print"],
    ["印刷の用紙サイズと余白を指定する", "css-value-page"],
    ["印刷時に背景色の扱いを指定する", "css-value-print-color-adjust"],
  ] },
  { stems: ["関数", "かんすう"], options: [
    ["処理をまとめて再利用する関数を定義する", "js-function"],
    ["アロー関数で短く関数を書く", "js-arrow"],
    ["関数が外部変数を保持するクロージャの仕組み", "term-closure"],
  ] },
  { stems: ["変数", "へんすう"], options: [
    ["再代入できる変数を宣言する（let）", "js-let"],
    ["再代入しない定数を宣言する（const）", "js-const"],
    ["共通の色や余白をCSS変数で管理する", "css-variables"],
  ] },
  { stems: ["遅延", "ちえん"], options: [
    ["画面外の画像を遅延読み込みする", "html-img-loading"],
    ["指定時間だけ遅れて処理を実行する", "js-window-set-timeout"],
    ["連続入力を間引いて落ち着いてから実行する", "js-debounce"],
  ] },
  { stems: ["拡大", "かくだい", "ズーム"], options: [
    ["画像をクリックして手前で大きく表示する", "lightbox"],
    ["マウスを乗せたときに要素を少し拡大する", "css-hover-scale"],
    ["拡大や回転の基準点を指定する", "css-transform-origin"],
  ] },
  { stems: ["見出し", "みだし"], options: [
    ["文書の階層構造をh1〜h6の見出しで表す", "html-heading-elements"],
    ["見出し付きのセクションで内容を区切る", "html-section"],
    ["ページ内の見出し一覧と目次を作る", "table-of-contents"],
  ] },
  { stems: ["引用", "いんよう"], options: [
    ["まとまった引用文をブロックで示す", "html-blockquote"],
    ["文中の短い引用をインラインで示す", "html-q"],
    ["引用元の作品名や出典を示す", "html-cite"],
  ] },
  { stems: ["非同期", "ひどうき"], options: [
    ["async/awaitで非同期処理の完了を待つ", "js-async"],
    ["あとで完了する非同期処理をPromiseで扱う", "js-promise"],
    ["複数の非同期処理の完了をまとめて待つ", "js-promise-all"],
  ] },
  { stems: ["エラー", "えらー"], options: [
    ["読み込み失敗時のエラー画面と再試行UI", "error-state"],
    ["フォーム送信時のエラー要約と該当欄への移動", "recipe-error-summary"],
    ["処理中の例外をtry・catchで捕捉する", "js-try-catch"],
  ] },
  { stems: ["配置", "はいち", "レイアウト"], options: [
    ["要素をどの基準で配置するか決める（position）", "css-position"],
    ["要素や文字を縦と横の中央に揃える", "css-center"],
    ["複数の要素を横に並べる（Flexbox）", "css-flex-row"],
    ["カード一覧を格子状に並べる（Grid）", "css-grid-columns"],
  ] },
];
