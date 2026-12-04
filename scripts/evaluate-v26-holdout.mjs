import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { corpus } from "../tests/search/v22-independent.mjs";
import { loadV24Cases } from "../tests/search/v24-assessment.mjs";
import { loadV25Cases } from "../tests/search/v25-assessment.mjs";
import { loadCases } from "../tests/search/v23-final.mjs";
import { natural, typos, suggestions, absent } from "../tests/search/holdout.mjs";
import { freshNatural } from "../tests/search/final-holdout.mjs";
import { v21Natural } from "../tests/search/v21-holdout.mjs";
import { v21Final } from "../tests/search/v21-final.mjs";
import { v21Independent } from "../tests/search/v21-independent.mjs";
import { normalize } from "../data/search-query.ts";

const args = process.argv.slice(2);
const fixtureNames = (args.find((arg) => arg.startsWith("--fixture="))?.slice(10) ?? "v26-holdout.json").split(",");
assert(fixtureNames.every((name) => /^v26-holdout[\w-]*[.]json$/u.test(name)), "Pass a frozen file in tests/search.");
const fixedDigests = {
  "v26-holdout.json": "e56ac830e0f03be6c78eaf60b8c7e853d4c5fbda4fed96219e11262a424bbb5f",
  "v26-holdout2-supplement.json": "92aaf94ce8050bee24acdf49c45af35bd5ce4536a58cddefcd1b10dcd23d4da0",
  "v26-holdout2-natural.json": "909ab77f53e4ffb7b890fd9159ecd5d966103587fc9479d5e187a495c191a78c",
};
const fixtures = fixtureNames.map((name) => {
  const fixture = readFileSync(new URL("../tests/search/" + name, import.meta.url));
  const digest = createHash("sha256").update(fixture).digest("hex");
  assert.equal(digest, fixedDigests[name]);
  return { ...JSON.parse(fixture), name, digest };
});
const authored = fixtures.flatMap(({ cases }) => cases);
const digest = fixtures.length === 1 ? fixtures[0].digest : Object.fromEntries(fixtures.map(({ name, digest }) => [name, digest]));
const method = fixtures[0].method;
const prior = new Set([
  ...corpus.map(({ query }) => query), ...absent,
  ...[...natural, ...typos, ...suggestions, ...freshNatural, ...v21Natural, ...v21Final, ...v21Independent].map(([query]) => query),
  ...[loadCases(), loadCases(true), loadV24Cases(), loadV25Cases(), loadV25Cases("v25-expanded-final.txt")]
    .flatMap(({ cases }) => cases.map(({ query }) => query)),
  ...(fixtureNames.includes("v26-holdout.json") ? [] : JSON.parse(readFileSync(
    new URL("../tests/search/v26-holdout.json", import.meta.url))).cases.map(({ query }) => query)),
].map(normalize));

const roots = args.filter((arg) => !arg.startsWith("--"));
assert.equal(roots.length, 3, "Pass production, V2.5 and candidate checkout roots in order.");
const versions = [];
for (const [index, path] of roots.entries()) {
  const base = pathToFileURL(resolve(path) + "/");
  const [catalog, search, words] = await Promise.all(["catalog", "search", "dictionary"].map((module) =>
    import(new URL("data/" + module + ".ts", base))));
  const dictionary = new Set([
    ...catalog.searchDocuments.flatMap(({ name, nameJa, slug, aliases }) => [name, nameJa, slug, ...aliases]),
    ...catalog.legacySearchIntents.flatMap(({ phrases }) => phrases),
    ...words.preferredSuggestions.map(([phrase]) => phrase),
    ...Object.keys(words.knownTypos), ...Object.values(words.knownTypos),
    ...Object.values(words.intentGroups).flat(),
    ...(search.codeAliases ?? []).map(([phrase]) => phrase),
    ...(search.extraSearchPhrases ?? []), ...(search.editorialSearchPhrases ?? []),
    ...catalog.partCatalog.flatMap(({ description, entry }) =>
      [description, entry?.example, entry?.expected].filter(Boolean).flatMap((text) => [text, text.replace(/。$/u, "")])),
  ].map(normalize));
  const start = performance.now();
  const engine = search.createSearch(catalog.searchDocuments, catalog.legacySearchIntents);
  versions.push({ index, label: ["production-record", "V2.5", "V2.6"][index], catalog, engine, dictionary,
    indexMs: performance.now() - start });
}
const byKind = Object.groupBy(authored, ({ kind }) => kind);
assert.equal(new Set(authored.map(({ id }) => id)).size, authored.length, "Duplicate case ID across fixtures");
const checks = new Set();
const excluded = new Set();
const known = new Set(versions[2].catalog.searchDocuments.map(({ slug }) => slug));
for (const row of authored) {
  const key = normalize(row.query);
  assert(key && !checks.has(key), "Duplicate query in frozen fixture");
  checks.add(key);
  assert(row.expectedSlugs.every((slug) => known.has(slug)), "Unknown expected slug in " + row.id);
  assert((row.roles ?? []).every((role) => role.expectedSlugs.every((slug) => known.has(slug))), "Unknown role slug in " + row.id);
  if (prior.has(key) || versions.some(({ dictionary }) => dictionary.has(key))) excluded.add(row.id);
}
const admitted = authored.filter(({ id }) => !excluded.has(id));

