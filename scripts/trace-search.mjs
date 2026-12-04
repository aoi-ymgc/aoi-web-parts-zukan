import { searchDocuments, legacySearchIntents } from "../data/catalog.ts";
import { createSearch } from "../data/search.ts";

const [input, ...slugs] = process.argv.slice(2);
if (!input?.trim()) throw new Error("Pass a synthetic search phrase and optionally the article slugs to trace.");
const indexStarted = performance.now();
const engine = createSearch(searchDocuments, legacySearchIntents);
const indexMs = performance.now() - indexStarted;
const events = [];
const started = performance.now();
const hits = engine.search(input, undefined, 12, {
  watch: slugs.length ? new Set(slugs) : undefined,
  record: (stage, evidence) => { events.push({ stage, elapsedMs: +(performance.now() - started).toFixed(3), evidence }); },
});
const suggestionStarted = performance.now();
const suggestions = engine.suggest(input);
const suggestionMs = performance.now() - suggestionStarted;
console.log(JSON.stringify({ indexMs, suggestionMs, events, hits, suggestions }, null, 2));
