export const topics = [
  "HTML", "CSS", "JavaScript", "UI・Webパーツ", "アニメーション",
  "レスポンシブ", "フォーム", "エラー・トラブル解決", "技術用語",
  "jQuery", "Sass・SCSS", "実務向けレシピ", "JavaScript実務パターン",
] as const;

export type Topic = typeof topics[number];
export type Code = { html: string; css: string; javascript: string };
export type PracticalFeature = {
  name: string;
  target: string;
  trigger: string;
  condition: string;
  action: string;
  api: string;
  handler: string;
  html: string;
  css: string;
  code: string;
  related: string[];
};
type Common = {
  slug: string;
  name: string;
  nameJa: string;
  topics: Topic[];
  level: "初級" | "中級" | "上級";
  description: string;
  aliases: string[];
  example: string;
  change: string;
  caution: string;
  reference: string;
  related?: string[];
  explanation?: { title: string; text: string }[];
  practice?: { flow: string[]; features: PracticalFeature[] };
};
export type Entry = Common & (
  | { kind: "sample"; code: Partial<Code>; expected: string; comparison?: string }
  | { kind: "concept"; snippet: string; expected: string; language: string }
  | { kind: "troubleshooting"; before: string; after: string; diagnosis: string; language: string }
);

export const htmlRef = "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/";
export const cssRef = "https://developer.mozilla.org/en-US/docs/Web/CSS/";
export const jsRef = "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/";
export const apiRef = "https://developer.mozilla.org/en-US/docs/Web/API/";

export const aliases = (value: string) => value.split("|").map((phrase) => phrase.trim());
