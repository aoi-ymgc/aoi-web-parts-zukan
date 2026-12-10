import { aliases, type Entry } from "./schema.ts";

const chrome = "https://developer.chrome.com/docs/devtools/javascript/";
const common = { topics: ["JavaScript", "JavaScript実務パターン"] as const, level: "初級" as const };

export const debugGuides: Entry[] = [
  {
    kind: "concept", slug: "js-devtools-dom-attribute-breakpoint", name: "DevTools DOM attribute breakpoint", nameJa: "属性を書き換えたJavaScriptの行で止める",
    ...common, topics: [...common.topics],
    description: "指定した要素のclass、hidden、aria-expandedなどの属性が変わるとき、変更を行う処理で一時停止します。",
    aliases: aliases("属性変更ブレークポイント|DOMブレークポイント|どのJSがクラスを書き換えたか|HTML属性が勝手に切り替わる原因|hiddenを外した処理を追う"),
    example: "補足の表示や非表示が切り替わったとき、どの処理が表示状態を書き換えたかを調べます。",
    change: "Elementsで変更される要素を右クリックし、Break on → Attribute modifications を選びます。操作を一度再現し、止まった行とCall Stackを確認します。",
    caution: "選んだノードの属性が対象です。子要素の増減はSubtree modifications、表示に効いたCSSはComputedから調べます。",
    snippet: "const panel = document.createElement('p');\npanel.textContent = '補足';\npanel.hidden = true;\nconst toggle = document.createElement('button');\ntoggle.textContent = '切り替える';\ntoggle.type = 'button';\ntoggle.addEventListener('click', () => { panel.hidden = !panel.hidden; });\ndocument.body.append(toggle, panel);",
    expected: "追加されたp要素に属性の停止点を付けてボタンを押すと、hiddenを変更する行で止まります。",
    explanation: [{ title: "Chrome・Edge", text: "Elements の右クリックの Break on を使います。表示名はブラウザの言語によって変わります。" }],
    language: "JavaScript", reference: chrome + "breakpoints/#dom", related: ["js-devtools-call-stack", "js-devtools-event-breakpoint"],
  },
  {
    kind: "concept", slug: "js-devtools-call-stack", name: "DevTools Call Stack", nameJa: "どの関数から呼ばれたかをたどる",
    ...common, topics: [...common.topics],
    description: "Sources の Call Stack で、停止した関数から呼び出し元へ逆向きにたどります。",
    aliases: aliases("コールスタックの見方|どの関数から呼ばれているか知りたい|デバッガーで関数の呼び出し元を確認したい|呼び出し元へさかのぼる"),
    example: "同じ描画関数を複数のボタンが使うとき、どの操作から到達したかを確認します。",
    change: "処理を一度再現し、関数の中で停止します。Call Stack の先頭が現在の処理、その下が同期的な呼び出し元です。行を選ぶと該当フレームに切り替わります。",
    caution: "停止点の位置は処理順の一断面です。await やタイマーをまたぐ処理を、表示される同期フレームだけで判断しません。",
    snippet: "function formatTotal(total) {\n  return total + '件'; // この行で停止\n}\nfunction refresh() {\n  return formatTotal(3);\n}\nrefresh();",
    expected: "formatTotal の return で停止すると、その下に refresh の呼び出しが見えます。",
    explanation: [
      { title: "次にどこを見るか", text: "既に停止しているときは Call Stack。まだ入口が分からなければ、先にイベントリスナーのブレークポイントを使います。" },
      { title: "Chrome・Edge", text: "両方とも Sources（ソース）の Call Stack を使います。ドック幅・表示言語によって位置とラベルが変わります。" },
    ],
    language: "JavaScript", reference: chrome, related: ["js-devtools-event-breakpoint", "js-devtools-scope", "fix-double-event"],
  },
  {
    kind: "concept", slug: "js-devtools-scope", name: "DevTools Scope", nameJa: "処理を止めて変数に入っている値を見る",
    ...common, topics: [...common.topics],
    description: "Sources の Scope で、選択した呼び出しフレームから見える変数と値を確認します。",
    aliases: aliases("スコープパネルの見方|デバッガーで変数の中身を見る|変数に何が入っているか確認したい|ブレークポイントで止めた後の値"),
    example: "ボタンで増える数が想定外のとき、表示更新より前の値と変換後の値を比べます。",
    change: "Sources で代入の行に停止点を置きます。停止後に Step over で一行進め、Scope の Local で代入後の値を確認します。",
    caution: "停止した行は原則まだ実行されていません。値がないときは先にフレームと停止位置を確認します。業務の値や識別子を他サービスへ貼り付けません。",
    snippet: "function increase(current) {\n  const next = Number(current) + 1; // この行で停止\n  return next;\n}\nincrease('3');",
    expected: "Step over 後の Local で current は文字列 '3'、next は数値 4 です。",
    explanation: [{ title: "Scope と Watch の使い分け", text: "Scope はその時点で見える変数を一覧にします。特定の値を繰り返し見るときは Watch を使い、処理を変える式は入れません。" }],
    language: "JavaScript", reference: chrome, related: ["js-devtools-breakpoint", "js-devtools-call-stack"],
  },
];
