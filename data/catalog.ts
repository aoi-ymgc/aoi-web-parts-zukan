import { categoryOf, legacyCatalog, legacyCategories, legacyIntents } from "./legacy.ts";
import { htmlEntries } from "./html.ts";
import { cssEntries } from "./css.ts";
import { jsEntries } from "./js.ts";
import { extraEntries } from "./extra.ts";
import { practiceHtml } from "./practice-html.ts";
import { practiceCss } from "./practice-css.ts";
import { practiceJs } from "./practice-js.ts";
import { practiceRecipes } from "./practice-recipes.ts";
import { topics, type Entry, type Topic } from "./schema.ts";

export type CatalogPart = {
  slug: string;
  name: string;
  nameJa: string;
  category: string;
  topics: Topic[];
  description: string;
  aliases: string[];
  level: string;
  javascriptRequired: boolean;
  reason: string;
  icon: string;
  accessibility: string[];
  keyboard: { key: string; action: string }[];
  related: string[];
  entry?: Entry;
};

const recipeSlugs = new Set(["accordion", "tabs", "modal", "sticky-cta-bar", "responsive-table", "validation", "carousel", "hamburger", "footer"]);
const animationSlugs = new Set(["carousel", "slider", "skeleton", "progress", "loading", "spinner", "image-comparison"]);
const responsiveSlugs = new Set(["responsive-table", "hamburger", "drawer", "mobile-menu", "sticky-cta-bar", "bottom-sheet"]);

export const newEntries = [...htmlEntries, ...cssEntries, ...jsEntries, ...extraEntries, ...practiceHtml, ...practiceCss, ...practiceJs, ...practiceRecipes];
export const partCatalog: CatalogPart[] = [
  ...legacyCatalog.map((part): CatalogPart => {
    const category = categoryOf(part);
    const partTopics: Topic[] = ["UI・Webパーツ", "HTML", "CSS"];
    if (part.javascriptRequired) partTopics.push("JavaScript");
    if (category === "フォーム・入力") partTopics.push("フォーム");
    if (animationSlugs.has(part.slug)) partTopics.push("アニメーション");
    if (responsiveSlugs.has(part.slug)) partTopics.push("レスポンシブ");
    if (recipeSlugs.has(part.slug)) partTopics.push("実務向けレシピ");
    return { ...part, category, topics: partTopics };
  }),
  ...newEntries.map((entry): CatalogPart => ({
    ...entry, category: entry.topics[0], related: entry.related ?? [], icon: "⌘",
    javascriptRequired: entry.kind === "sample" ? Boolean(entry.code.javascript) : entry.topics.includes("JavaScript"),
    reason: entry.caution, accessibility: [], keyboard: [], entry,
  })),
];

export const catalogBySlug = new Map(partCatalog.map((part) => [part.slug, part]));
export const categoryList = ["すべて", ...topics];
export const additionalCategories = legacyCategories.filter((category) => !categoryList.includes(category));

export function inCategory(part: CatalogPart, category: string) {
  return category === "すべて" || part.category === category || part.topics.some((topic) => topic === category);
}

export const searchDocuments = partCatalog.map(({ slug, name, nameJa, description, topics, aliases }) => ({
  slug, name, nameJa, description, topics, aliases,
}));
export const categoryCounts = Object.fromEntries(categoryList.map((category) => [
  category, partCatalog.filter((part) => inCategory(part, category)).length,
]));
export const legacySearchIntents = legacyIntents;
