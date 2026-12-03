
import { aliases, type Code, type Entry, type Topic } from "./schema.ts";

type Recipe = {
  id: string; name: string; title: string; purpose: string; phrases: string;
  html: string; css: string; javascript?: string;
  expected: string; change: string; caution: string; reference: string; related: string[];
  topics?: Topic[]; comparison?: string;
};

const recipes: Recipe[] = [
  {
    id: "form-review", name: "Form review step", title: "入力内容を確認してから確定する",
    purpose: "入力・確認・完了を順に表示し、訂正で戻っても入力値を引き継ぎます。",
    phrases: "送る前に入力内容を見せたい|問い合わせフォームの確認画面|確認してから送信ボタン|入力ミスに気づいたら前の画面へ戻す|送信後に受付完了を表示|二段階の申し込みフォーム|確認画面に入力した値を出す|フォームの値を残して戻る",
    html: `<section class="visit-review">
  <h2>相談時間を選ぶ</h2>
  <form>
    <label>希望する時間
      <select name="slot" required>
        <option value="">選択してください</option>
        <option>午前</option><option>午後</option>
      </select>
    </label>
    <button type="button" data-review>入力内容を確認</button>
  </form>
  <section data-check hidden>
    <h3 tabindex="-1">入力内容をご確認ください</h3>
    <dl><dt>希望する時間</dt><dd></dd></dl>
    <div><button type="button" data-return>時間を変更</button>
      <button type="button" data-complete>この内容で確定</button></div>
  </section>
  <section data-done hidden>
    <h3 tabindex="-1">操作が完了しました</h3>
    <p>この見本は画面の切り替えを示します。選択内容は送信されません。</p>
  </section>
</section>`,
    css: `.visit-review { max-inline-size: 30rem; padding: clamp(16px, 4vw, 30px); border-block: 1px solid #c1cbd7; background: #f2f5f9; color: #152c43; }
.visit-review :is(h2, h3, dl) { margin: 0 0 16px; }
.visit-review label { display: grid; gap: 5px; max-inline-size: 15rem; }
.visit-review select { min-block-size: 44px; padding-inline: 8px; font: inherit; }
.visit-review button { min-block-size: 44px; padding: 8px 14px; margin: 10px 6px 0 0; border: 1px solid #365370; background: #fff; color: #152c43; }
.visit-review :is([data-review], [data-complete]) { background: #173d5d; color: #fff; }
.visit-review dd { margin: 0; font-weight: 650; }
.visit-review :focus-visible { outline: 2px solid #006758; outline-offset: 3px; }`,
    javascript: `document.querySelectorAll(".visit-review").forEach((root) => {
  const form = root.querySelector("form");
  const select = form.elements.namedItem("slot");
  const review = root.querySelector("[data-check]");
  const done = root.querySelector("[data-done]");
  function showReview() {
    if (!form.reportValidity()) return;
    review.querySelector("dd").textContent = select.value;
    form.hidden = true;
    review.hidden = false;
    review.querySelector("h3").focus();
  }
  form.addEventListener("submit", (event) => { event.preventDefault(); showReview(); });
  form.querySelector("[data-review]").addEventListener("click", showReview);
  root.querySelector("[data-return]").addEventListener("click", () => {
    review.hidden = true;
    form.hidden = false;
    select.focus();
  });
  root.querySelector("[data-complete]").addEventListener("click", () => {
    review.hidden = true;
    done.hidden = false;
    done.querySelector("h3").focus();
  });
});`,
    expected: "午前または午後を選び、確認、変更、確定へ進めます。",
    change: "selectの選択肢を置き換え、増やす項目は確認欄にも同じ名前と値を表示します。",
    caution: "実際の受付ではサーバー側検証を行い、成功応答の後に完了を表示します。送信に失敗した場合は入力内容を保持します。",
    reference: "https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constraint-validation",
    related: ["recipe-contact-validation", "html-label", "validation", "fix-submit"],
    topics: ["フォーム", "JavaScript", "UI・Webパーツ"],
    comparison: "ページ内切り替えは訂正の移動が短く、独立した確認ページは戻る操作や再読み込みに備えた状態管理が必要です。",
  },
  {
    id: "conditions-disclosure", name: "Offer conditions disclosure", title: "適用条件と注意事項を読み落としにくくする",
    purpose: "申し込み前の重要条件と、開いて読める補足情報を近くに掲載します。",
    phrases: "金融系LPの注意書き|注釈を小さくしすぎたくない|キャンペーンの対象条件を見せる|申し込み前に確認事項を出す|アスタリスクから注意事項へ飛ぶ|補足を開閉して見せる|申込条件を目立たせる|重要事項をCTAの近くに置く",
    html: `<section class="terms-sheet" aria-label="資料請求の条件">
  <header><p>資料請求</p><h2>お申し込み前にご確認ください</h2></header>
  <dl><dt>対象</dt><dd>法人向けサービスの導入を検討中の方</dd>
    <dt>ご案内</dt><dd>資料は選択した受け取り方法でご確認いただけます。</dd></dl>
  <details><summary>受け取り方法の補足</summary><p>部署内で共有する場合は、ご利用の端末で閲覧できる形式をお選びください。</p></details>
  <p class="terms-sheet-note">掲載内容は架空のサービスを使った表示例です。</p>
</section>`,
    css: `.terms-sheet { max-inline-size: 42rem; color: #203348; }
.terms-sheet header { padding: 16px; background: #e9edf3; }
.terms-sheet :is(h2,p) { margin: 0; }
.terms-sheet h2 { font-size: clamp(1.125rem, 3vw, 1.45rem); }
.terms-sheet dl { display: grid; grid-template-columns: minmax(4rem, auto) 1fr; gap: 8px 14px; margin: 14px 0; }
.terms-sheet dt { font-weight: 650; padding-inline-start: 8px; }
.terms-sheet dd { margin: 0; }
.terms-sheet summary { display: list-item; padding-block: 10px; min-block-size: 44px; cursor: pointer; }
.terms-sheet details p { padding: 0 12px 12px; }
.terms-sheet .terms-sheet-note { border-block-start: 1px solid #b8c5ce; padding-block-start: 8px; color: #4a5a70; }`,
    expected: "重要な条件は初期表示され、補足はキーボードからも開閉できます。",
    change: "dt と dd を対にして追加します。対象条件は該当リンクの近くに置きます。",
    caution: "申し込めるかどうかを左右する条件は開閉欄に隠さず、本文から読める状態にします。",
    reference: "https://design-system.service.gov.uk/components/details/",
    related: ["html-details", "html-dl", "recipe-plan-comparison", "recipe-sticky-cta"],
  },
  {
    id: "service-grid", name: "Responsive service grid", title: "サービス紹介を画面幅に応じて並べ替える",
    purpose: "比較する項目の最低幅を決め、列を置けるときは横並び、狭いときは一列にします。",
    phrases: "サービス紹介を横並びにしたい|スマホでカードを縦に積む|画面に入る数だけタイルを並べる|カード一覧の幅を揃える|企業サイトの事業紹介一覧|数が増えても崩れないグリッド|二段組を一列に変えたい",
    html: `<section class="studio-services" aria-label="製作サービス">
  <h2>製作のご相談</h2>
  <ul>
    <li><h3>サイトの新規制作</h3><p>掲載内容の整理から、公開に向けた実装までご相談いただけます。</p></li>
    <li><h3>既存ページの改修</h3><p>更新のしづらさやスマートフォンでの読みづらさを確認します。</p></li>
    <li><h3>社内資料の整備</h3><p>手順や定型の説明が伝わるように情報を整理します。</p></li>
  </ul>
</section>`,
    css: `.studio-services h2 { margin: 0 0 12px; font-size: 1.4rem; }
.studio-services ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 12px 18px; list-style: none; padding: 0; margin: 0; }
.studio-services li { border-block-start: 2px solid #426052; padding: 10px 4px 0; }
.studio-services h3 { margin: 0 0 4px; font-size: 1rem; color: #183b30; }
.studio-services p { margin: 0; max-inline-size: 32ch; color: #394a45; }`,
    expected: "幅に応じて列数が変わり、掲載順に読み進められます。",
    change: "12rem を、内容を読める最小幅に調整します。項目は li を追加します。",
    caution: "表示順をCSSで組み替えると読み上げ順とずれる場合があるため、優先順はHTMLで決めます。",
    reference: "https://www.w3.org/TR/css-grid-2/#auto-repeat",
    related: ["css-grid-columns", "css-gap", "css-min-inline-zero", "feature-list"],
    topics: ["CSS", "レスポンシブ"],
    comparison: "列幅をそろえるならGridが適します。自然な内容幅で折り返すタグ一覧にはFlexboxが扱いやすいです。",
  },
  {
    id: "anchor-header", name: "Anchor navigation with sticky header", title: "固定ヘッダーに見出しが隠れないページ内目次",
    purpose: "目次をスクロール内に残し、選択した見出しをその下へ移動させます。",
    phrases: "目次が上についてくる|ページ内リンクのあと見出しが隠れる|料金セクションまで飛びたい|固定ナビの高さだけずらす|長いLPの目次を作る|同じページで任意の場所へスクロール|アンカーの到着位置を調整",
    html: `<div class="manual-panel">
  <nav aria-label="利用案内の目次"><a href="#manual-prepare">準備</a> <a href="#manual-visit">当日の流れ</a> <a href="#manual-contact">変更</a></nav>
  <section id="manual-prepare"><h2>準備</h2><p>予約番号と必要書類をお手元にご用意ください。</p></section>
  <section id="manual-visit"><h2>当日の流れ</h2><p>受付で予約番号をお知らせください。</p></section>
  <section id="manual-contact"><h2>変更</h2><p>日程変更は予約画面で手続きできます。</p></section>
</div>`,
    css: `.manual-panel { max-block-size: 225px; overflow: auto; scroll-padding-block-start: 52px; border: 1px solid #b3c7ba; }
.manual-panel nav { position: sticky; inset-block-start: 0; display: flex; flex-wrap: wrap; gap: 4px 12px; background: #edf3ea; padding: 0 12px; }
.manual-panel a { display: inline-flex; align-items: center; min-block-size: 44px; color: #1c4531; }
.manual-panel section { min-block-size: 150px; padding: 12px; }
.manual-panel h2, .manual-panel p { margin: 0 0 6px; }
.manual-panel :target { background: #f1f5ec; }`,
    expected: "目次のリンクを押すと対応する項目へ移動し、見出しが目次の下に表示されます。",
    change: "各リンクの href とセクションの id を対にします。目次の高さに合わせて52pxを調整します。",
    caution: "文字を拡大して目次が折り返す幅でも見出しが読めるか確認します。",
    reference: "https://www.w3.org/TR/css-scroll-snap-1/#scroll-padding",
    related: ["html-anchor-link", "css-sticky", "css-scroll-margin", "table-of-contents"],
    topics: ["HTML", "CSS", "レスポンシブ"],
  },
  {
    id: "consultation-faq", name: "Consultation FAQ", title: "来店・オンライン相談のFAQ",
    purpose: "予約前と当日の質問を用途で分け、各回答はネイティブの開閉パーツにします。",
    phrases: "予約のよくある質問をまとめる|質問をクリックしたら回答を開く|JSなしのLPのFAQ|質問を章ごとに分けたい|回答を複数開いて読み比べる|オンライン相談の質問一覧|detailsでFAQを作る",
    html: `<section class="consult-faq" aria-label="相談のよくある質問">
  <h2>相談のよくあるご質問</h2>
  <h3>予約前</h3>
  <details><summary>オンラインでも相談できますか？</summary><p>予約時に「オンライン」をお選びください。</p></details>
  <details><summary>日程を変更できますか？</summary><p>予約確認画面から、空いている日程へ変更できます。</p></details>
  <h3>相談当日</h3>
  <details><summary>何を準備すればよいですか？</summary><p>相談内容が分かる資料があれば、お手元にご用意ください。</p></details>
</section>`,
    css: `.consult-faq { max-inline-size: 40rem; color: #303b2d; }
.consult-faq h2 { font-size: 1.45rem; margin: 0 0 12px; }
.consult-faq h3 { margin: 12px 0 3px; font-size: .95rem; color: #4e603d; }
.consult-faq details { border-block-start: 1px solid #bec9b5; }
.consult-faq summary { min-block-size: 44px; padding: 8px 10px; font-weight: 620; cursor: pointer; }
.consult-faq details[open] { background: #eff3e9; }
.consult-faq p { margin: 0; padding: 0 16px 12px; }`,
    expected: "質問ごとに回答を開閉でき、別の項目を開いても先の回答を読めます。",
    change: "相談フローに合わせて h3 を付け、質問と回答を一組ずつ追加します。",
    caution: "申込条件や問い合わせ窓口はFAQを開かなくてもたどれる場所に置きます。",
    reference: "https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element",
    related: ["html-details", "accordion", "recipe-conditions-disclosure", "recipe-service-process"],
    topics: ["HTML", "UI・Webパーツ"],
  },
  {
    id: "media-text", name: "Media and text section", title: "写真と文章をPCで横、スマホで縦に並べる",
    purpose: "説明に沿う写真の枠と文章を、余白を含めて幅に合うように配置します。",
    phrases: "画像と説明を横に並べる|PC左右でスマホ上下|文章の左に写真を置きたい|小さい画面では画像を上にする|デザインカンプの二列を実装|画像と見出しの縦位置を揃える|企画ページの写真付き紹介",
    html: `<section class="paper-tour">
  <figure><div class="paper-tour-placeholder" aria-hidden="true">店舗写真の位置</div><figcaption>写真を差し替える位置と比率を確認する見本です。</figcaption></figure>
  <div><h2>相談窓口のご案内</h2><p>入口から受付まで段差の少ない経路があります。到着後は予約番号をお知らせください。</p></div>
</section>`,
    css: `.paper-tour { display: grid; gap: clamp(12px, 4vw, 26px); align-items: start; color: #283c45; }
.paper-tour figure, .paper-tour h2, .paper-tour p { margin: 0; }
.paper-tour h2 { font-size: 1.35rem; margin-block-end: 8px; }
.paper-tour-placeholder { aspect-ratio: 16 / 9; display: grid; place-items: center; background: #e4edf0; color: #264352; }
.paper-tour figcaption { font-size: .9rem; margin-block-start: 6px; }
@media (min-width: 32rem) { .paper-tour { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); } }`,
    expected: "狭い幅では写真枠、説明の順で並び、広い幅では横に並びます。",
    change: "本番では写真枠を img に差し替え、width、height、alt を記述します。32remを実際の原稿が入る幅に調整します。",
    caution: "左右の入れ替えが必要な場合も、画像の説明と本文の読み順を一致させます。",
    reference: "https://www.w3.org/TR/mediaqueries-4/#width",
    related: ["css-grid-columns", "css-aspect-ratio", "html-img", "css-object-fit", "term-breakpoint"],
    topics: ["CSS", "レスポンシブ"],
  },
  {
    id: "mobile-consultation", name: "Mobile consultation bar", title: "スマートフォンだけに資料請求ボタンを固定する",
    purpose: "狭い画面の下に一つの導線を表示し、下端の文章が隠れないように余白を確保します。",
    phrases: "スマホだけ申し込みボタンを固定|PCのとき追従ボタンを消す|モバイルの下に資料請求を常時表示|スクロール中も予約に進みたい|下に貼り付くリンクで本文が隠れない|スマホのホームバーを避ける|固定フッターCTAの余白",
    html: `<section class="desk-info">
  <h2>導入のご相談</h2>
  <p>現在の受付方法を確認し、導入に必要な情報をご案内します。</p>
  <p id="desk-info-contact" tabindex="-1"><strong>資料を確認</strong><br>受付時間と相談方法を資料でご確認ください。</p>
  <div class="desk-info-bar"><a href="#desk-info-contact">資料の案内を見る</a></div>
</section>`,
    css: `.desk-info { color: #1b3451; }
.desk-info h2 { margin: 0; font-size: 1.35rem; }
.desk-info-bar { display: none; }
.desk-info :target { outline: 2px solid #006758; outline-offset: 4px; }
@media (max-width: 36rem) {
  .desk-info { padding-block-end: calc(6rem + env(safe-area-inset-bottom, 0px)); }
  .desk-info-bar { display: block; position: fixed; inset: auto 0 0; padding: 8px 12px calc(8px + env(safe-area-inset-bottom, 0px)); background: #f5f7fa; border-block-start: 1px solid #aab7c7; }
  .desk-info-bar a { display: grid; place-items: center; min-block-size: 44px; padding: 6px; background: #183b5b; color: #fff; text-decoration: none; font-weight: 650; text-align: center; }
}`,
    expected: "36rem以下で資料案内リンクが固定表示され、幅を広げると通常の資料案内だけになります。",
    change: "36remは実際に本文が読める幅、6remは文字拡大時の固定欄の高さを基準に調整します。",
    caution: "固定要素が本文、入力欄、Cookie設定などの操作を覆わないように、導入ページ全体で確認します。",
    reference: "https://www.w3.org/TR/css-position-3/#fixed-pos",
    related: ["recipe-sticky-cta", "css-mobile-hide", "css-media-width-range", "html-anchor-link", "sticky-cta-bar"],
    topics: ["CSS", "レスポンシブ", "UI・Webパーツ"],
  },
  {
    id: "service-hero", name: "Service landing hero", title: "サービス名と導入相談を先に伝えるファーストビュー",
    purpose: "対象者、提供内容、次の行動を見出しの近くで伝えます。装飾が無くても主導線が成立する構成です。",
    phrases: "企業サイトのファーストビュー|ヒーローの文章とCTAの配置|サービスの第一画面を作る|LPのメインビジュアルに相談ボタン|初めの画面で何の会社か伝える|法人向けの控えめなヒーロー|案内と申し込みの優先度を付けたい",
    html: `<section class="support-hero">
  <div><p class="support-hero-eyebrow">法人向け窓口</p>
    <h2>導入前のご相談</h2>
    <p>導入条件と運用の流れを、担当者と一緒に確認できます。</p>
    <a href="#support-hero-help">相談の流れを見る</a></div>
  <div class="support-hero-help" id="support-hero-help"><h3>ご相談の前に</h3>
    <p>検討中の内容と、現在の運用でお困りの点をお知らせください。</p></div>
</section>`,
    css: `.support-hero { display: grid; gap: 18px 28px; background: #edf1f7; color: #243758; padding: clamp(16px, 5vw, 36px); align-items: end; }
.support-hero :is(h2,h3,p) { margin: 0 0 8px; }
.support-hero-eyebrow { font-size: .9rem; font-weight: 650; }
.support-hero h2 { font-size: clamp(1.45rem, 1rem + 1.7vw, 2.3rem); line-height: 1.25; }
.support-hero-help { border-block-start: 1px solid #a6b6cd; padding-block-start: 8px; }
.support-hero a { color: #fff; background: #213b63; min-block-size: 44px; padding: 8px 14px; display: inline-flex; align-items: center; }
.support-hero :target { outline: 2px solid #006758; outline-offset: 4px; }
@media (min-width: 37rem) { .support-hero { grid-template-columns: 6fr 4fr; } }`,
    expected: "最初に題名と説明、次に相談リンクが見えます。広い幅では補足が横に並びます。",
    change: "問い合わせ、資料確認、予約など、実際の次の行動が分かるリンク名に変更します。",
    caution: "金利・実績・最短日数などの訴求は、根拠と適用条件を確かめたものだけ掲載します。",
    reference: "https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html",
    related: ["hero", "html-heading-elements", "css-clamp", "recipe-media-text", "recipe-conditions-disclosure"],
    topics: ["HTML", "CSS", "UI・Webパーツ"],
  },
  {
    id: "receipt-state", name: "Confirmation receipt state", title: "手続き完了後に次の行動を案内する",
    purpose: "受付の状態、手続きの控え、次に行うことを順番に示します。",
    phrases: "問い合わせ送信後のサンクスページ|予約が終わった画面を作る|完了したら受付番号を表示|完了画面に次の操作を書きたい|申し込み後に控えを案内する|処理成功の見せ方",
    html: `<section class="receipt-sheet"><h2>受付が完了しました</h2>
  <dl><dt>受付番号の表示例</dt><dd>DEMO-128</dd></dl>
  <h3>次にすること</h3><p>受付内容の控えを確認し、日程のご案内をお待ちください。</p>
  <p class="receipt-demo">これは画面例です。実際の受付は行われません。</p>
</section>`,
    css: `.receipt-sheet { max-inline-size: 34rem; color: #233b32; border-block-start: 3px solid #43735a; background: #f3f6ef; padding: 16px 20px; }
.receipt-sheet :is(h2,h3,p,dl) { margin: 0 0 10px; }
.receipt-sheet h2 { font-size: 1.4rem; }
.receipt-sheet h3 { font-size: 1rem; }
.receipt-sheet dl { padding: 8px 0; border-block: 1px solid #bec9bb; }
.receipt-sheet dd { margin: 0; font: bold 1.1rem ui-monospace, monospace; }
.receipt-sheet .receipt-demo { margin: 0; color: #4d5d52; }`,
    expected: "完了メッセージ、受付番号、次の行動が順に読めます。",
    change: "デモの受付番号を、受付処理が返した番号に変更します。翌日以降の案内は実際の受付ルールに合わせます。",
    caution: "サーバーの処理が成功した時点で表示し、個人情報をURLに含めないようにします。",
    reference: "https://design-system.service.gov.uk/patterns/confirmation-pages/",
    related: ["recipe-form-review", "success-state", "html-dl", "recipe-service-process"],
    topics: ["HTML", "フォーム"],
  },
];

export const v22Recipes: Entry[] = recipes.map((recipe) => {
  const code: Partial<Code> = { html: recipe.html, css: recipe.css };
  if (recipe.javascript) code.javascript = recipe.javascript;
  return {
    kind: "sample",
    slug: "recipe-" + recipe.id,
    name: recipe.name,
    nameJa: recipe.title,
    description: recipe.purpose,
    aliases: aliases(recipe.phrases),
    topics: ["実務向けレシピ", ...(recipe.topics ?? ["HTML", "UI・Webパーツ"] as const)],
    level: "中級",
    code,
    expected: recipe.expected,
    example: recipe.purpose,
    change: recipe.change,
    caution: recipe.caution,
    reference: recipe.reference,
    related: recipe.related,
    comparison: recipe.comparison,
  };
});
