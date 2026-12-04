import { strict as assert } from "node:assert";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { partCatalog, searchDocuments, legacySearchIntents } from "../data/catalog.ts";
import { codeAliases, createSearch, extraSearchPhrases, normalize } from "../data/search.ts";
import { preferredSuggestions } from "../data/dictionary.ts";
import { natural, typos, suggestions, absent } from "../tests/search/holdout.mjs";
import { freshNatural } from "../tests/search/final-holdout.mjs";

import { v21Natural } from "../tests/search/v21-holdout.mjs";

import { v21Final } from "../tests/search/v21-final.mjs";

import { v21Independent } from "../tests/search/v21-independent.mjs";

const engine = createSearch(searchDocuments, legacySearchIntents);
const baselinePath = process.argv.find((arg) => arg.startsWith("--baseline-corpus="))?.slice(18);
const baseline = baselinePath ? pathToFileURL(resolve(baselinePath) + "/") : undefined;
const corpusCatalog = baseline ? await import(new URL("data/catalog.ts", baseline)) : { partCatalog, legacySearchIntents };
const corpusSearch = baseline ? await import(new URL("data/search.ts", baseline)) : { codeAliases, extraSearchPhrases };
const corpusDictionary = baseline ? await import(new URL("data/dictionary.ts", baseline)) : { preferredSuggestions };
const dictionary = new Set([
  ...corpusCatalog.partCatalog.flatMap((item) => item.aliases),
  ...corpusCatalog.legacySearchIntents.flatMap((item) => item.phrases),
  ...corpusDictionary.preferredSuggestions.map(([label]) => label),
  ...corpusSearch.codeAliases.map(([phrase]) => phrase),
  ...corpusSearch.extraSearchPhrases,
].map(normalize));
const official = new Map();
for (const item of corpusCatalog.partCatalog) {
  for (const name of [item.name, item.nameJa, item.slug]) {
    const key = normalize(name);
    official.set(key, { query: name, accepted: [...new Set([...(official.get(key)?.accepted ?? []), item.slug])] });
  }
}
const normalizedHoldout = new Set();
for (const [query] of [...natural, ...freshNatural, ...v21Natural, ...v21Final, ...v21Independent]) {
  assert(!normalizedHoldout.has(normalize(query)), "Duplicate held-out query: " + query);
  normalizedHoldout.add(normalize(query));
}
const trainingRegressions = [...dictionary].filter((query) => !official.has(query));
const tech = [...official.values()].map(({ query, accepted }) => {
  const got = engine.search(query).slice(0, 3).map(({ slug }) => slug);
  return { query, accepted, got, pass: accepted.includes(got[0]) };
});
const evaluateNatural = ([query, accepted]) => {
  const got = engine.search(query).slice(0, 5).map(({ slug }) => slug);
  const rank = got.findIndex((id) => accepted.includes(id)) + 1;
  return { query, accepted, got, inDictionary: dictionary.has(normalize(query)), rank, pass: rank > 0 };
};
const ambiguous = natural.map(evaluateNatural);
const final = freshNatural.map(evaluateNatural);
const v21Development = v21Natural.map(evaluateNatural).filter((test) => !test.inDictionary);
const firstV21Holdout = v21Final.map(evaluateNatural).filter((test) => !test.inDictionary);
const expansionHoldout = v21Independent.map(evaluateNatural).filter((test) => !test.inDictionary);
const misspelled = typos.map(([query, expected]) => {
  const got = engine.search(query).slice(0, 5).map(({ slug }) => slug);
  return { query, expected, got, pass: got.includes(expected) };
});
const suggested = suggestions.map(([query, expected]) => {
  const got = engine.suggest(query, undefined, 5).map(({ slug }) => slug);
  return { query, expected, got, pass: got.some((id) => expected.includes(id)), useful: got.filter((id) => expected.includes(id)).length };
});
const negative = absent.map((query) => ({ query, got: engine.search(query).map(({ slug }) => slug) }));
const recalls = trainingRegressions.map((query) => ({ query, pass: engine.search(query).length > 0 }));
const count = (values, fn = (item) => item.pass) => {
  const pass = values.filter(fn).length;
  return { pass, fail: values.length - pass, percent: +(100 * pass / values.length).toFixed(2) };
};
const tuningSet = ambiguous.filter((test) => !test.inDictionary);
const heldOut = final.filter((test) => !test.inDictionary);
const report = {
  totals: { cases: tech.length + heldOut.length + v21Development.length + firstV21Holdout.length + expansionHoldout.length + tuningSet.length + misspelled.length + suggested.length + negative.length + recalls.length, independentlyWordedNatural: expansionHoldout.length, overlapsExcluded: ambiguous.filter((test) => test.inDictionary).map((test) => test.query) },
  namesTop1: count(tech),
  developmentNaturalTop5: count(tuningSet),
  priorReleaseNaturalTop3: count(heldOut, (item) => item.rank > 0 && item.rank <= 3),
  priorReleaseNaturalTop5: count(heldOut),
  v21DevelopmentTop5: count(v21Development),
  firstV21HoldoutTop5: count(firstV21Holdout),
  expansionNaturalTop3: count(expansionHoldout, (item) => item.rank > 0 && item.rank <= 3),
  expansionNaturalTop5: count(expansionHoldout),
  typosTop5: count(misspelled),
  suggestionHasUsefulTop5: count(suggested),
  individualSuggestionsJudgedUseful: { useful: suggested.reduce((sum, row) => sum + row.useful, 0), all: suggested.reduce((sum, row) => sum + row.got.length, 0) },
  emptyForUnknown: count(negative, (item) => !item.got.length),
  registeredPhraseReachability: count(recalls),
  failures: { names: tech.filter((item) => !item.pass), natural: heldOut.filter((item) => !item.pass), expansionNatural: expansionHoldout.filter((item) => !item.pass), typos: misspelled.filter((item) => !item.pass), suggestions: suggested.filter((item) => !item.pass), unknown: negative.filter((item) => item.got.length), dictionary: recalls.filter((item) => !item.pass) },
};
console.log(JSON.stringify(report, null, 2));
// Keep minimum contractual regressions strict; report aspirational metrics and failures as data.
assert(report.namesTop1.percent >= 98, "Formal-name regression");
assert(report.emptyForUnknown.pass === negative.length, "Unrelated results regression");
assert(report.registeredPhraseReachability.percent >= 98, "Dictionary reachability regression");
