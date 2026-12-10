import { categoryOf, legacyCatalog, legacyCategories, legacyIntents } from "./legacy.ts";
import { htmlEntries } from "./html.ts";
import { cssEntries } from "./css.ts";
import { jsEntries } from "./js.ts";
import { extraEntries } from "./extra.ts";
import { practiceHtml } from "./practice-html.ts";
import { practiceCss } from "./practice-css.ts";
import { practiceJs } from "./practice-js.ts";
import { practiceRecipes } from "./practice-recipes.ts";
import { v22CssValues } from "./v22-css-values.ts";
import { v22HtmlDetails } from "./v22-html-details.ts";
import { v22Maintenance } from "./v22-maintenance.ts";
import { v22Platform } from "./v22-platform.ts";
import { v22Guides } from "./v22-guides.ts";
import { v22Fixes } from "./v22-fixes.ts";
import { v22Comparisons } from "./v22-comparisons.ts";
import { v22Css } from "./v22-css.ts";
import { v22Html } from "./v22-html.ts";
import { v22Js } from "./v22-js.ts";
import { v22LandingPage } from "./v22-lp.ts";
import { debugGuides } from "./debug-guides.ts";
import { beginnerRecipes } from "./beginner-recipes.ts";
import { practiceEvents } from "./v26-events.ts";
import { practiceDiagnosticsV26, practiceGuidesV26, practiceRecipesV26 } from "./v26-practice.ts";
import { v22Recipes } from "./v22-recipes.ts";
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

export const newEntries = [...htmlEntries, ...cssEntries, ...jsEntries, ...extraEntries, ...practiceHtml, ...practiceCss, ...practiceJs, ...practiceRecipes, ...v22Recipes, ...v22LandingPage, ...v22Comparisons, ...v22Fixes, ...v22Guides, ...v22Platform, ...v22CssValues, ...v22HtmlDetails, ...v22Maintenance, ...v22Html, ...v22Css, ...v22Js, ...practiceEvents, ...practiceGuidesV26, ...practiceRecipesV26, ...practiceDiagnosticsV26, ...debugGuides, ...beginnerRecipes];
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

const recipesUsing = new Map<string, CatalogPart[]>();
for (const recipe of partCatalog.filter((part) => part.topics.includes("実務向けレシピ") && part.entry?.kind === "sample")) {
  for (const slug of recipe.related) {
    const known = recipesUsing.get(slug) ?? [];
    known.push(recipe);
    recipesUsing.set(slug, known);
  }
}

export const recipesFor = (slug: string) => recipesUsing.get(slug) ?? [];
export const categoryList = ["すべて", ...topics];
export const additionalCategories = legacyCategories.filter((category) => !categoryList.includes(category));

export function inCategory(part: CatalogPart, category: string) {
  return category === "すべて" || part.category === category || part.topics.some((topic) => topic === category);
}

export const searchDocuments = partCatalog.map(({ slug, name, nameJa, description, topics, aliases, javascriptRequired }) => ({
  slug, name, nameJa, description, topics, aliases, javascriptRequired,
}));
export const categoryCounts = Object.fromEntries(categoryList.map((category) => [
  category, partCatalog.filter((part) => inCategory(part, category)).length,
]));
export const legacySearchIntents = legacyIntents;
