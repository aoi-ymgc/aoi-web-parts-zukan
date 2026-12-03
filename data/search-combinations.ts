import { normalize, readSearchConditions } from "./search.ts";

const combinations = [
  {
    cues: [/すまほ|すまーとふぉん|もばいる/u, /下|底|ふったー/u, /ぼたん|cta|申し込/u, /ふわ|じわ|だんだん|せり上|すらいど|ふぇーど/u],
    targets: ["recipe-mobile-consultation", "css-media-width-range", "css-fade-in"],
    summary: "追従CTAで位置を決め、メディアクエリで表示範囲を絞り、フェードで表示を切り替えます。",
  },
  {
    cues: [/固定|追従|貼り付き|張り付き/u, /へっだー|なび/u, /あんかー|ぺーじ内りんく|飛び先|移動先/u],
    targets: ["html-anchor-link", "css-scroll-margin", "css-sticky"],
    summary: "ページ内リンクの移動先に余白を設けると、追従ヘッダーが見出しを覆うのを防げます。",
  },
  {
    cues: [/確認画面|確認してから|確認して送|送る前に確認/u, /ふぉーむ|入力|問い合わせ/u],
    targets: ["recipe-form-review", "recipe-contact-validation", "html-dialog"],
    summary: "まず入力内容を検証し、確認状態を表示します。モーダルを使う場合は閉じたあとのフォーカスも確認します。",
  },
] as const;

export function findSearchCombination(input: string) {
  const query = normalize(input).slice(0, 160);
  if (readSearchConditions(query).conceal) return undefined;
  return combinations.find(({ cues }) => cues.every((cue) => cue.test(query)));
}
