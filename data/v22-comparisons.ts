
import { aliases, cssRef, type Entry } from "./schema.ts";

type ValueComparison = {
  id: string; name: string; title: string; phrases: string; meaning: string;
  html: string; css: string; result: string; change: string; caution: string;
  property: string; related: string[];
};

const comparisons: ValueComparison[] = [
  {
    id: "object-fit", name: "object-fit: contain vs cover", title: "画像の全体表示と切り抜きを比較する",
    phrases: "containとcoverの違い|画像を枠内に全部表示|商品写真の端を切りたくない|画像の余白を残すか埋めるか|object-fitの値を比べたい|写真の表示枠を埋めたい",
    meaning: "同じ寸法の枠で、画像全体を収める contain と、枠を埋めて余りを切る cover を見比べます。",
    html: `<div class="fit-compare">
  <figure><figcaption><code>contain</code> · 全体を収める</figcaption>
    <img src="__IMAGE__" alt="中央に円と左右に帯がある横長の比率見本"></figure>
  <figure><figcaption><code>cover</code> · 枠を埋める</figcaption>
    <img src="__IMAGE__" alt="同じ横長の見本を正方形の枠に表示"></figure>
</div>`,
    css: `.fit-compare { display: flex; flex-wrap: wrap; gap: 12px 20px; }
.fit-compare figure { margin: 0; }
.fit-compare figcaption { margin-block-end: 5px; }
.fit-compare img { display: block; inline-size: 120px; block-size: 120px; background: #e6edf5; box-sizing: border-box; border: 1px solid #b9c8d8; object-fit: contain; }
.fit-compare figure + figure img { object-fit: cover; }`,
    result: "左は両端まで見えて上下に余白ができ、右は枠が埋まって左右の帯が切れます。",
    change: "inline-size と block-size で枠の寸法を変え、object-position で残したい位置を指定します。",
    caution: "商品、図面、ロゴなど端まで情報がある画像には、切り抜きで消える内容がないか確認します。",
    property: "object-fit", related: ["css-object-fit", "css-aspect-ratio", "html-img"],
  },
  {
    id: "overflow", name: "overflow: hidden vs auto", title: "枠から出た部分を切る場合とスクロールさせる場合を比較する",
    phrases: "hiddenとautoの違い|あふれる文字を隠すかスクロールするか|オーバーフローの値の違い|スクロールバーを必要なときだけ表示|枠からはみ出す説明を最後まで読む",
    meaning: "同じ高さの領域で、外を切って手動スクロールを無効にする hidden と、必要ならスクロールできる auto を比較します。",
    html: `<div class="overflow-compare">
  <section><h3><code>hidden</code></h3><div><p>必要書類を控えと照合してください。</p><p>お届け先に変更がある場合は窓口へお知らせください。</p></div></section>
  <section><h3><code>auto</code></h3><div tabindex="0" role="region" aria-label="スクロールできるお知らせ"><p>必要書類を控えと照合してください。</p><p>お届け先に変更がある場合は窓口へお知らせください。</p></div></section>
</div>`,
    css: `.overflow-compare { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); gap: 16px; max-inline-size: 29rem; }
.overflow-compare h3 { font-size: 1rem; margin: 0 0 4px; }
.overflow-compare section div { overflow: hidden; height: 75px; padding: 8px; border: 1px solid #a3b4a8; background: #eef3ed; }
.overflow-compare section + section div { overflow: auto; }
.overflow-compare p { margin: 0 0 10px; }`,
    result: "左は続きが切れ、右はTabで領域に移動してスクロールできます。",
    change: "height で縦の表示領域を変えます。縦だけ方向を指定する場合は overflow-y を使います。",
    caution: "重要な文章や操作を hidden で切りません。画像など視覚上だけ切りたい内容に使います。",
    property: "overflow", related: ["fix-horizontal-overflow", "table", "css-scroll-snap"],
  },
  {
    id: "justify-content", name: "justify-content: center vs space-between", title: "横並びの中央配置と両端配置を比較する",
    phrases: "centerとspace-betweenの違い|左右の端を揃えて間を開けたい|ボタンをまとめて中央にしたい|横並びの間隔を比べる|justify-contentの値が分からない",
    meaning: "余った幅を左右に均等に置く center と、要素間に置く space-between を比べます。",
    html: `<div class="spacing-compare">
  <p><code>center</code> · まとまりを中央へ</p>
  <div><span>戻る</span><span>確認</span></div>
  <p><code>space-between</code> · 両端へ</p>
  <div><span>戻る</span><span>確認</span></div>
</div>`,
    css: `.spacing-compare { max-inline-size: 28rem; }
.spacing-compare p { margin: 8px 0 4px; }
.spacing-compare div { display:flex; justify-content:center; gap:8px; background:#eaf0f7; padding:6px; }
.spacing-compare div:last-child { justify-content:space-between; }
.spacing-compare span { display:inline-block; padding:4px 10px; color:#193d61; background:#fff; }`,
    result: "上は2項目が中央にまとまり、下は左右の両端に項目が移動します。",
    change: "最後の値を space-around にすると、各項目の周りに余白が配分されます。",
    caution: "余った幅がない場合は間隔が広がりません。縦方向の中央位置には、軸を確認して align-items も検討します。",
    property: "justify-content", related: ["css-flex-row", "css-flex-center", "css-gap"],
  },
  {
    id: "position", name: "position: relative vs absolute", title: "通常の配置を保つ relative と重ねる absolute を比較する",
    phrases: "relativeとabsoluteの違い|親の中で絶対位置に置く|文字を重ねたら後の文章が上に来る|通常の配置から外す|positionの基準が知りたい",
    meaning: "relative は元の場所を残したまま移動でき、absolute は通常の流れから離れて配置されます。",
    html: `<div class="position-compare">
  <section><h3><code>relative</code></h3><span>案内</span><p>次の項目</p></section>
  <section><h3><code>absolute</code></h3><span>案内</span><p>次の項目</p></section>
</div>`,
    css: `.position-compare { display:flex; flex-wrap:wrap; gap:12px; }
.position-compare section { inline-size: 144px; padding: 8px; position: relative; background:#eff1f6; border:1px solid #bfcbdf; }
.position-compare h3 { font-size:1rem; margin:0 0 8px; }
.position-compare span { display:inline-block; position:relative; inset-inline-start:12px; padding-inline:5px; background:#c5d7eb; }
.position-compare section + section span { position:absolute; inset-inline:auto 8px; inset-block-end:8px; }
.position-compare p { margin:4px 0 0; }`,
    result: "左はラベルの高さを取って次の項目が下に来ます。右ではラベルが親の下端に重なります。",
    change: "親の position: relative を変更したとき、右のラベルの位置をどの要素が決めるか確認します。",
    caution: "絶対配置は他の文字や操作を覆うことがあります。文字拡大や狭い幅で重なる場合は通常の配置に戻します。",
    property: "position", related: ["css-sticky", "css-image-overlay", "fix-stacking"],
  },
];

const exampleImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 86'%3E%3Cpath fill='%231e6273' d='M0 0h180v86H0z'/%3E%3Cpath fill='%23f5dfb2' d='M10 10h18v66H10zm142 0h18v66h-18z'/%3E%3Ccircle fill='%23acd9cf' cx='90' cy='43' r='29'/%3E%3C/svg%3E";

export const v22Comparisons: Entry[] = comparisons.map((item) => ({
  kind: "sample",
  slug: "compare-" + item.id,
  name: item.name,
  nameJa: item.title,
  topics: ["CSS", "実務向けレシピ"],
  level: "初級",
  description: item.meaning,
  aliases: aliases(item.phrases),
  code: { html: item.html.replaceAll("__IMAGE__", exampleImage), css: item.css },
  example: item.meaning,
  expected: item.result,
  change: item.change,
  caution: item.caution,
  reference: cssRef + "Reference/Properties/" + item.property,
  related: item.related,
}));
