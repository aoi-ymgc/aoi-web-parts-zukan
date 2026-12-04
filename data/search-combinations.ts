import { detectSearchCapabilities } from "./search-capabilities.ts";
import { normalize, readSearchConditions } from "./search-query.ts";

type Combination = {
  cues: readonly RegExp[];
  steps: readonly (readonly [slug: string, role: string])[];
  summary: string;
  recipe?: string;
};

const combinations: readonly Combination[] = [
  {
    cues: [/すまほ|すまーとふぉん|もばいる|狭い画面/u, /下|底|ふったー/u, /ぼたん|cta|申し込|資料請求/u, /ふわ|じわ|だんだん|せり上|すらいど|ふぇーど/u],
    steps: [
      ["recipe-mobile-consultation", "画面の下にボタンを固定"],
      ["css-media-width-range", "表示する画面幅を指定"],
      ["css-fade-in", "透明な状態から表示"],
    ],
    summary: "画面の下に固定したボタンを、設定した画面幅のときだけ表示します。",
  },
  {
    recipe: "recipe-anchor-header",
    cues: [/固定|追従|貼り付|張り付|上に残/u, /へっだー|なび|目次/u, /あんかー|ぺーじ内りんく|飛び先|移動先/u, /隠|見え|覆|かぶ|ずら|重な/u],
    steps: [
      ["html-anchor-link", "見出しへのリンクを作る"],
      ["css-sticky", "ナビを上端に留める"],
      ["css-scroll-margin", "移動先の上に余白を取る"],
    ],
    summary: "ページ内リンクの移動先に余白を設けると、追従ヘッダーが見出しを覆うのを防げます。",
  },
  {
    cues: [/確認画面|確認してから|確認して送|送る前に確認/u, /ふぉーむ|入力|問い合わせ/u],
    steps: [
      ["recipe-contact-validation", "未入力や入力ミスを確認"],
      ["recipe-form-review", "確認画面で訂正できるようにする"],
      ["html-dialog", "確認を別枠に出したい場合"],
    ],
    summary: "まず入力内容を検証し、確認状態を表示します。モーダルを使う場合は閉じたあとのフォーカスも確認します。",
  },
  {
    cues: [/画像|写真|さむね/u, /枠|比率|さいず|大きさ/u, /押|くりっく|たっぷ/u, /拡大|大きく|ずーむ/u],
    steps: [
      ["css-object-fit", "一覧では画像を同じ大きさの枠に収める"],
      ["lightbox", "選んだ画像を画面の手前で拡大する"],
    ],
    summary: "一覧の画像は枠に合わせ、選んだ画像を別の表示で詳しく見せます。",
  },
  {
    cues: [/入力|打[つっち]|たいぴんぐ/u, /検索|候補|絞り込/u, /少し待|間をお|一息|入力が止|打ち終/u],
    steps: [
      ["js-debounce", "入力が止まってから検索を開始"],
      ["combobox", "結果を選べる候補として表示"],
    ],
    summary: "短時間に続けて入力した場合は、最後の入力に対する検索結果を候補に出します。",
  },
];

const browseSteps = [
  ["scroll-reveal", "章が見える位置を監視"],
  ["js-practice-scrollspy", "現在の章とナビゲーションを同期"],
  ["js-practice-state", "選択と現在位置を状態に記録"],
  ["js-practice-theme", "章に応じてテーマを変更"],
  ["js-practice-cta", "案内ボタンの文言・表示を更新"],
  ["js-practice-sync", "複数のUIを共通関数で更新"],
] as const;
const jumpSteps = [
  ["js-event-click", "カードやナビの起動を受け取る"],
  ["html-data-attributes", "操作対象をdata属性で識別"],
  ["js-scroll-into-view", "指定の詳細セクションへ移動"],
] as const;
const serviceCues = [/法人|企業|事業|金融/u, /比較表|比較|ぷらん|こーす/u, /faq|質問|注意事項/u, /cta|相談|追従|申し込/u];
const inputCues = /ふぉーむ|申し?込|問い合わせ|入力|記入欄/u;
const formCues = [inputCues, /確認画面|入力.{0,5}確認|確認してから|内容を確認|見直|(?:追加|切替).{0,6}欄/u, /完了|戻[するっれ]|段階|すてっぷ|数段/u];
const navigation = /なび|目次|めにゅー|現在地|上.{0,4}たぶ/u;
const theme = /背景|てーま|配色|ぺーじの色/u;
const actionButton = /cta|ぼたん|申し込|相談/u;
const browseCues = [/すくろーる|現在位置|(?:見|読ん?)[てでい].{0,4}(?:場所|章)|表示中|読み進/u, navigation, theme];
const selectionCues = [/かーど|商品|すたいる|ぷらん/u, /押|選|くりっく|たっぷ/u];
const jumpCue = /移動|下.{0,4}(?:飛|進)|すくろーる|詳細.{0,4}(?:送|進|飛)|見出し.{0,4}進む/u;
const dialogCue = /もーだる|だいあろぐ|小窓|別窓/u;
const focusReturnCue = /(?:ふぉーかす|焦点).{0,12}戻|元.{0,8}(?:ぼたん|起点).{0,6}戻/u;

