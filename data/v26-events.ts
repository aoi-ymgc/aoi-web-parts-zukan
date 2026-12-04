import { aliases, apiRef, type Entry } from "./schema.ts";

type EventGuide = readonly [id: string, event: string, label: string, when: string, target: string, usage: string,
  distinction: string, caveat: string, phrases: string];

const guides: readonly EventGuide[] = [
  ["dom-ready","DOMContentLoaded","DOMの構築が完了したら初期化","HTMLの解析とdefer・モジュールスクリプトの実行が終わったとき。画像やサブフレームの完了は待ちません。","Document","要素を取得して初期アニメーションの準備やリスナー登録をする","loadはページの画像を含む読み込みも待ちます。DOM参照だけならこのイベントで十分です。","非同期スクリプトの実行時には発火済みの場合があります。readyStateを先に確認します。","ページを開いたときにアニメーションさせたい|HTMLを読み終わってからボタンを探す|画面が組み立てられた直後だけ動かす|DOMが揃ってから初期化|読み込み直後の初期処理|画像を待たずに初期化する"],
  ["page-load","load","画像を含む読み込み完了を待つ","Windowでは文書と依存するリソースの読み込み後に発生します。遅延ロード画像は待機の対象外です。","Window","画像を含む読み込み後に寸法を使う。特定の画像だけなら、その要素のloadやdecode()を検討する","DOMContentLoadedはDOM構築を待つ用途です。画像単体のloadとWindowのloadも対象が異なります。","画像ごとの未取得も扱うにはerrorを読んでください。発火済みならreadyStateや画像のcomplete・naturalWidthを確認します。","写真が全部出てから処理する|画像も読み切ってから実行したい|ページの読込完了後に幅を測る|初期描画の素材の完了を待つ|window.onloadのタイミング"],
  ["click","click","ボタンを押したら処理を呼ぶ","ボタンの起動時。ネイティブのbuttonはポインター操作やEnter・Spaceで起動できます。","Element","カードの選択を更新し、詳細セクションへ移動する","pointerdownは押し始めです。実行を確定する操作にはbuttonのclickを使います。","divにクリックだけを付けるとキーボードで使えないことがあります。送信しないbuttonにはtypeを指定します。","カードを押したら処理したい|ボタンをクリックした時に動かす|タップで関数を呼び出す|Enterでもクリックと同じ処理|ボタンが押されたことを調べる"],
  ["double-click","dblclick","連続した二回のクリックを検知","短時間に同じ対象を二回クリックした後。通常のclickも先に発生します。","Element","表の項目を素早く編集する補助操作を用意する","clickは一回の起動です。タッチではダブルタップを同じ操作として扱えるとは限りません。","主要操作には別のボタンを併設します。単発クリックで即時移動すると二回目が届きません。","二回続けて押したら編集|ダブルクリックを拾う|素早く二回押す操作|クリックとダブルクリックの順番"],
  ["mouse-enter","mouseenter","マウスが領域に入ったときだけ処理","マウスが要素の領域に入ったとき。バブリングせず、子の間の移動で親に再通知しません。","Element","マウスで領域に入ったタイミングを計測する","mouseoverはバブリングし、子への移動も拾えます。見た目だけならCSSの:hoverを使えます。","重要な表示はfocusやタップからも操作できるようにします。","マウスが要素に入ってきた瞬間|子要素の上へ移っても再実行しない|カーソルを乗せたときだけ動く|マウスの進入を拾う"],
  ["mouse-leave","mouseleave","マウスが領域から離れたことを検知","マウスが要素と子孫を含む領域から離れたとき。バブリングしません。","Element","マウスで領域を出た際に一時的な状態を消す","mouseoutは子への移動でも発生します。装飾を戻すだけなら:hoverとtransitionで対応します。","要素の削除に伴う後始末をこのイベントだけに任せません。","マウスを離したら元に戻したい|カーソルが外れたら処理|子から出た時は無視したい|マウスで領域の外に出た"],
  ["mouse-over","mouseover","子も含めマウスの移動を委譲で受け取る","マウスが要素に乗ったとき。バブリングし、子要素の境界も通知されます。","Element","一覧の親でイベントを受け、どの子に乗ったか調べる","mouseenterはバブリングしません。タッチやペンも扱う場合はPointer Eventsを検討します。","親の内外だけを判定するにはrelatedTargetとcontains()で内部の移動を除きます。","マウスが乗った子を親で拾う|リストのどの項目を指したか|マウスのバブリングで委譲|子要素に入るたびイベント"],
  ["mouse-out","mouseout","マウスが離れるイベントを親で拾う","マウスが要素を離れたとき。子への移動でも発生し、バブリングします。","Element","一覧を一つのリスナーで監視する場合の離脱を記録する","mouseleaveは要素の外へ出た場合に限られ、バブリングしません。","relatedTargetがnullなら他の閲覧領域への移動なども考慮します。","親要素でマウスアウトを拾う|子への移動でも外れたイベント|マウスの離脱をイベント委譲|子の境界でmouseoutになる"],
  ["pointer-enter","pointerenter","マウスやペンの進入を受け取る","ポインターが領域に入ったとき。ホバーできない端末ではpointerdownに伴って発生する場合があります。","Element","pointerTypeでペンなどの入力装置を把握する","mouseenterはマウス系イベントです。pointerenterはバブリングしません。","pointerenterだけでタッチ操作のホバーを再現しないようにします。","タッチやペンも含めて入った瞬間|ポインターが入ったイベント|ペンをかざした時|マウス以外で乗せた時"],
  ["pointer-leave","pointerleave","ポインターが領域から出たときに処理","ポインターが要素の判定範囲を離れたとき。バブリングしません。","Element","マウスやペンの離脱後に一時表示を解除する","pointeroutはバブリングし、内部の境界でも発生します。","ドラッグ中の後始末にはpointerupとpointercancelを合わせて扱います。","ペンを離したら表示を消す|ポインターが領域から出た|タッチ可能な部品から外れた|ポインタの離脱"],
  ["pointer-down","pointerdown","押し始めを検知する","ポインターがアクティブになったとき。マウスでは押されているボタンがない状態から最初の押下です。","Element","ドラッグや長押しの開始時点を記録する","clickは起動の確定です。通常のボタンの実行にはclickが適します。","ポインター操作がOSによって中断される場合にpointercancelを扱います。","指が触れた瞬間にドラッグを始める|押し始めを調べる|長押し計測の開始|タッチとマウスを同じイベントで"],
  ["pointer-up","pointerup","押していた入力が終わったことを検知","ポインターが非アクティブになったとき。マウスでは最後のボタンの解放時です。","Element","ドラッグの終点を記録し、途中状態を解除する","clickは起動を表します。pointerupは位置やpointerIdを持ちます。","要素外で離した場合に備え、ドラッグではポインターキャプチャとpointercancelを検討します。","指を浮かせたらドラッグを終える|押しっぱなしを離した瞬間|ドラッグの終了位置|入力ごとのポインター解放"],
  ["scroll","scroll","移動するスクロール位置を読む","文書やスクロール領域の位置が変わったとき、移動中に繰り返し発生します。","Element","進捗や該当セクションを更新する。実際にスクロールする要素へ登録する","scrollendは移動が完了した時点です。IntersectionObserverは交差状態の変化で通知します。","毎回すべてのDOMを書き換えないようにします。座標の読み取りと更新をrequestAnimationFrameにまとめ、重い処理は別途頻度を制御します。","下へ動くたび位置を取りたい|スクロールのたびに更新|スクロール量を取得|縦に読んだ距離を知りたい"],
  ["scroll-end","scrollend","スクロールが止まった時点を取得","スクロール位置の更新が終わり、ジェスチャーが完了して保留中の移動がないとき。位置が変わらなければ発生しません。","Element","スナップ移動の完了後にページ番号を確定する","scrollは途中も発生します。デバウンスによる代替は静止時間の近似です。","製品の対応版を原典で確認します。未対応ならscrollに基づく近似へ切り替えます。","スクロールが止まった時だけ|スムーススクロール完了後|横スライドが落ち着いた時|スクロール終点の通知"],
  ["resize","resize","ブラウザの表示領域の幅が変わったら処理","現在のブラウザでは通常Windowの表示領域のサイズが変わったときに発生します。","Window","画面幅が変わった後にキャンバスなどの寸法を見直す","一部の要素だけのサイズはResizeObserverで監視できます。幅でCSSを変えるだけならメディアクエリです。","画面幅の分岐だけならmatchMediaのchangeも使えます。resizeの高頻度の発火を考慮します。","ウィンドウの幅を変えたら処理|画面サイズが変わったか|ブラウザを狭めたタイミング|ウィンドウのリサイズを監視"],
  ["input","input","入力するたびに値を読む","入力欄などをユーザー操作で変更したとき。テキスト欄では打つ途中も発生します。","Element","入力中に文字数や候補を更新する","changeは変更の確定時です。プログラムでvalueを設定しただけではinputは自動発火しません。","日本語の変換中に確定扱いしないようにisComposingやcompositionendを確認します。","一文字打つたび内容を出す|入力の途中から候補を変える|タイプ中の値を見たい|入力欄を消したら件数更新"],
  ["change","change","選択や入力の確定を受け取る","選択やチェックの変更確定時。一般的なテキスト入力では編集した後でフォーカスを外したときなどです。","HTMLElement","選択肢で案内文や追加項目を切り替える","inputは入力途中も発生します。値のないクリックと変更を区別できます。","focusが外れる前に反映が必要ならinputを検討します。","選択肢を決めたら説明が変わる|チェックを切り替えたタイミング|入力の確定イベント|セレクトの変更を拾う"],
  ["submit","submit","フォームの送信を一か所で扱う","フォームがユーザー操作やrequestSubmit()により送信されるとき。検証失敗で止まる場合は発生しません。","HTMLFormElement","送信時に入力をまとめて確認する。確認画面では既定の送信を止める","buttonのclickはボタン操作のみです。form.submit()はこのイベントも制約検証も通しません。","プレビューや確認画面ではpreventDefault()を呼びます。実際に送る場合はサーバーでも検証します。","フォーム送信時に確認したい|Enterで送られたときも拾う|申込ボタンの送信を止める|フォームのsubmitとclickの違い"],
  ["focus","focus","入力や操作の対象になったときに処理","要素にフォーカスが当たったとき。バブリングしません。","Element","キーボードで入力欄へ入った時に補足を表示する","親で受け取る場合はfocusinまたはキャプチャを使います。見た目だけなら:focus-visibleで対応できます。","フォーカス時に勝手に別ページへ移動しないようにします。","入力欄にカーソルを置くと説明|Tabで来たら動かす|今選ばれた入力欄を知りたい|フォーカスを得たら実行"],
  ["blur","blur","入力欄からフォーカスが離れたとき","要素がフォーカスを失ったとき。バブリングしません。","Element","入力の途中ではなく欄を出たときに形式を確認する","focusoutはバブリングします。changeは値の変更が条件です。","フォーカスを失うたび強制的に元の欄へ戻すとキーボードを妨げます。","入力欄を離れたら検証|別の欄に移ってから確認|カーソルを外した時|フォーカスを失うイベント"],
  ["key-down","keydown","キーを押した時に処理","キーを押した時点。長押しで繰り返す場合にはrepeatがtrueです。","Element","タブの矢印キーやEscapeの操作を扱う","keyupはキーを離した時点です。テキストの変化だけが必要ならinputです。","修飾キーやIME変換中を確認します。ページ全体の標準ショートカットをむやみに止めません。","エスケープキーを押したら閉じる|矢印キーで移動する|押し始めたキーを調べる|キーボードの長押しを除外"],
  ["key-up","keyup","キーを離した時に処理","押していたキーを離したとき。押した時と離した時でフォーカス対象が違う場合があります。","Element","継続操作の押下状態を解除する","keydownは押した直後から使えます。文字入力の確定をkeyupだけで判定するとIMEで意図とずれます。","フォーカス喪失時も含めてキーの状態をリセットします。","キーを離したことを拾う|押していたキーを戻したとき|離した時点のキーボード操作|keyupがkeyup対象とずれる"],
  ["transition-end","transitionend","CSSの状態変化が終わった後に処理","CSS transitionが完了したとき。対象プロパティごとに発生します。","Element","閉じる演出が終わってからDOMの最終状態を反映する","animationendはCSSの@keyframesを使うアニメーションの完了です。","時間が0の場合や途中で取り消された場合は発火しません。propertyNameと中断経路を確認します。","背景色が切り替わり終えた後|CSSの変化が完了したら実行|透明になる演出の終了を待つ|transition終了のイベント"],
  ["animation-start","animationstart","CSSアニメーションの開始を検知","CSSアニメーションが始まった時点。正のanimation-delayがあれば待ち時間の後に発生します。","Element","演出開始を記録し、別の表示の開始時点を確認する","transitionにはtransitionstartがあります。animationstartは@keyframesによる動きに使います。","動きを減らす設定でアニメーション自体を無効にした場合も、必要な状態更新を行います。","キーフレームの動きが始まったら|遅延後のアニメ開始を知りたい|動きのスタートイベント|CSSアニメ開始を測る"],
  ["animation-end","animationend","CSSアニメーションの終了を検知","CSSアニメーションが正常に終わった時点。途中で削除されると発生しません。","Element","目立たせる表示が終わった後に補助的なクラスを外す","transitionendは値の状態間の変化の完了です。","animationNameで対象を絞り、動きの軽減・中断時も最終状態を作れるようにします。","キーフレーム終了後に処理|演出が済んだときクラスを外す|CSSのアニメが終わったのを知りたい|複数アニメから終了を選ぶ"],
];

