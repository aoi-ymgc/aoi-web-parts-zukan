import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { partCatalog, searchDocuments, legacySearchIntents } from "../data/catalog.ts";
import { createSearch, normalize, codeAliases, extraSearchPhrases } from "../data/search.ts";
import { preferredSuggestions } from "../data/dictionary.ts";
import { beginnerPhrases } from "../data/search-phrases.ts";
import { practiceSearchPhrases } from "../data/search-practice-phrases.ts";
import { additionalSuggestionGroups } from "../data/search-suggestions-v25.ts";
import { practicalSuggestionFamilies } from "../data/search-suggestion-intents.ts";
import evidence from "../data/search-evidence.generated.json" with { type: "json" };

const catalogIds = new Set(partCatalog.map(({ slug }) => slug));
assert.equal(Object.keys(evidence).length, catalogIds.size);
const phrases = new Map();
const beginner = new Map(beginnerPhrases);
const practice = new Map(practiceSearchPhrases);
const suggestionGroups = [...additionalSuggestionGroups, ...practicalSuggestionFamilies];
for (const group of suggestionGroups) {
  for (const [label, slug] of group.options) assert(catalogIds.has(slug), label + ": " + slug);
}
for (const part of partCatalog) {
  const { slug, aliases } = part;
  const metadata = evidence[slug];
  assert(metadata && metadata.kind, slug);
  assert(metadata.kind !== "troubleshooting" || metadata.symptom, slug + ": missing symptom");
  assert((metadata.related ?? []).every((id) => catalogIds.has(id) && id !== slug), slug + ": invalid relation");
  const fields = [...new Set([...aliases, ...(beginner.get(slug) ?? []), ...(practice.get(slug) ?? []),
    ...(metadata.phrases ?? [])].map(normalize))];
  for (const field of fields) {
    assert(field, slug + ": empty phrase");
    const slugs = phrases.get(field) ?? [];
    slugs.push(slug);
    phrases.set(field, slugs);
  }
}

const dictionary = new Set([
  ...phrases.keys(), ...legacySearchIntents.flatMap(({ phrases }) => phrases), ...extraSearchPhrases,
  ...preferredSuggestions.map(([label]) => label), ...codeAliases.map(([label]) => label),
  ...suggestionGroups.flatMap(({ options }) => options.map(([label]) => label)),
].map(normalize));
const inventoryPath = process.argv[2];
assert(inventoryPath, "Provide the generated inventory path.");
const inventory = JSON.parse(readFileSync(inventoryPath, "utf8"));
assert.deepEqual(inventory.coverage.map(({ slug }) => slug), [...catalogIds],
  "Regenerate the catalog inventory before auditing it.");
const semanticFields = ["context", "result", "limitations", "related", "interaction", "operation", "symptom", "facets", "contrasts"];
const semanticByKind = new Map();
const coverage = inventory.coverage.map((article) => {
  const row = evidence[article.slug];
  assert(row?.kind === article.kind, article.slug + ": stale article inventory");
  const fields = semanticFields.filter((field) => Object.hasOwn(row, field));
  const kind = semanticByKind.get(row.kind) ?? {
    articles: 0,
    fields: Object.fromEntries(semanticFields.map((field) => [field, 0])),
  };
  kind.articles++;
  for (const field of fields) kind.fields[field]++;
  semanticByKind.set(row.kind, kind);
  return { ...article, semanticFields: fields, facetRoles: Object.keys(row.facets ?? {}) };
});
const engine = createSearch(searchDocuments, legacySearchIntents);
const batchSize = 50;
const batches = [];
const failures = [];
for (let start = 0; start < partCatalog.length; start += batchSize) {
  const parts = partCatalog.slice(start, start + batchSize);
  let tests = 0;
  let top1 = 0;
  let top5 = 0;
  let contextTests = 0;
  let contextTop5 = 0;
  let existingTests = 0;
  let existingTop5 = 0;
  for (const { slug, aliases } of parts) {
    const current = evidence[slug];
    const previous = new Set([...aliases, ...(beginner.get(slug) ?? []), ...(practice.get(slug) ?? [])].map(normalize));
    for (const phrase of previous) {
      existingTests++;
      if (engine.search(phrase, undefined, 5).some((hit) => hit.slug === slug)) existingTop5++;
    }
    for (const phrase of current.context ?? []) {
      contextTests++;
      if (engine.search(phrase, undefined, 5).some((hit) => hit.slug === slug)) contextTop5++;
    }
    for (const phrase of current.phrases ?? []) {
      const results = engine.search(phrase, undefined, 5);
      tests++;
      if (results[0]?.slug === slug) top1++;
      if (results.some((hit) => hit.slug === slug)) top5++;
      else failures.push({ slug, phrase, results });
    }
  }
  batches.push({ from: start + 1, to: start + parts.length, startId: parts[0].slug, endId: parts.at(-1).slug,
    scanned: parts.length, manuallyEdited: parts.filter(({ slug }) => (evidence[slug].phrases ?? []).length).length,
    priorPhraseChecks: { tests: existingTests, top5: existingTop5 },
    authoredPhraseChecks: { tests, top1, top5 }, indexedContextChecks: { tests: contextTests, top5: contextTop5 } });
}
const summary = {
  ...inventory,
  coverage,
  semanticByKind: Object.fromEntries(semanticByKind),
  distinctRegistered: dictionary.size,
  withStructuredRecord: Object.keys(evidence).length,
  editorialRemaining: inventory.articles - inventory.editorialArticles,
  intentionalOrPendingCollisions: [...phrases].filter(([, slugs]) => slugs.length > 1).map(([phrase, slugs]) => ({ phrase, slugs })),
  batches, failures,
};
const out = process.argv[3];
if (out) writeFileSync(out, JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify({ ...summary, coverage: undefined, intentionalOrPendingCollisions: summary.intentionalOrPendingCollisions.length }, null, 2));
assert.equal(failures.length, 0, "New article phrases must return their target in the first five.");