function findPracticalCombination(query: string): Omit<Combination, "cues"> | undefined {
  const matches = (cues: readonly RegExp[]) => cues.every((cue) => cue.test(query));
  const selection = matches(selectionCues);
  if (matches(browseCues) || (selection && matches([theme, actionButton, /なび|切り替|たぶ|めにゅー/u]))) {
    const steps = [...(selection ? jumpSteps : [jumpSteps[2]]),
      ...(/固定.{0,4}へっだー|へっだーの下/u.test(query) ? [["css-scroll-padding", "上端の固定ナビの高さを確保"]] as const : []),
      ...browseSteps];
    return {
      recipe: selection ? "style-selection-lp" : "scroll-linked-page",
      steps,
      summary: selection ? "カードで選んだ状態とスクロールで見えている場所から、メニューと配色、案内ボタンを更新します。"
        : "表示中の章を判定して、ナビ、配色、案内ボタンへ現在の状態を反映します。",
    };
  }
  if (matches(serviceCues)) return {
    recipe: "service-introduction-lp",
    steps: [["recipe-plan-comparison", "利用範囲を表で比較"], ["html-details", "質問を開閉"],
      ["js-practice-cta", "条件に合う案内ボタンを表示"], ["html-dialog", "詳細案内を表示"]],
    summary: "比較表とFAQでサービスの内容を案内し、現在位置に合わせて相談の導線を表示します。",
  };
  if (selection && matches([dialogCue, focusReturnCue, /注意|開閉|折り畳/u])) return {
    recipe: "style-selection-lp",
    steps: [["js-practice-state", "選択状態を保つ"], ["js-practice-tab", "同じ枠の説明を切り替える"],
      ["html-dialog", "詳細案内を表示"], ["fix-focus-return", "閉じたら押したボタンに戻る"],
      ["html-details", "注意事項を個別に開閉"], ["js-practice-cta", "現在の案内を表示"]],
    summary: "選択状態と案内を同期し、モーダルの開閉とフォーカス、注意事項の表示を扱います。",
  };
  if (matches(formCues)) return {
    recipe: "multi-step-application",
    steps: [["js-event-submit", "フォームの確認操作を受け取る"], ["recipe-contact-validation", "入力を検証"],
      ["recipe-form-review", "入力内容を確認"], ["js-practice-state", "入力・確認・完了を切り替える"]],
    summary: "入力値を保ちながら、確認画面へ進む、訂正に戻る、完了を表示する処理を組み合わせます。",
  };
  if (matches([dialogCue, focusReturnCue, /背面|背景|すくろーる/u])) return {
    steps: [["html-dialog", "モーダルを開いて背景側の操作を無効にする"],
      ["fix-focus-return", "閉じたら起点へフォーカスを戻す"],
      ["css-overflow", "表示中は背景のスクロールを止める"]],
    summary: "モーダルを開いている間の背景操作と、閉じた後のフォーカスを制御します。",
  };
  if (matches([/ime|変換/u, /確定|変換が終/u, /検索|応答|問い合わせ/u, /古[いく]|中止|止め/u])) return {
    steps: [["js-event-is-composing", "日本語入力が変換中か確認"], ["js-abort-controller", "前のリクエストを中断"],
      ["fix-stale-response", "新しい入力の結果だけ反映"], ["js-debounce", "連続入力から検索の実行をまとめる"]],
    summary: "変換中は検索を保留し、確定後に検索します。古いリクエストの中断と、遅れて届く応答の無視を組み合わせます。",
  };
  if (matches([/まうす|ほばー/u, /きーぼーど|ふぉーかす/u, /あにめーしょん|動き/u, /動き.{0,8}(?:苦手|減)|reduce/u])) return {
    steps: [["css-media-hover", "ホバー可能な入力機器を判定"], ["css-focus-visible", "キー操作時のフォーカスを表示"],
      ["css-transition-duration", "変化にかける時間を設定"], ["css-media-reduced-motion", "利用者の設定に応じて動きを減らす"]],
    summary: "ホバーの装飾は対応する入力機器に適用し、キーボードの操作位置は別の条件で示します。",
  };
  if (selection && jumpCue.test(query) && /詳|箇所|ところ|せくしょん|下/u.test(query)) return {
    steps: jumpSteps,
    summary: "カードに移動先を持たせ、選択したときに対応するセクションへ移動します。",
  };
}

