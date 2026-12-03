
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const relativeRoot = process.argv[2];
const root = relativeRoot ? pathToFileURL(resolve(relativeRoot) + "/") : new URL("../", import.meta.url);
const { partCatalog, legacySearchIntents } = await import(new URL("data/catalog.ts", root));
const { preferredSuggestions, intentGroups, knownTypos } = await import(new URL("data/dictionary.ts", root));
const { codeAliases = [], extraSearchPhrases = [], normalize } = await import(new URL("data/search.ts", root));
const profiles = await import(new URL("data/search-profiles.ts", root)).catch((error) => {
  if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
  return { searchProfiles: [] };
});
const additions = await import(new URL("data/search-practice-phrases.ts", root)).catch((error) => {
  if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
  return { practiceSearchPhrases: [] };
});
const priorAdditions = await import(new URL("data/search-phrases.ts", root)).catch((error) => {
  if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
  return { beginnerPhrases: [] };
});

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
const priorBySlug = new Map(priorAdditions.beginnerPhrases);
const additionsBySlug = new Map(additions.practiceSearchPhrases);
const profiled = new Set(profiles.searchProfiles.map(({ slug }) => slug));
const coverage = partCatalog.map((part) => {
  const { slug, category, aliases } = part;
  const registered = [...aliases, ...(priorBySlug.get(slug) ?? []), ...(additionsBySlug.get(slug) ?? [])];
  return { slug, category, priority: priorityOf(part), explicitAliases: new Set(registered.map(normalize)).size,
    meaningProfile: profiled.has(slug) };
}).sort((a, b) => a.explicitAliases - b.explicitAliases);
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
  coverage: {
    withProfile: profiled.size,
    withNewAliases: additionsBySlug.size,
    underFiveAliases: coverage.filter(({ explicitAliases }) => explicitAliases < 5).length,
    underTwentyAliases: coverage.filter(({ explicitAliases }) => explicitAliases < 20).length,
    ...(process.env.ZUKAN_AUDIT_ALL === "1" && { articles: coverage }),
  },
}, null, 2));
