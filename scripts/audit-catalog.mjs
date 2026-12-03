
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const relativeRoot = process.argv[2];
const root = relativeRoot ? pathToFileURL(resolve(relativeRoot) + "/") : new URL("../", import.meta.url);
const { partCatalog, legacySearchIntents } = await import(new URL("data/catalog.ts", root));
const { preferredSuggestions, intentGroups, knownTypos } = await import(new URL("data/dictionary.ts", root));
const { codeAliases = [], extraSearchPhrases = [], normalize } = await import(new URL("data/search.ts", root));

const coreTopics = new Set(["フォーム", "エラー・トラブル解決", "レスポンシブ", "実務向けレシピ"]);
const coreParts = new Set(["header", "footer", "navigation", "button", "accordion", "tabs", "modal", "table", "search", "hamburger", "html-img", "html-anchor-link", "html-heading-elements", "js-query-selector", "js-event-listener", "css-flex-row", "css-grid-columns", "css-object-fit"]);
const priorityOf = (part) => part.topics.some((topic) => coreTopics.has(topic)) || coreParts.has(part.slug)
  ? "先に整備"
  : part.level === "上級" ? "案件に応じて参照" : "通常";

const categories = {};
const official = new Map();
for (const part of partCatalog) {
  const category = categories[part.category] ??= { count: 0, levels: {}, priorities: {}, types: {} };
  category.count++;
  category.levels[part.level] = (category.levels[part.level] ?? 0) + 1;
  const priority = priorityOf(part);
  category.priorities[priority] = (category.priorities[priority] ?? 0) + 1;
  const kind = part.entry?.kind ?? "legacy";
  category.types[kind] = (category.types[kind] ?? 0) + 1;

  const name = normalize(part.name);
  const slugs = official.get(name) ?? [];
  slugs.push(part.slug);
  official.set(name, slugs);
}

const entries = partCatalog.flatMap((part) => part.aliases);
const phrases = [
  ...entries,
  ...legacySearchIntents.flatMap((rule) => rule.phrases),
  ...preferredSuggestions.map(([phrase]) => phrase),
  ...codeAliases.map(([phrase]) => phrase),
  ...extraSearchPhrases,
];
console.log(JSON.stringify({
  count: partCatalog.length,
  categories,
  classification: "掲載時の主カテゴリ。重要度はフォーム・レスポンシブ・障害解決・レシピと主要部品を先に整備する編集上の目安。",
  phraseRegistrations: phrases.length,
  uniquePhrases: new Set(phrases.map(normalize)).size,
  perEntryAliasCount: { min: Math.min(...partCatalog.map((part) => part.aliases.length)), avg: entries.length / partCatalog.length },
  sharedSignals: new Set(Object.values(intentGroups).flat().map(normalize)).size,
  sharedTypoMappings: Object.keys(knownTypos).length,
  sharedNameCollisions: [...official].filter(([, slugs]) => slugs.length > 1),
}, null, 2));