function findKnownCombination(input: string): Omit<Combination, "cues"> | undefined {
  const query = normalize(input).slice(0, 160);
  const { conceal, noJavaScript } = readSearchConditions(query);
  const practical = noJavaScript ? undefined : findPracticalCombination(query);
  if (conceal && !practical) return undefined;
  if (practical) return practical;
  if (/下|底/u.test(query) && /ぼたん|cta|申し込|資料請求/u.test(query) &&
      /すまほ|もばいる|携帯|狭い画面/u.test(query) && /ふわ|じわ|ふぇーど|透明/u.test(query) &&
      /すくろーる(?:する[とた]|した[らと後]|してから)|読み進.{0,8}(現れ|出)/u.test(query)) {
    const positioning = ["css-position-fixed", "ボタンを画面下に固定"] as const;
    const breakpoint = ["css-media-width-range", "狭い画面だけに適用"] as const;
    if (noJavaScript) {
      return { steps: [positioning, breakpoint, ["css-platform-scroll-animation-timeline", "対応ブラウザでスクロール位置と動きを結ぶ"]],
        summary: "CSSだけで試せる構成です。スクロール連動に対応しないブラウザ向けに、常時表示などの代替も用意します。" };
    }
    return { steps: [positioning, breakpoint, ["scroll-reveal", "所定の位置にスクロールしたら表示を開始"], ["css-fade-in", "透明な状態から表示"]],
      summary: "本文中の目印を監視し、目印が見えた時に固定ボタンを表示します。各記事のコードを組み合わせて使います。" };
  }
  if (noJavaScript && /下|底/u.test(query) && /ぼたん|cta|申し込/u.test(query) &&
      /すまほ|もばいる|狭い画面/u.test(query) && /ふわ|じわ|ふぇーど|透明/u.test(query)) {
    return {
      steps: [["css-position-fixed", "画面の下に固定"], ["css-media-width-range", "表示する幅を指定"],
        ["css-fade-in", "透明な状態から表示"]] as const,
      summary: "CSSで位置と表示する幅を決め、アニメーションでボタンを表示します。",
    };
  }
  return combinations.find(({ cues }) => cues.every((cue) => cue.test(query)));
}

export type SearchCombination = Omit<Combination, "cues"> & { partial?: boolean };

export function findSearchCombination(input: string, deriveRoles = false): SearchCombination | undefined {
  const known = findKnownCombination(input);
  if (!deriveRoles) return known;
  const query = normalize(input.slice(0, 160));
  if (query.length < 18) return known;
  const { clauses, matches } = detectSearchCapabilities(query);
  const additionalRequest = /(?:さらに|加えて|それから)[、 ]*(.{8,})$/u.exec(query)?.[1];
  const unrecognizedRequest = Boolean(known?.recipe && additionalRequest &&
    /(?:したい|させたい|ほしい|ようにする)/u.test(additionalRequest) &&
    !detectSearchCapabilities(additionalRequest, false).matches.length);
  const joined = /(?:とともに|と一緒に|両方|別々|それぞれ|つつ|加え|だけは|その後|ようにして|ようにし、|ても|し、|しつつ)/u.test(query);
  const roles = matches.sort((left, right) => left.clause - right.clause || right.strength - left.strength);
  if (roles.length < 2 || (clauses.length < 2 && !joined) ||
      (new Set(roles.map(({ clause }) => clause)).size < 2 && !joined)) {
    if (unrecognizedRequest && known) return { steps: known.steps, partial: true,
      summary: "確認できた条件に対応する技術を案内します。追加の条件に対応する完成例は特定できませんでした。" };
    return known;
  }

  const steps = new Map(known?.steps);
  for (const { slug, label } of roles) {
    if (!steps.has(slug)) steps.set(slug, label);
  }
  // Existing recipes are accepted for their authored scope. Additional roles
  // stay visible separately and cannot turn a partial match into a full match.
  const exactRecipe = !unrecognizedRequest && known?.recipe && roles.every(({ slug }) => known.steps.some(([covered]) => covered === slug));
  return {
    steps: [...steps],
    ...(exactRecipe && { recipe: known.recipe }),
    partial: !exactRecipe,
    summary: exactRecipe ? known.summary : "入力から読み取れた条件ごとに、実装で使える技術を確認できます。",
  };
}
