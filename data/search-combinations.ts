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

export function findSearchCombination(input: string): Omit<Combination, "cues"> | undefined {
  const query = normalize(input).slice(0, 160);
  const { conceal, noJavaScript } = readSearchConditions(query);
  if (conceal) return undefined;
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