export const practiceEvents: Entry[] = guides.map(([id, event, label, when, target, usage, distinction, caveat, phrases]) => {
  const slug = "js-event-" + id;
  const selector = target === "Window" ? "window" : target === "Document" ? "document" :
    target === "HTMLFormElement" ? 'document.querySelector("form")' :
    ["input", "change", "focus", "blur"].includes(event) ? 'document.querySelector("input, select, textarea")' :
    ["scroll", "scrollend"].includes(event) ? 'document.querySelector("[data-scroll-area]")' : 'document.querySelector("[data-example]")';
  const handler = `function handle(event) {
  ${event === "submit" ? "event.preventDefault();\n  " : ""}console.log(event.type);
}`;
  const snippet = event === "DOMContentLoaded" ? `const controller = new AbortController();
function init() {
  const panel = document.querySelector("[data-panel]");
  if (panel) panel.classList.add("is-ready");
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true, signal: controller.signal });
} else {
  init();
}
// 画面を破棄する場合は controller.abort() を呼びます。` : `const target = ${selector};
const controller = new AbortController();
${handler}
target?.addEventListener("${event}", handle, { signal: controller.signal });
// この画面を外すときは controller.abort() を呼びます。`;
  const related = ["js-event-listener", "js-event-listener-remove", "fix-double-event"];
  if (event === "DOMContentLoaded") related.push("js-event-page-load", "js-document-ready-state");
  if (event === "load") related.push("js-event-dom-ready");
  if (event === "scroll" || event === "scrollend") related.push("js-practice-scrollspy", "scroll-reveal");
  return {
    kind: "concept", slug, name: event, nameJa: label, topics: ["JavaScript", "JavaScript実務パターン"], level: "初級",
    description: when, aliases: aliases(phrases), example: usage + "場面で使います。",
    expected: event === "DOMContentLoaded" ? "DOMの構築後、対象があればクラスが追加されます。" : "対象でイベントが起きるとコンソールにイベント名が出ます。",
    change: "対象は" + target + "です。コードの対象セレクターとハンドラー本体を用途に合わせます。",
    caution: caveat,
    explanation: [
      { title: "タイミングと似た技術", text: distinction },
      { title: "登録の重複と解除", text: "初期化関数を同じ部品に繰り返して呼ばないようにします。解除時は同じ関数参照でremoveEventListener()を使うか、登録時に渡したAbortSignalをabort()で中断します。" },
      { title: "互換性", text: event === "scrollend" ? "対応状況はブラウザや版で異なります。onscrollendの有無を確認し、導入対象は参照先の互換性表で照合します。"
        : "イベントの対応版とaddEventListener()のsignalオプションの対応版を参照資料で確認します。signalを使えない環境では同じリスナーをremoveEventListener()で解除します。" },
    ],
    snippet, language: "JavaScript", reference: apiRef + target + "/" + event + "_event", related,
  };
});
