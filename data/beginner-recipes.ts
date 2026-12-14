import { aliases, type Entry } from "./schema.ts";

export const beginnerRecipes: Entry[] = [
  {
    kind: "concept", slug: "git-status-short", name: "git status --short", nameJa: "Gitで変更されたファイルだけを確認する",
    topics: ["実務向けレシピ"], level: "初級",
    description: "コミット前に、どのファイルを変更したか、新規ファイルがあるかを短い一覧で確認するGitコマンドです。",
    aliases: aliases("Git変更ファイル一覧|コミット前に何を触ったか確認|変更したファイル名をターミナルで見る|git status"),
    example: "Git管理されているプロジェクトをエディターで開き、ターミナル（PowerShellやGit Bash）で実行します。",
    change: "コマンドに書き換える箇所はありません。表示が長ければ、まず対象を確認してから差分を見ます。",
    caution: "変更内容の一覧を表示するコマンドです。Git管理外の場所では動きません。無視設定の対象は通常表示されません。",
    snippet: "git status --short", language: "Git（ターミナル）",
    expected: "右列の M は未ステージの変更、左列の M はステージ済みの変更、?? は未追跡です。何も表示されなければ通常の変更はありません。",
    reference: "https://git-scm.com/docs/git-status", related: ["git-diff-working-tree"],
  },
  {
    kind: "concept", slug: "git-diff-working-tree", name: "git diff", nameJa: "Gitでコミット前に変更した行を確認する",
    topics: ["実務向けレシピ"], level: "初級",
    description: "Gitで追加・削除した行を読むためのコマンド。ステージの前後で確認先を使い分けます。",
    aliases: aliases("git diff --staged|Git差分を見る|git add 後に差分が出ない|変更前と変更後の行を比較したい|コミット直前に変えた行を見たい"),
    example: "ターミナルで、変更する意図のなかった行が混じっていないかを確認します。",
    change: "未ステージの変更は git diff、次のコミットに入る内容は git diff --staged。必要な方を1行ずつ実行します。",
    caution: "未追跡ファイルの行は通常の git diff に出ません。表示がページ送りで止まったら q で抜けられます。",
    snippet: "git diff\ngit diff --staged", language: "Git（ターミナル）",
    expected: "本文の + は追加行、- は削除行。この2つのコマンドは変更を表示するだけで、コミットやファイル修正はしません。",
    reference: "https://git-scm.com/docs/git-diff", related: ["git-status-short"],
  },
  {
    kind: "sample", slug: "beginner-details-faq", name: "FAQ with details and summary", nameJa: "HTMLだけで質問を押すと回答が開くFAQ",
    topics: ["HTML", "実務向けレシピ"], level: "初級",
    description: "外部ライブラリもJavaScriptも使わず、detailsとsummaryだけで開閉するFAQを作ります。",
    aliases: aliases("JSなし FAQ 開閉|質問をクリックして答えを表示|HTMLだけで質問の答えを折りたたむ"),
    example: "LPに、小さな質問・回答欄を追加するときに使えます。",
    change: "summaryの質問文と、その後ろの回答文を差し替えます。質問を増やすなら details 全体を複製します。",
    caution: "summary は details の最初の子に置きます。見出しの中にリンクやボタンを置くより、回答内に置くほうが操作しやすくなります。",
    code: { html: '<details>\n  <summary>見積もりは無料ですか？</summary>\n  <p>はい。ご依頼の前に費用をご案内します。</p>\n</details>\n<details>\n  <summary>スマートフォンにも対応しますか？</summary>\n  <p>はい。小さい画面での動作も確認します。</p>\n</details>' },
    expected: "最初は回答が閉じています。質問をクリックするか、Tabで移動してEnterで開けます。",
    reference: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details", related: ["html-details", "accordion"],
  },
  {
    kind: "sample", slug: "beginner-form-button-type", name: "Non-submit button in a form", nameJa: "フォームの補助ボタンで勝手に送信しない",
    topics: ["HTML", "フォーム", "エラー・トラブル解決"], level: "初級",
    description: "補助用のHTMLボタンには type=\"button\"、送信用には type=\"submit\" を指定して区別します。",
    aliases: aliases("フォーム内の別ボタンでページが更新される|送信じゃないボタンなのに送信される|入力補助を押すとフォームが送られる"),
    example: "入力フォームに「例を入れる」「パスワードを表示」などの補助ボタンを足すときに使います。",
    change: "補助ボタンは type=\"button\" のままにし、そのクリック処理だけを差し替えます。",
    caution: "form 内で type を省略した普通の button は送信を起こすことがあります。このデモは送信処理を止め、ネットワークには送信しません。",
    code: {
      html: '<form id="demo-form">\n  <label for="demo-name">名前</label>\n  <input id="demo-name" name="name" required>\n  <button type="button" id="demo-fill">例を入れる</button>\n  <button type="submit" id="demo-submit">送信</button>\n  <p role="status" id="demo-result"></p>\n</form>',
      javascript: "const field = document.querySelector('#demo-name');\nconst message = document.querySelector('#demo-result');\ndocument.querySelector('#demo-fill').addEventListener('click', () => {\n  field.value = 'サンプル';\n  message.textContent = '例を入力しました（未送信）';\n});\nconst form = document.querySelector('#demo-form');\nfunction showDemoResult(event) {\n  event.preventDefault(); // プレビューでは実際に送信しません\n  if (form.reportValidity()) {\n    message.textContent = '送信ボタンが押されました（デモ）';\n  }\n}\n// iframe がフォーム送信を禁止していても、デモの表示は試せます\ndocument.querySelector('#demo-submit').addEventListener('click', showDemoResult);\nform.addEventListener('submit', showDemoResult);",
    },
    expected: "「例を入れる」では入力欄だけが変わり、「送信」で初めて送信側の表示が出ます。",
    reference: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button", related: ["html-button", "js-event-prevent-default"],
  },
  {
    kind: "sample", slug: "beginner-css-state-class", name: ".menu-link.is-current CSS class selector", nameJa: "CSSで同じ要素に2つのクラスがあるときだけ色を変える",
    topics: ["CSS", "エラー・トラブル解決", "実務向けレシピ"], level: "初級",
    description: "末尾に状態クラスを足すとき、CSSのクラス名の間に空白を入れる場合と入れない場合の違いを確認します。",
    aliases: aliases("CSSクラス2つ スペース違い|クラスを両方持つ要素にだけスタイル|選んでいるメニューだけ色を付ける"),
    example: "共通のメニューリンクのうち、今いるページの項目だけ色を変えます。",
    change: "HTMLの class では menu-link is-current のように空白で区切り、CSSでは .menu-link.is-current と続けて書きます。",
    caution: "CSSの .menu-link .is-current は、menu-link の中にある別の要素を探します。現在のページは色だけに頼らず aria-current でも示します。",
    code: { html: '<a class="menu-link is-current" aria-current="page" href="#overview">概要</a>\n<a class="menu-link" href="#steps">手順</a>', css: ".menu-link { padding: .25rem .5rem; color: #263642; }\n.menu-link.is-current { color: #075e53; font-weight: 700; }\n.menu-link:focus-visible { outline: 2px solid #075e53; outline-offset: 2px; }" },
    expected: "同じ menu-link のうち is-current も持つ「概要」だけ太字になります。Tabで移動するとフォーカス枠が出ます。",
    reference: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/Class_selectors", related: ["css-class-selector", "css-focus-visible"],
  },
  {
    kind: "sample", slug: "beginner-js-class-toggle-state", name: "classList.toggle with aria-pressed", nameJa: "JavaScriptで押したボタンの見た目とオンオフをそろえる",
    topics: ["JavaScript", "CSS", "実務向けレシピ"], level: "初級",
    description: "クリックのたびにクラスを付け外しして、戻り値で aria-pressed も同時に更新します。",
    aliases: aliases("同じボタンをもう一度押して色を戻す|クリックでボタンの色をオンオフ|JSでアクティブクラスを付け外し"),
    example: "表示オプションなど、押すたびに有効・無効が変わるボタンの見た目を切り替えます。",
    change: "ボタンのラベルと .is-active の見た目を変更します。HTMLより後ろのscriptか、defer付きの外部JSで初期化します。",
    caution: "aria-pressed はトグルボタン向けです。開閉パネルの開いた状態を示すときは aria-expanded を使います。トグルのラベルは状態が変わっても固定します。",
    code: { html: '<button type="button" id="demo-highlight" class="toggle" aria-pressed="false">強調表示</button>', css: ".toggle { border: 1px solid #075e53; border-radius: .3rem; padding: .4rem .65rem; background: white; color: #075e53; }\n.toggle.is-active { background: #075e53; color: white; }", javascript: "const button = document.querySelector('#demo-highlight');\nbutton.addEventListener('click', () => {\n  const active = button.classList.toggle('is-active');\n  button.setAttribute('aria-pressed', String(active));\n});" },
    expected: "クリックまたはSpaceで押すたびに背景色と押下状態が切り替わります。",
    reference: "https://developer.mozilla.org/en-US/docs/Web/API/Element/classList", related: ["js-class-toggle", "css-class-selector", "beginner-css-state-class"],
  },
  {
    kind: "sample", slug: "beginner-css-class-match", name: "CSS class selector match", nameJa: "CSSでクラスを指定しても効かないときの確認",
    topics: ["CSS", "HTML", "エラー・トラブル解決"], level: "初級",
    description: "同じ段落を2つ並べて、クラスを付けた行だけに線が出るかを確かめます。HTMLでは notice、CSSでは先頭にドットを付けて .notice と書きます。",
    aliases: aliases("クラス名を付けたのに色が変わらない|CSSでクラスを指定しても効かない|classにドットは必要？|CSSを書いたのにクラスが反映されない"),
    example: "開発者ツールで対象の段落を選び、スタイル欄を見ます。.notice がなければ、HTMLのクラス名とCSSの綴りを照合します。別ファイルなら、ネットワーク欄で目的のCSSが読み込まれたかも確認します。",
    change: "1行目の class=\"notice\" を2行目に移してみましょう。線と太字も2行目に移れば、クラス指定が届いています。",
    caution: "スタイル欄で宣言に取り消し線があれば、同じプロパティを上書きしたルールを確認します。値に警告があれば単位や綴りを見直します。",
    code: {
      html: '<p class="notice">本日は午後から開館します。</p>\n<p>明日は通常どおり開館します。</p>',
      css: ".notice {\n  border-left: 4px solid #075e53;\n  padding-left: .75em;\n  font-weight: 700;\n  color: #075e53;\n}",
    },
    expected: "「本日は」で始まる段落だけに左の線が付き、文字が太くなります。",
    reference: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/Class_selectors", related: ["fix-specificity", "css-class-selector", "html-link-stylesheet", "beginner-css-state-class"],
  },
  {
    kind: "sample", slug: "beginner-js-id-match", name: "DOM ID lookup with and without #", nameJa: "JavaScriptでIDを指定したのに要素が取れないときの確認",
    topics: ["JavaScript", "HTML", "エラー・トラブル解決"], level: "初級",
    description: "getElementById にはIDそのものを、querySelector には # を付けたCSSセレクターを渡します。2通りの書き方で同じ段落が見つかるかを比べます。",
    aliases: aliases("getElementByIdでnullになる|IDを指定したのに要素が取れない|IDにシャープを付けると見つからない|JavaScriptで要素を見つけられない|IDの前にシャープは必要？"),
    example: "HTMLの後にスクリプトを置きます。片方だけ失敗したら # と大文字・小文字を確認し、両方で見つからなければ実行時点で対象のHTMLがあるかを確認します。",
    change: "getElementById の引数だけを '#notice' に変えると、どちらの指定を見直すかが表示されます。'notice' に戻して結果を比べます。",
    caution: "同じIDはページ内で一度だけ使います。後から追加する段落は、追加した後で取得します。",
    code: {
      html: '<p id="notice">本日開館</p>\n<output id="result"></output>',
      javascript: `const byId = document.getElementById('notice');
const bySelector = document.querySelector('#notice');
const result = document.getElementById('result');

if (!byId && !bySelector) {
  result.textContent = 'IDと実行のタイミングを確認';
} else if (!byId) {
  result.textContent = 'getElementById の引数を確認';
} else if (!bySelector) {
  result.textContent = 'querySelector の指定を確認';
} else if (byId === bySelector) {
  result.textContent = '同じ段落を取得しました：' + byId.textContent;
} else {
  result.textContent = '別の要素を取得しています';
}`,
    },
    expected: "「同じ段落を取得しました：本日開館」と表示されます。",
    reference: "https://developer.mozilla.org/en-US/docs/Web/API/Document/getElementById", related: ["fix-null", "fix-script-order", "js-get-element-by-id", "js-query-selector"],
  },
];
