import { aliases, type Code, type Entry, type Topic } from "./schema.ts";

type LandingRecipe = {
  id: string;
  name: string;
  title: string;
  description: string;
  phrases: string;
  topics: Topic[];
  code: Partial<Code>;
  example: string;
  expected: string;
  change: string;
  caution: string;
  reference: string;
  related: string[];
};

const forms = "https://html.spec.whatwg.org/multipage/form-control-infrastructure.html";
const structure = "https://html.spec.whatwg.org/multipage/sections.html";
const disclosure = "https://html.spec.whatwg.org/multipage/interactive-elements.html";
const tableGuide = "https://www.w3.org/WAI/tutorials/tables/two-headers/";

const recipes: LandingRecipe[] = [
  {
    id: "error-summary", name: "Linked form error summary", title: "入力エラーの一覧から該当する欄へ移動する",
    description: "確認時にエラーをまとめて示し、一覧と個別の入力欄を結びます。",
    phrases: "入力ミスをフォームの上にまとめたい|どの項目がエラーか一覧で表示|押すと入力欄に移るエラーメッセージ|フォームの先頭に赤いエラー一覧|複数の必須欄を一度に確認|修正する入力欄へフォーカスを移す|アンカー付きのフォームエラー要約",
    topics: ["フォーム", "JavaScript"],
    code: {
      html: `<form class="request-errors">
  <div data-errors hidden tabindex="-1" aria-label="入力内容の確認">
    <h2>入力内容を確認してください</h2>
    <ul></ul>
  </div>
  <label>連絡用のメール<input type="email" required data-required-error="メールアドレスを入力してください。"></label>
  <p data-field-error hidden></p>
  <label>相談の件名<input required data-required-error="相談の件名を入力してください。"></label>
  <p data-field-error hidden></p>
  <button type="button">入力を確認する</button>
  <p data-result role="status"></p>
</form>`,
      css: `.request-errors { max-inline-size: 37rem; color: #2b2428; }
.request-errors [data-errors] { border: 2px solid #9b243a; background: #fff5f5; padding: 12px; margin-block-end: 14px; }
.request-errors h2 { margin: 0; font-size: 1.125rem; }
.request-errors ul { margin-block: 4px 0; padding-inline-start: 20px; }
.request-errors a, .request-errors [data-field-error] { color: #852036; }
.request-errors a { display: inline-flex; align-items: center; min-block-size: 32px; }
.request-errors label { display: block; font-weight: 650; margin-block-start: 10px; }
.request-errors input { display: block; inline-size: min(100%, 30ch); box-sizing: border-box; min-block-size: 44px; font: inherit; border: 1px solid #777078; padding: 6px; }
.request-errors [aria-invalid="true"] { border: 2px solid #9b243a; }
.request-errors [data-field-error] { margin: 2px 0 0; }
.request-errors button { margin-block-start: 12px; min-block-size: 44px; padding-inline: 14px; font: inherit; color: #fff; background: #382e45; border: 0; }
.request-errors :focus-visible, .request-errors [data-errors]:focus { outline: 3px solid #805612; outline-offset: 3px; }`,
      javascript: `document.querySelectorAll(".request-errors").forEach((form, formIndex) => {
  const summary = form.querySelector("[data-errors]");
  const list = summary.querySelector("ul");
  const result = form.querySelector("[data-result]");
  const controls = [...form.querySelectorAll("input")];
  controls.forEach((input, fieldIndex) => {
    input.id = "demo-request-" + formIndex + "-" + fieldIndex;
    const detail = input.closest("label").nextElementSibling;
    detail.id = input.id + "-error";
    input.setAttribute("aria-describedby", detail.id);
  });

  function check() {
    list.replaceChildren();
    result.textContent = "";
    controls.forEach((input) => {
      const detail = input.closest("label").nextElementSibling;
      const message = input.validity.valueMissing ? input.dataset.requiredError
        : input.validity.typeMismatch ? "メールアドレスの形式を確認してください。" : "";
      detail.textContent = message;
      detail.hidden = !message;
      if (!message) {
        input.removeAttribute("aria-invalid");
        return;
      }
      input.setAttribute("aria-invalid", "true");
      const link = document.createElement("a");
      link.href = "#" + input.id;
      link.textContent = message;
      link.addEventListener("click", (event) => {
        event.preventDefault();
        input.focus();
      });
      const item = document.createElement("li");
      item.append(link);
      list.append(item);
    });
    summary.hidden = !list.childElementCount;
    if (summary.hidden) result.textContent = "入力内容を確認しました。外部には送信していません。";
    else summary.focus();
  }

  form.querySelector("button").addEventListener("click", check);
  form.addEventListener("submit", (event) => { event.preventDefault(); check(); });
  form.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing || event.target.tagName !== "INPUT") return;
    event.preventDefault();
    check();
  });
});`,
    },
    example: "項目数が多い問い合わせや変更手続きで、利用者が修正先を一度に把握できます。",
    expected: "空欄のまま確認すると一覧へフォーカスが移り、エラーのリンクから入力欄へ移動できます。",
    change: "項目ごとのdata-required-errorを修正方法まで分かる文へ変えます。入力欄を増やすときは直後の説明用pも追加します。",
    caution: "実際の受付では送信先での検証も必要です。エラーの一覧と入力欄の近くで同じ修正内容を案内します。",
    reference: "https://design-system.service.gov.uk/components/error-summary/",
    related: ["recipe-contact-validation", "recipe-form-review", "html-label", "css-focus-visible"],
  },
  {
    id: "difference-table", name: "Differences-only comparison table", title: "比較表で共通項目を折りたたみ、違いだけを見せる",
    description: "比較表の行見出しを保ったまま、どのコースにも共通する行の表示を切り替えます。",
    phrases: "比較表で差分だけ表示|プラン表の同じ行を隠したい|共通項目を消して比較する|違う項目だけに絞るチェックボックス|サービスの機能差を見比べる|比較表の行をチェックで切り替える",
    topics: ["UI・Webパーツ", "JavaScript"],
    code: {
      html: `<section class="service-compare" aria-label="相談コースの違い">
  <h2>相談コースを選ぶ</h2>
  <label><input type="checkbox" data-differences> 違う項目だけを表示</label>
  <p role="status" data-status>4項目を表示中</p>
  <table>
    <caption>相談内容の比較（架空の例）</caption>
    <thead><tr><th scope="col">項目</th><th scope="col">オンライン</th><th scope="col">来店</th></tr></thead>
    <tbody>
      <tr data-same><th scope="row">相談時間</th><td>30分</td><td>30分</td></tr>
      <tr><th scope="row">準備するもの</th><td>通話端末</td><td>予約番号</td></tr>
      <tr data-same><th scope="row">事前予約</th><td>必要</td><td>必要</td></tr>
      <tr><th scope="row">書類の確認</th><td>画面共有</td><td>原本を持参</td></tr>
    </tbody>
  </table>
</section>`,
      css: `.service-compare { max-inline-size: 42rem; color: #16384e; }
.service-compare h2 { margin: 0 0 4px; font-size: 1.3rem; }
.service-compare label { display: inline-flex; align-items: center; min-block-size: 44px; gap: 6px; font-weight: 650; }
.service-compare input { inline-size: 18px; block-size: 18px; accent-color: #185171; }
.service-compare [data-status] { display: inline-block; margin: 0 0 6px 6px; font-size: .9rem; }
.service-compare table { inline-size: 100%; border-collapse: collapse; table-layout: fixed; }
.service-compare caption { text-align: start; font-weight: 650; padding: 5px 0; }
.service-compare :is(th,td) { padding: 7px; text-align: start; vertical-align: top; border-bottom: 1px solid #b0bac2; overflow-wrap: anywhere; }
.service-compare thead { background: #e8eff3; }
.service-compare tbody th { background: #f5f7f8; }`,
      javascript: `document.querySelectorAll(".service-compare").forEach((section) => {
  const filter = section.querySelector("[data-differences]");
  const rows = [...section.querySelectorAll("tbody tr")];
  const status = section.querySelector("[data-status]");
  function update() {
    rows.forEach((row) => { row.hidden = filter.checked && row.hasAttribute("data-same"); });
    const count = rows.filter((row) => !row.hidden).length;
    status.textContent = count + "項目を表示中";
  }
  filter.addEventListener("change", update);
  update();
});`,
    },
    example: "共通の受付条件が多いサービスで、申込者が異なる点を確認する操作を提供します。",
    expected: "チェックを入れると共通の2行が隠れ、表示数が2項目へ変わります。",
    change: "各列で意味が同じ行にだけdata-sameを付けます。",
    caution: "適用条件や料金など比較の前提を全員が確認できる場所に残します。列の増加時は横スクロールの範囲も検討します。",
    reference: tableGuide,
    related: ["recipe-plan-comparison", "html-table-scope", "checkbox"],
  },
  {
    id: "linked-note", name: "Linked disclosure footnote", title: "条件の注釈に移動して元の案内へ戻れるようにする",
    description: "本文の近くに条件の要点を置き、詳細に進むリンクと本文へ戻るリンクを用意します。",
    phrases: "注釈マークからページ下の注意書きへ飛ぶ|注1から条件欄へリンク|注釈の場所から元の文章へ戻す|注意事項の参照番号をつけたい|アスタリスクで補足に飛ばす|画面内で脚注を往復",
    topics: ["HTML", "UI・Webパーツ"],
    code: {
      html: `<article class="delivery-note" aria-label="見本を受け取る手順">
  <h2>見本の受け取り</h2>
  <p id="delivery-note-offer" tabindex="-1">窓口にて受け取れます。事前予約が必要です。<a href="#delivery-note-exception">受付条件を見る</a></p>
  <section id="delivery-note-exception" tabindex="-1">
    <h3>受付条件</h3>
    <p>受付時間は予約時に表示します。複数の見本をご希望の場合は、予約の前にご相談ください。</p>
    <a href="#delivery-note-offer">受け取り案内に戻る</a>
  </section>
</article>`,
      css: `.delivery-note { max-inline-size: 37rem; color: #303632; }
.delivery-note h2 { margin: 0; font-size: 1.4rem; }
.delivery-note section { border-block-start: 1px solid #a6b3a6; background: #eff2ea; padding: 10px 12px; }
.delivery-note section h3, .delivery-note section p { margin: 0 0 4px; }
.delivery-note a { color: #155045; display: inline-flex; align-items: center; min-block-size: 36px; }
.delivery-note :target { outline: 2px solid #3f6b55; outline-offset: 3px; scroll-margin-block-start: 10px; }`,
    },
    example: "キャンペーンや資料請求で、条件の詳細が離れた位置に置かれる場合に使います。",
    expected: "条件への移動と本文への復帰が、JavaScriptを使わずに操作できます。",
    change: "複数の注釈を置くときはリンクと対象のIDを一組ずつ異なる名前にします。",
    caution: "申込の可否を左右する条件は、注釈のリンクを開く前にも要点を読めるようにしてください。",
    reference: "https://html.spec.whatwg.org/multipage/links.html#the-a-element",
    related: ["html-anchor-link", "css-scroll-margin", "recipe-conditions-disclosure"],
  },
  {
    id: "availability-window", name: "Office availability exceptions", title: "営業時間と臨時の受付変更を一緒に案内する",
    description: "通常の営業時間、今回の変更、更新日時を分けて掲載し、変更対象を明確にします。",
    phrases: "営業時間の例外をお知らせ|会社の営業日と臨時休業を併記|今日は受付できるか分かる表示|曜日ごとの受付時間を並べたい|定休日と特別営業の案内|窓口の営業時間表の実装",
    topics: ["HTML", "UI・Webパーツ"],
    code: {
      html: `<section class="desk-hours" aria-label="窓口の受付時間">
  <h2>窓口の受付時間</h2>
  <aside><strong>受付変更の掲載例</strong><p>12月16日は館内点検のため、窓口での受付を休止します。</p></aside>
  <dl><dt>平日</dt><dd><time datetime="09:30">9:30</time>–<time datetime="17:00">17:00</time></dd>
    <dt>土曜日</dt><dd><time datetime="10:00">10:00</time>–<time datetime="15:00">15:00</time></dd>
    <dt>日曜日・祝日</dt><dd>休み</dd></dl>
  <p>情報更新の例 <time datetime="2026-12-01">2026年12月1日</time></p>
</section>`,
      css: `.desk-hours { max-inline-size: 34rem; color: #352f2b; }
.desk-hours h2 { margin: 0 0 10px; font-size: 1.3rem; }
.desk-hours aside { border-block: 1px solid #d5ac6c; background: #fff4de; padding: 8px 10px; }
.desk-hours aside :is(p,strong) { margin: 0; }
.desk-hours dl { display: grid; grid-template-columns: minmax(0, 9rem) 1fr; margin: 10px 0; }
.desk-hours :is(dt,dd) { margin: 0; padding: 6px 8px; border-bottom: 1px solid #ddd3cc; }
.desk-hours dt { font-weight: 650; }
.desk-hours dd { font-variant-numeric: tabular-nums; }
.desk-hours > p { margin: 8px 0 0; font-size: .9rem; color: #51463c; }`,
    },
    example: "相談窓口、ショールーム、公開施設の利用案内に、特定日だけの変更を表示できます。",
    expected: "変更の見出し、通常の曜日別の時間、更新日が順に読めます。",
    change: "変更対象の窓口、日付、時間帯と代替の連絡方法を必要に応じて書きます。",
    caution: "仮の時間や終了した案内は実サイトへ残さず、更新担当と掲載終了日を決めます。",
    reference: "https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-time-element",
    related: ["html-time", "html-dl", "alert"],
  },
  {
    id: "pre-visit-checklist", name: "Visit preparation checklist", title: "事前に用意するものをチェックリストにする",
    description: "手続きの前に必要な準備を確認し、チェックした数をすぐ把握できるようにします。",
    phrases: "準備するもののチェックリストをつくる|チェックした数を表示する|持ち物リストにチェックボックス|事前確認の見落としを減らす|チェックを外したら件数を減らす|進捗付きの準備リスト",
    topics: ["JavaScript", "フォーム", "UI・Webパーツ"],
    code: {
      html: `<section class="visit-checklist">
  <fieldset>
    <legend>見学の前に確認すること</legend>
    <label><input type="checkbox"> 予約番号を控えた</label>
    <label><input type="checkbox"> 集合時間と入口を確認した</label>
    <label><input type="checkbox"> 相談したいことをまとめた</label>
  </fieldset>
  <p aria-live="polite">確認済み <output>0 / 3</output></p>
</section>`,
      css: `.visit-checklist { max-inline-size: 32rem; color: #17362e; }
.visit-checklist fieldset { min-inline-size: 0; border: 1px solid #92ac9e; background: #f0f5ef; padding: 8px 12px; margin: 0; }
.visit-checklist legend { font-size: 1.16rem; font-weight: 700; padding-inline: 4px; }
.visit-checklist label { display: flex; align-items: center; min-block-size: 44px; gap: 8px; }
.visit-checklist label + label { border-block-start: 1px solid #c5d6ca; }
.visit-checklist input { inline-size: 18px; block-size: 18px; accent-color: #245340; }
.visit-checklist p { margin: 8px 0 0; }
.visit-checklist output { font-weight: 700; font-variant-numeric: tabular-nums; }`,
      javascript: `document.querySelectorAll(".visit-checklist").forEach((section) => {
  const items = [...section.querySelectorAll("input")];
  const output = section.querySelector("output");
  function update() {
    const checked = items.filter((item) => item.checked).length;
    output.value = checked + " / " + items.length;
  }
  section.addEventListener("change", update);
  update();
});`,
    },
    example: "イベント参加、来店予約、システム導入の初回打ち合わせに必要な準備をセルフチェックできます。",
    expected: "チェックを付け外しすると確認済み件数が変わります。チェック状態は外部に送信されません。",
    change: "必要書類や準備をlabel単位で追加すると、実行時に全体の件数が更新されます。",
    caution: "チェックを入れなくても案内やサポートを読めるようにします。実際の本人確認や受付完了には使いません。",
    reference: "https://www.w3.org/WAI/tutorials/forms/grouping/",
    related: ["html-fieldset", "html-output", "checkbox", "recipe-service-process"],
  },
  {
    id: "method-selector", name: "Service method directory filter", title: "問い合わせ方法を用途で絞り込み、0件から戻れるようにする",
    description: "選んだ目的と入力した語で、窓口案内を絞り込みます。件数と絞り込みを解除する操作を用意します。",
    phrases: "カテゴリとフリーワードを組み合わせて絞る|問い合わせ窓口を目的別に探す|結果ゼロのときに条件をクリア|JavaScriptでサービス一覧をフィルター|選んだ用途の案内だけ表示|検索結果の件数を表示する",
    topics: ["JavaScript", "UI・Webパーツ"],
    code: {
      html: `<section class="support-directory">
  <h2>相談先を探す</h2>
  <div class="support-directory-controls">
    <label>相談の分類<select><option value="">すべて</option><option value="book">予約・変更</option><option value="docs">資料の追加</option></select></label>
    <label>見出しで絞り込む<input type="search" placeholder="例：日程"></label>
  </div>
  <p role="status" data-count>3件</p>
  <p data-empty hidden>条件に合う窓口はありません。<button type="button">絞り込みを解除する</button></p>
  <article data-kind="book"><h3>相談日程の予約</h3><p>空き枠と利用方法を確認します。</p></article>
  <article data-kind="book"><h3>日程の変更</h3><p>予約内容に記載された番号をご用意ください。</p></article>
  <article data-kind="docs"><h3>資料の再発行</h3><p>資料の名前とお届け方法を確認します。</p></article>
</section>`,
      css: `.support-directory { max-inline-size: 44rem; color: #352b47; }
.support-directory h2 { margin: 0 0 8px; font-size: 1.35rem; }
.support-directory-controls { display: flex; flex-wrap: wrap; gap: 8px 12px; }
.support-directory label { display: grid; gap: 4px; font-weight: 650; max-inline-size: 100%; }
.support-directory :is(select,input,button) { min-block-size: 44px; max-inline-size: 100%; padding: 6px 8px; font: inherit; }
.support-directory [data-count] { margin: 8px 0 0; font-variant-numeric: tabular-nums; }
.support-directory article { border-block-start: 1px solid #cec0dc; padding: 7px 0; }
.support-directory article h3, .support-directory article p { margin: 0; }
.support-directory article h3 { font-size: 1.02rem; }`,
      javascript: `document.querySelectorAll(".support-directory").forEach((section) => {
  const category = section.querySelector("select");
  const query = section.querySelector("input");
  const articles = [...section.querySelectorAll("article")];
  const empty = section.querySelector("[data-empty]");
  const status = section.querySelector("[data-count]");
  const key = (text) => text.normalize("NFKC").trim().toLocaleLowerCase("ja-JP");
  function update() {
    const term = key(query.value);
    articles.forEach((article) => {
      const heading = key(article.querySelector("h3").textContent);
      const matchesCategory = !category.value || category.value === article.dataset.kind;
      article.hidden = !matchesCategory || !heading.includes(term);
    });
    const count = articles.filter((article) => !article.hidden).length;
    status.textContent = count + "件";
    empty.hidden = count > 0;
  }
  category.addEventListener("change", update);
  query.addEventListener("input", update);
  empty.querySelector("button").addEventListener("click", () => {
    category.value = "";
    query.value = "";
    update();
    query.focus();
  });
  update();
});`,
    },
    example: "部署別の問い合わせ、用途別の資料案内、公開データの一覧に使います。",
    expected: "分類と語を合わせて検索できます。0件のときは解除ボタンで全件に戻れます。",
    change: "selectのvalueと記事側のdata-kindを同じ値にします。検索対象を本文まで広げる場合は検索語の一致範囲を見直します。",
    caution: "検索条件を変えるたびに移動させず、入力中のフォーカスを保ちます。大量データではDOMの絞り込み時間を測ります。",
    reference: "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html",
    related: ["filterable-table", "empty-state", "js-filter", "js-dataset"],
  },
  {
    id: "status-timeline", name: "Request status timeline", title: "受付が今どこまで進んでいるかを表示する",
    description: "現在の段階をテキストとaria-currentで表し、過去の段階と次の段階を見分けられるようにします。",
    phrases: "申込みの現在地をステップで示す|処理の進み具合が分かるタイムライン|今はどの手続き中か見せたい|完了と確認中を区別した進捗|受付から案内までの状態を見せる",
    topics: ["HTML", "UI・Webパーツ"],
    code: {
      html: `<section class="request-track" aria-label="相談予約の受付状況">
  <h2>相談予約の受付状況</h2>
  <ol>
    <li><span>完了</span><div><strong>予約希望を受け付けました</strong><p>受付内容を控えてください。</p></div></li>
    <li aria-current="step"><span>確認中</span><div><strong>担当者が内容を確認しています</strong><p>予約日時の案内をお待ちください。</p></div></li>
    <li><span>次の段階</span><div><strong>予約日時をご案内します</strong></div></li>
  </ol>
  <p class="request-track-example">表示例です。予約の受付状況とは連動していません。</p>
</section>`,
      css: `.request-track { max-inline-size: 40rem; color: #263954; }
.request-track h2 { margin: 0 0 10px; font-size: 1.35rem; }
.request-track ol { margin: 0; padding-inline-start: 22px; }
.request-track li { padding: 6px 8px; }
.request-track li > span { display: inline-block; font-size: .9rem; font-weight: 650; }
.request-track li > div { margin-block-start: 2px; }
.request-track li p, .request-track-example { margin: 0; }
.request-track li[aria-current] { background: #e9eff9; }
.request-track-example { font-size: .9rem; margin-block-start: 8px; }`,
    },
    example: "予約希望の受付後や資料依頼の進行状況を、利用者が自分で確認できるページに使います。",
    expected: "順番を保ったまま、完了、確認中、次の段階を文字で区別できます。",
    change: "現在の段階を変えるときはaria-currentを移し、各行の状態と説明も一緒に変えます。",
    caution: "申込みの受付と成立を混同しないよう語を使い分け、次に利用者がすることがある場合は明示します。",
    reference: "https://www.w3.org/TR/wai-aria-1.2/#aria-current",
    related: ["stepper", "html-ol", "recipe-service-process", "recipe-receipt-state"],
  },

];

export const v22LandingPage: Entry[] = recipes.map((recipe) => ({
  kind: "sample",
  slug: "recipe-" + recipe.id,
  name: recipe.name,
  nameJa: recipe.title,
  description: recipe.description,
  aliases: aliases(recipe.phrases),
  topics: ["実務向けレシピ", ...recipe.topics],
  level: "中級",
  code: recipe.code,
  example: recipe.example,
  expected: recipe.expected,
  change: recipe.change,
  caution: recipe.caution,
  reference: recipe.reference,
  related: recipe.related,
}));
