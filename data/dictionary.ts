// Phrases in a group express the same signal, not complete queries.
export const intentGroups = {
  click: ["クリック", "押す", "押し", "タップ", "押され", "選んだとき", "クリックしたら"],
  scroll: ["スクロール", "読み進め", "下まで", "流し読み"],
  hover: ["ホバー", "マウスを乗せ", "カーソルを当て", "マウスオーバー", "カーソルを重ね"],
  image: ["画像", "写真", "サムネイル", "イメージ"],
  text: ["文字", "文章", "テキスト", "文言", "一文"],
  button: ["ボタン", "button", "押すところ"],
  form: ["フォーム", "入力欄", "問い合わせ欄"],
  show: ["表示", "見せ", "出てくる", "現れる", "浮かぶ", "現す", "出す"],
  hide: ["非表示", "隠す", "隠し", "消える", "消したい", "見えなく", "見せない", "出さない"],
  reveal: ["ふわっ", "フェード", "じわっ", "薄いところから", "徐々に見える", "じんわり", "うっすら", "徐々に濃く"],
  toggle: ["開閉", "たたむ", "畳む", "閉じる", "展開", "広げる", "開く"],
  center: ["中央", "真ん中", "ど真ん中", "センター"],
  horizontal: ["横並び", "横に並", "左右に並", "横一列", "一列に置", "隣り合わせ"],
  clip: ["はみ出", "横スクロール", "横に余分", "画面から飛び出"],
  truncate: ["省略", "点々", "三点", "三つの点", "点が3つ", "末尾に…"],
  sticky: ["追従", "ついてくる", "張り付", "貼り付", "sticky"],
  bottom: ["右下", "画面の下", "画面下", "下端", "最下部", "フッター"],
  mobile: ["スマホ", "スマートフォン", "携帯", "モバイル", "幅が狭", "小さい画面", "狭い幅", "縦持ち"],
  broken: ["効かない", "きかない", "動かない", "反応しない", "失敗", "できない", "出ない", "反映されない", "止まる", "動作しない"],
  magnify: ["拡大", "大きく", "ズーム", "一回り"],
  layers: ["重ね", "上に文字", "かぶせ", "重なり"],
} as const;

export const knownTypos: Readonly<Record<string, string>> = { "しわっと": "ふわっと" };

export const preferredSuggestions = [
  ["ふわっと表示する", "css-fade-in"], ["じわっと表示する", "css-fade-in"], ["ふわっと消える", "css-fade-out"],
  ["ふわっと下から出てくる", "scroll-reveal"], ["スクロールしたらふわっと出る", "scroll-reveal"],
    ["画像を中央に配置する", "css-center"], ["画像を同じ大きさにする", "css-object-fit"],
  ["画像の上に文字を重ねる", "css-image-overlay"], ["画像を拡大する", "css-hover-scale"],
  ["画像を順番に切り替える", "carousel"], ["画像を丸くする", "css-round-image"], ["画像をふわっと切り替える", "image-crossfade"],
  ["押したら開く", "accordion"], ["押したら色が変わる", "js-class-toggle"],
  ["押したら画像が切り替わる", "carousel"], ["押したら別の場所へ移動する", "html-anchor-link"],
  ["押したら背景が暗くなる", "modal"], ["横に並べたい", "css-flex-row"], ["横並びにする", "css-flex-row"], ["横並びをグリッドで作る", "css-grid-columns"],
  ["JavaScriptが動かない", "fix-click"], ["JavaScriptで要素を選ぶ", "js-query-selector"],
  ["文字を中央に揃える", "css-center"], ["文字を一行に省略する", "css-ellipsis"],
  ["文字が長いときに改行する", "css-overflow-wrap"], ["文字サイズを画面幅になじませる", "css-clamp"],
  ["文字をふわっと表示する", "css-fade-in"], ["文字の数字の幅を揃える", "css-tabular-nums"],
  ["セレクターとは", "term-selector"], ["セレクターの書き方", "term-selector"],
  ["スマホのときだけ消したい", "css-mobile-hide"], ["なんか横にはみ出る", "fix-horizontal-overflow"],
] as const;
