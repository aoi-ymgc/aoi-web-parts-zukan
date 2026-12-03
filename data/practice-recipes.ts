import { aliases, apiRef, cssRef, jsRef, type Entry } from "./schema.ts";

export const practiceRecipes: Entry[] = [
  {
    slug: "recipe-plan-comparison", name: "Scrollable plan comparison", nameJa: "金融系LP向けの横スクロール比較表",
    topics: ["実務向けレシピ", "HTML", "CSS", "レスポンシブ"], level: "中級", kind: "sample",
    description: "プランごとの条件を比較し、狭い画面でも行見出しを見ながら横に移動できます。",
    aliases: aliases("金融商品の比較表|比較表をスマホで横に動かす|横スクロールする表で左列固定|料金プランを横並びで比較|行見出しを残すテーブル|商品条件の比較表"),
    example: "金融サービスのLPで、例示用プランの手数料・申込方法・確認期間を比較します。",
    change: "表のcaption、各行の見出しと値を更新します。幅は min-inline-size、固定列は tr > th:first-child で調整します。",
    caution: "例の条件は架空です。実際の数値には根拠・適用条件・更新日を近くに載せ、出典と注記も見える状態にします。",
    reference: "https://www.w3.org/WAI/tutorials/tables/two-headers/",
    related: ["table", "css-sticky", "css-tabular-nums"],
    expected: "幅を狭くすると表だけを横に動かせます。行見出しは左に留まります。",
    code: {
      html: `<section class="plan-sheet" aria-labelledby="plan-heading">
  <h2 id="plan-heading">申込プランを比べる</h2>
  <p id="plan-caption">プラン別の受付条件（例示）</p>
  <p id="plan-help">画面が狭いときは表を横にスクロールできます。</p>
  <div class="plan-scroll" role="region" aria-label="プラン条件の一覧" aria-describedby="plan-help" tabindex="0">
    <table aria-labelledby="plan-caption">
      <thead><tr><th scope="col">比較項目</th><th scope="col">窓口</th><th scope="col">オンライン</th><th scope="col">郵送</th></tr></thead>
      <tbody>
        <tr><th scope="row">事務手数料</th><td>1,100円</td><td>550円</td><td>1,100円</td></tr>
        <tr><th scope="row">相談方法</th><td>店舗で相談</td><td>チャット相談</td><td>電話で相談</td></tr>
        <tr><th scope="row">確認の目安</th><td>2営業日</td><td>2営業日</td><td>5営業日</td></tr>
      </tbody>
    </table>
  </div>
  <p class="plan-note">表示内容はレイアウト検討用の例です。</p>
</section>`,
      css: `.plan-sheet { max-inline-size: 48rem; color: #192e43; }
.plan-sheet h2 { margin: 0; font-size: 1.35rem; }
.plan-sheet p { font-size: .875rem; }
.plan-scroll { overflow: auto; }
.plan-scroll:focus-visible { outline: 3px solid #195674; outline-offset: 3px; }
.plan-sheet table { width: 100%; min-inline-size: 34rem; border-spacing: 0; font-variant-numeric: tabular-nums; }
.plan-sheet #plan-caption { margin-block-end: 0; font-weight: 650; }
.plan-sheet #plan-help { margin-block-start: 4px; }
.plan-sheet th,.plan-sheet td { padding: 10px 12px; border-block-end: 1px solid #becbd8; text-align: start; }
.plan-sheet thead th { background: #1b3551; color: white; }
.plan-sheet tr > th:first-child { position: sticky; inset-inline-start: 0; }
.plan-sheet tbody th { background: #eef3f8; }
.plan-sheet tbody tr:nth-child(odd) td { background: #f7f9fc; }
.plan-note { color: #425970; }`,
    },
  },
  {
    slug: "recipe-service-process", name: "Service process section", nameJa: "LPの「相談までの流れ」を掲載する",
    topics: ["実務向けレシピ", "UI・Webパーツ", "HTML", "CSS", "レスポンシブ"], level: "初級", kind: "sample",
    description: "サービス予約までの3段階を、順序付きリストと確認リンクで案内します。",
    aliases: aliases("利用の流れセクション|相談までのステップ|LPの手順欄|三段階で申込方法を紹介|利用ステップを横並び|スマホで縦になる手順"),
    example: "初回相談の予約前に、必要な行動と当日の準備を伝えます。",
    change: "見出し・説明を手順ごとに更新します。余白はgap、横並びに変わる幅はメディアクエリーを調整します。",
    caution: "所要時間や事前準備は実際の運用に合わせます。手順の並びはDOM上でも同じ順に保ちます。",
    reference: "https://html.spec.whatwg.org/multipage/grouping-content.html#the-ol-element",
    related: ["stepper", "css-grid-columns", "button"],
    expected: "広い表示では横3列、狭い表示では手順順に縦に並びます。",
    code: {
      html: `<section class="visit-flow" aria-labelledby="visit-flow-title">
  <h2 id="visit-flow-title">初回相談までの流れ</h2>
  <ol>
    <li><h3>日時を選ぶ</h3><p>空き枠から来店できる日時を選びます。</p></li>
    <li><h3>案内を確認する</h3><p>受付場所と持ち物を予約メールで確認します。</p></li>
    <li><h3>受付に来店する</h3><p>到着後に予約時のお名前を伝えます。</p></li>
  </ol>
  <a href="#visit-prep">当日の持ち物を確認する</a>
  <p id="visit-prep">相談したい内容と、確認が必要な資料をお持ちください。</p>
</section>`,
      css: `.visit-flow { padding: clamp(16px, 4vw, 32px); background: #f7f2e7; color: #372b18; }
.visit-flow h2 { margin: 0; font: 700 1.4rem/1.4 Georgia, serif; }
.visit-flow ol { margin: 20px 0; padding-inline-start: 2em; display: grid; gap: 14px 34px; }
.visit-flow li { padding: 8px 0; border-block-start: 1px solid #a69a80; }
.visit-flow li::marker { color: #8c4823; font-weight: 700; }
.visit-flow h3 { font-size: 1rem; margin: 0 0 5px; }
.visit-flow p { font-size: .875rem; margin: 0; }
.visit-flow a { display: inline-flex; align-items: center; min-height: 44px; color: #623818; text-underline-offset: 3px; }
.visit-flow :target { outline: 2px solid #623818; outline-offset: 4px; }
@media (min-width: 500px) { .visit-flow ol { grid-template-columns: repeat(3,minmax(0,1fr)); } }`,
    },
  },
  {
    slug: "js-web-animations", name: "Element.animate()", nameJa: "JavaScriptで出現アニメーションを再生する",
    topics: ["JavaScript", "アニメーション", "UI・Webパーツ"], level: "中級", kind: "sample",
    description: "Web Animations APIを使い、ボタン操作から短い表示アニメーションを開始・中断できます。",
    aliases: aliases("JSでアニメーションを再生|Web Animations API|クリックで案内がすっと出る|動いている途中で前の演出を止める|キーフレームをJSで指定"),
    example: "配送予定のような補足情報を表示したことを、短い動きでも伝えます。",
    change: "durationの220は時間のミリ秒数です。translateYの6pxで移動距離を変えられます。",
    caution: "reduced motionの指定を尊重します。常に読めるよう、表示する処理自体はアニメーションから独立させます。",
    reference: apiRef + "Element/animate", related: ["css-fade-in", "scroll-reveal"],
    expected: "配送予定を表示すると案内が出ます。動きを減らす設定では即時表示になります。",
    code: {
      html: `<div class="delivery-demo">
  <button type="button" aria-expanded="false" aria-controls="delivery-note">配送予定を表示</button>
  <p id="delivery-note" hidden>ご注文から3営業日以内に発送予定です。</p>
</div>`,
      css: `.delivery-demo { max-width: 32rem; }
.delivery-demo button { min-height: 44px; border: 0; border-radius: 4px; padding: 8px 14px; background: #223b67; color: white; }
.delivery-demo p { padding: 12px; background: #eaf1fa; color: #20344e; }`,
      javascript: `const trigger = document.querySelector(".delivery-demo button");
const note = document.querySelector("#delivery-note");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let animation;
trigger.addEventListener("click", () => {
  animation?.cancel();
  const opening = note.hidden;
  note.hidden = !opening;
  trigger.textContent = opening ? "配送予定を閉じる" : "配送予定を表示";
  trigger.setAttribute("aria-expanded", String(opening));
  if (opening && !reduced.matches && typeof note.animate === "function") {
    animation = note.animate(
      [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: 220, easing: "ease-out" }
    );
  }
});`,
    },
  },
  {
    slug: "fix-flex-min-width", name: "Flex automatic minimum size", nameJa: "Flexboxの子が縮まず横に出る",
    topics: ["エラー・トラブル解決", "CSS", "レスポンシブ"], level: "中級", kind: "troubleshooting", language: "CSS",
    description: "長い文字列を含むFlexboxの子が縮まない場合に、最小幅と折り返しを見直します。",
    aliases: aliases("flexで画面幅を超える|長いメールでflexが崩れる|子の最小幅が効いている|flex-shrinkしても縮まない|DevToolsでFlexのはみ出しを調べる"),
    example: "見出しの横に長い正式名称が入り、一覧の右側が欠けるケースに使います。",
    diagnosis: "ElementsのLayoutでflex配置を確認し、Computedで問題の子のmin-widthと実際の幅を調べます。Stylesでmin-inline-size: 0を一時適用して幅が戻るか確認します。",
    before: ".record { display: flex; gap: 12px; }\n.record-name { flex: 1; }",
    after: ".record { display: flex; gap: 12px; }\n.record-name { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }",
    change: "折り返しではなく省略したい場合は、全文を確認できる別の導線を用意します。",
    caution: "ページ全体をoverflow:hiddenにすると症状だけが見えなくなる場合があります。はみ出している要素を先に特定します。",
    reference: cssRef + "Reference/Properties/min-width", related: ["css-min-inline-zero", "fix-horizontal-overflow"],
  },
  {
    slug: "fix-number-string", name: "String concatenation with +", nameJa: "フォームの数字を足すと文字がつながる",
    topics: ["エラー・トラブル解決", "JavaScript", "フォーム"], level: "初級", kind: "troubleshooting", language: "JavaScript",
    description: "入力欄のvalueをそのまま加算すると文字列が連結される問題を直します。",
    aliases: aliases("1と2を足すと12になる|inputの数字を足せない|プラスで文字列がくっつく|フォームの計算結果がおかしい|数値に変換して合計"),
    example: "見積もりフォームの数量にオプションの数量を加算します。",
    diagnosis: "Consoleで typeof input.value と input.valueAsNumber を表示します。空欄のときにNaNになることも同時に確認します。",
    before: "const input = document.querySelector('#quantity');\nconst total = input.value + 2;",
    after: "const input = document.querySelector('#quantity');\nconst quantity = input.valueAsNumber;\nconst total = Number.isFinite(quantity) ? quantity + 2 : null;",
    change: "HTMLに type=\"number\" を指定し、nullのときは入力を促す表示にします。",
    caution: "入力が存在することと、数量の業務上の範囲は別途確認します。",
    reference: apiRef + "HTMLInputElement/valueAsNumber", related: ["js-number-is-finite", "recipe-contact-validation"],
  },
  {
    slug: "term-jquery-delegated-on", name: "jQuery .on() delegated events", nameJa: "jQueryの委譲イベントを保守する",
    topics: ["jQuery", "技術用語", "JavaScript"], level: "中級", kind: "concept", language: "JavaScript",
    description: "jQueryの.on()にセレクターを渡し、後から追加される子要素の操作も親で受け取ります。",
    aliases: aliases("jQueryで後から追加したボタンが効かない|onの第二引数にセレクタ|既存jQueryをイベント委譲に|liveの置き換え|委譲イベント jQuery"),
    example: "既存サイトで行を後から追加する注文一覧の削除ボタンを保守します。",
    snippet: "$('#items').on('click', '.remove-item', function () {\n  $(this).closest('li').remove();\n});",
    expected: "jQuery読込済みのページで、#items 内の削除ボタンを押すと対象の行が消えます。",
    change: "#items は再描画時も残る親へ、.remove-item は操作対象に変更します。",
    caution: "古い.live()を見つけた場合は依存プラグインとjQueryの版を確認します。新規ならaddEventListenerとclosestで対応できます。",
    reference: "https://api.jquery.com/on/", related: ["js-event-delegation"],
  },
  {
    slug: "term-scss-use", name: "Sass @use", nameJa: "SCSSの変数を名前空間付きで共有する",
    topics: ["Sass・SCSS", "技術用語", "CSS"], level: "中級", kind: "concept", language: "SCSS",
    description: "Dart Sassで別ファイルの公開メンバーを読み込み、変数名の衝突を抑えます。",
    aliases: aliases("Sassのimportをuseへ|SCSSの別ファイルの変数|Sassの名前空間|色トークンを別ファイルへ|Sassモジュール化"),
    example: "色設定を複数の部品で参照するときに使います。",
    snippet: "// _tokens.scss\n$accent: #23564d;\n\n// notice.scss\n@use 'tokens';\n.notice { color: tokens.$accent; }",
    expected: "notice.scssをDart Sassでコンパイルすると .notice { color: #23564d; } が生成されます。",
    change: "_tokens.scssから公開する変数と、notice.scssから参照する名前を対応させます。",
    caution: "従来のSass @importから移行する場合は名前空間とCSSの出力順を確認します。",
    reference: "https://sass-lang.com/documentation/at-rules/use/", related: ["term-scss-mixin", "css-variables"],
  },
  {
    slug: "term-js-scope", name: "Block scope", nameJa: "JavaScriptの変数が見える範囲を知る",
    topics: ["JavaScript", "技術用語"], level: "初級", kind: "concept", language: "JavaScript",
    description: "letとconstで宣言した名前は、それを囲むブロックの内側で有効です。",
    aliases: aliases("スコープとは|ifの外で変数が使えない|波括弧の中だけの変数|同じ変数名が衝突する|ブロックスコープ"),
    example: "条件の内側だけで使うメッセージを作ります。",
    snippet: "if (true) {\n  const message = '受付中';\n  console.log(message);\n}\nconsole.log(typeof message);",
    expected: "最初に「受付中」、次に同名の外側変数がなければ「undefined」です。",
    change: "ブロックの外でも使う値は、外側で定義するか関数の戻り値で受け取ります。",
    caution: "varは関数スコープです。既存コードでletへ置換する場合は参照箇所を確認します。",
    reference: jsRef + "Statements/let", related: ["fix-reference-error"],
  },
];