const share = (pass, all) => ({ pass, all, percent: all ? +(100 * pass / all).toFixed(2) : null });
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
const average = (numbers) => numbers.length ? +(sum(numbers) / numbers.length).toFixed(4) : null;
function timing(numbers) {
  const sorted = numbers.toSorted((a, b) => a - b);
  const at = (p) => sorted.length ? +sorted[Math.ceil(sorted.length * p) - 1].toFixed(3) : null;
  return { p50: at(.5), p95: at(.95), max: at(1) };
}
const common = new Set(versions[0].catalog.searchDocuments.map(({ slug }) => slug));
function metrics(rows) {
  const correct = (k) => share(rows.filter(({ rank }) => rank > 0 && rank <= k).length, rows.length);
  return {
    top1: correct(1), top3: correct(3), top5: correct(5),
    mrr: average(rows.map(({ rank }) => rank ? 1 / rank : 0)),
    nDcgAt5: average(rows.map(({ top, expected }) => {
      const dcg = (gains) => sum(gains.map((gain, index) => gain / Math.log2(index + 2)));
      return dcg(top.map((slug) => Number(expected.includes(slug)))) / dcg(expected.slice(0, 5).map(() => 1));
    })),
    rankAdmission: share(rows.filter(({ scored }) => scored).length, rows.length),
    candidateRecall: share(rows.filter(({ retrieved }) => retrieved).length, rows.length),
    zeroResults: share(rows.filter(({ rank, total }) => !rank && !total).length, rows.length),
  };
}
function traceSearch(engine, row, scope, expected, tracing) {
  const watch = new Set(expected);
  const stages = new Set();
  let scored = false;
  const results = engine.search(row.query, scope, expected.length ? undefined : 5, tracing ? { watch, record: (stage, payload) => {
    if (stage === "retrieval" || stage === "shortlist") for (const slug of payload.slugs) stages.add(slug);
    if (stage === "ranking") scored = payload.scored.some(({ slug }) => watch.has(slug));
  } } : undefined);
  const ordered = results.map(({ slug }) => slug);
  return { expected, top: ordered.slice(0, 5), rank: ordered.findIndex((slug) => watch.has(slug)) + 1,
    scored: tracing ? scored : null, retrieved: tracing ? scored || expected.some((slug) => stages.has(slug)) : null, total: results.length };
}
const details = [];
const reports = versions.map(({ index, label, catalog, engine, indexMs }) => {
  const rows = admitted.map((row) => {
    const start = performance.now();
    const hits = row.kind === "suggest" ? engine.suggest(row.query, undefined, 7) : engine.search(row.query, undefined, 5);
    const ms = performance.now() - start;
    const top = hits.map(({ slug }) => slug);
    const rank = top.findIndex((slug) => row.expectedSlugs.includes(slug)) + 1;
    const result = { id: row.id, kind: row.kind, category: row.category, group: row.group, top, rank, ms };
    if (row.kind === "natural") {
      Object.assign(result, traceSearch(engine, row, undefined, row.expectedSlugs, index === 2));
      const expected = row.expectedSlugs.filter((slug) => common.has(slug));
      if (expected.length) result.common = traceSearch(engine, row, common, expected, index === 2);
    }
    if (row.kind === "composite") {
      const supplied = new Set(top);
      if (index === 2) {
        engine.search(row.query, undefined, 5, { record: (stage, payload) => {
          if (stage === "intent" && payload.combination) {
            payload.combination.steps.forEach(([slug]) => supplied.add(slug));
          }
        } });
      }
      result.roles = row.roles.map(({ name, expectedSlugs }) => ({
        name, met: Boolean(rank) || expectedSlugs.some((slug) => supplied.has(slug)),
      }));
      result.allRoles = result.roles.every(({ met }) => met);
      result.completeAtOne = rank === 1;
    }
    if (row.kind === "suggest") result.useful = top.filter((slug) => row.expectedSlugs.includes(slug)).length;
    return result;
  });
  const summary = { natural: [], typo: [], absent: [], composite: [], suggest: [], ...Object.groupBy(rows, ({ kind }) => kind) };
  const named = new Map();
  for (const article of catalog.searchDocuments) {
    for (const label of [article.name, article.nameJa, article.slug]) {
      const key = normalize(label);
      const entry = named.get(key) ?? { label, slugs: new Set() };
      entry.slugs.add(article.slug);
      named.set(key, entry);
    }
  }
  const formal = share([...named.values()].filter(({ label, slugs }) => slugs.has(engine.search(label, undefined, 1)[0]?.slug)).length, named.size);
  const report = {
    label, articles: catalog.searchDocuments.length, indexMs: +indexMs.toFixed(1), formal,
    natural: metrics(summary.natural),
    common294: metrics(summary.natural.flatMap(({ common }) => common ? [common] : [])),
    categories: Object.fromEntries(Object.entries(Object.groupBy(summary.natural, ({ category }) => category))
      .map(([category, rows]) => [category, metrics(rows)])),
    typoTop5: share(summary.typo.filter(({ rank }) => rank > 0).length, summary.typo.length),
    falseResultsForAbsent: share(summary.absent.filter(({ top }) => top.length).length, summary.absent.length),
    compositesAllRoles: share(summary.composite.filter(({ allRoles }) => allRoles).length, summary.composite.length),
    compositesCompleteAtOne: share(summary.composite.filter(({ completeAtOne }) => completeAtOne).length,
      admitted.filter(({ kind, expectedSlugs }) => kind === "composite" && expectedSlugs.length).length),
    suggestionUseful: share(sum(summary.suggest.map(({ useful }) => useful)), sum(summary.suggest.map(({ top }) => top.length))),
    suggestionInputSuccess: share(summary.suggest.filter(({ useful }) => useful > 0).length, summary.suggest.length),
    searchTiming: timing(rows.filter(({ kind }) => kind !== "suggest").map(({ ms }) => ms)),
    suggestionTiming: timing(summary.suggest.map(({ ms }) => ms)),
  };
  if (index < 2) {
    for (const item of [report.natural, report.common294, ...Object.values(report.categories)]) {
      item.rankAdmission = item.candidateRecall = null;
    }
  }
  details.push({ version: label, rows });
  return report;
});
const last = reports.at(-1);
const production = reports[0];
const gates = {
  independentNaturalTop3: last.natural.top3.percent >= 85,
  independentNaturalTop5: last.natural.top5.percent >= 95,
  formalTop1: last.formal.percent >= 98,
  suggestionUseful: last.suggestionUseful.percent >= 90,
  suggestionInputSuccess: last.suggestionInputSuccess.percent >= 90,
  typoTop5: last.typoTop5.all ? last.typoTop5.percent >= 85 : null,
  searchP95: last.searchTiming.p95 <= 100,
  improvedNaturalTop3: last.natural.top3.percent > production.natural.top3.percent,
  improvedCommon294Top5: last.common294.top5.percent > production.common294.top5.percent,
};
const report = { method, digest, authored: Object.fromEntries(Object.entries(byKind).map(([kind, entries]) => [kind, entries.length])),
  excluded: [...excluded], commonCatalog: common.size, reports, gates };
const destination = process.argv.find((arg) => arg.startsWith("--details="))?.slice(10);
if (destination) writeFileSync(destination, JSON.stringify({ ...report, details }) + "\n");
console.log(JSON.stringify(report, null, 2));
if (args.includes("--gate") && Object.values(gates).some((pass) => pass !== true)) process.exitCode = 1;
