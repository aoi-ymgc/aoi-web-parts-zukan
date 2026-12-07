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
  "v26-holdout3-supplement.json": "a98a16bfe0e05da3af7ed6cb1f19adfb12b8bb13d5d73dc63f4e082b88927609",
  "v26-holdout3-natural.json": "fca128931734bb71d4dba68def236c3a5c2ea13669e55b0d7cde7d5b411ea60f",
  "v26-holdout3-typo.json": "4e4a2511ccd4f33e958e14c44e518a28634531a633c477aecea0b248e0b1abc9",
  "v26-holdout4-natural.json": "a78ce405550c0c7890316eeb6053a6b49057c40b7cc61ec50fc5309645a6be9b",
  "v26-holdout4-supplement.json": "15e45c2bf801d5ed8d5dccbac6801bfb7bcbd347ed4044f8b0e533e2563711c6",
  "v26-holdout4-typo.json": "57e5c82f7a2a3d0eb9c6a75a3305b5bd67bec7ac039b18042affd588bac1c1b0",
  "v26-holdout5-natural.json": "76929987b7ea50c79cd26c1e6a5a55bb6211f1d02cf52fe8b18cede354c3b8b6",
  "v26-holdout5-supplement.json": "d1eacacad35606772d9c43339c90af09ce5653866fa7354cdcf14a386548a0d1",
  "v26-holdout5-typo.json": "7c503c2f9c07919bd81f7f7fbb79e29316a0e579446878623e86b3376525b09e",
  "v26-holdout6-natural.json": "e126a8497811019f6c2465ade744ce027bb3b5c343a8a2f477be4745d2cf8d99",
  "v26-holdout6-supplement.json": "acdc8f3ab8142a43d1185c1df3ddb1ac361fa18c857014943bb1f45ecd41542c",
  "v26-holdout6-typo.json": "decbfe53bcbd61aab3226d9a10095aa62925af6e091798fa446f8b3b1ddb5eed",
  "v26-holdout7-natural.json": "7b6ecfe96c9872c7482ca3f1388a4b324b78be84c21ec3bca7559cf0ff3046a7",
  "v26-holdout7-supplement.json": "4badc1545efa9a962af66d1c923e1b5580290eabe804e17d63b4551e67f2a4af",
  "v26-holdout7-typo.json": "90873c8ff9ae1e043771b5de71017f067aa22560430f5a736d2d4ecfb76684af",
  "v26-holdout8-natural.json": "dd7cc2d67f64b96822f97c229fdfc52d01f2b5606745c42e381e20f87b593dff",
  "v26-holdout8-supplement.json": "dc66e2982d54fc0b49feddb0be1b8f756561726d873095d14f8f27639948648a",
  "v26-holdout8-typo.json": "cd9706b509a2e2f3ef4fa39cebc2c776e1337d86de0aa5d2150e876df9733bf9",
  "v26-holdout9-natural.json": "4f236b20474d794ba9900c8fa25f546e272f5cee6fd82c24c8bd24eb68e0e98e",
  "v26-holdout9-supplement.json": "9d97018fbf754833cd5fee910b4bcfdf211f1882ea5c21da1e7d39cb3884799e",
  "v26-holdout9-typo.json": "97591dbb7f8b03768284d678cdf2953510176e704b1f9f382348f087e578f77c",
  "v26-holdout10-natural.json": "9f9ea3bb3bc672e4f89829af30e9ba43955a51ee67da61cca5c904b32df22822",
  "v26-holdout10-supplement.json": "256c8330e9a403702063c4937b47b79c2dc00d92ef26a3a41ff17a8fdf34b2c9",
  "v26-holdout10-typo.json": "56c38f2a39227b5c02ea029597e905ac23c666645d863320a01a9ef3ca0e6208",
  "v26-holdout11-natural.json": "fa08c0aa2bdebb26c7835da1f4e866f5f38d4c60e0ba808136329297a6a70abc",
  "v26-holdout11-supplement.json": "e1d49320019cb964aa71e02cf93c37497d98a937129fe88e35561f5b4a81eb99",
  "v26-holdout11-typo.json": "22b79baacb43f4e641ee8bf2aaaa8d523ee4b7996fb329112113d3d38497007c",
  "v26-holdout12-natural.json": "2462b3d0c9479b11e10dd03abd2b15848f91794795436c48c6e214263670ee56",
  "v26-holdout12-supplement.json": "bc045554936a9cfdab6720ab7146f2f16cb4ef5ff792e5a2f5ab6c8ac31d4ed9",
  "v26-holdout12-typo.json": "b6e29ca7b8aaba5249944de3941ef2caa77d52c5d211a5e5cdc3bf35d7360cd5",
  "v26-holdout13-natural.json": "58347aaf9cabbaa93737602388fe3aae3d4a51b2ecda32749e2e92182d544302",
  "v26-holdout13-supplement.json": "665feeff41ae9d65ab539967e5d42ea03e28814ca6002cbbc05f38955494527f",
  "v26-holdout13-typo.json": "465ae2e86bef9703c7612eafa27bea0444abb264c7f6bb843acf672ded27e4b1",
};
const fixtures = fixtureNames.map((name) => {
  const fixture = readFileSync(new URL("../tests/search/" + name, import.meta.url));
  const digest = createHash("sha256").update(fixture).digest("hex");
  assert.equal(digest, fixedDigests[name]);
  return { ...JSON.parse(fixture), name, digest };
});
const authored = fixtures.flatMap(({ cases }) => cases);
const digest = fixtures.length === 1 ? fixtures[0].digest : Object.fromEntries(fixtures.map(({ name, digest }) => [name, digest]));
const method = fixtures.length === 1 ? fixtures[0].method : Object.fromEntries(fixtures.map(({ name, method }) => [name, method]));
const priorFiles = Object.keys(fixedDigests);
const prior = new Set([
  ...corpus.map(({ query }) => query), ...absent,
  ...[...natural, ...typos, ...suggestions, ...freshNatural, ...v21Natural, ...v21Final, ...v21Independent].map(([query]) => query),
  ...[loadCases(), loadCases(true), loadV24Cases(), loadV25Cases(), loadV25Cases("v25-expanded-final.txt")]
    .flatMap(({ cases }) => cases.map(({ query }) => query)),
  ...priorFiles.filter((name) => !fixtureNames.includes(name)).flatMap((name) => JSON.parse(readFileSync(
    new URL("../tests/search/" + name, import.meta.url))).cases.map(({ query }) => query)),
].map(normalize));

const roots = args.filter((arg) => !arg.startsWith("--"));
assert([3, 4].includes(roots.length), "Pass production, baseline, optional comparison and candidate checkout roots in order.");
const baselineLabel = args.find((arg) => arg.startsWith("--baseline-label="))?.slice(17) ?? "V2.5";
const comparisonLabel = args.find((arg) => arg.startsWith("--comparison-label="))?.slice(19) ?? "comparison";
const labels = ["production-record", baselineLabel, ...(roots.length === 4 ? [comparisonLabel] : []), "V2.6"];
const candidateIndex = roots.length - 1;
const requireRecipeCoverage = fixtureNames.some((name) => /^v26-holdout(?:[3-9]|1[0-3])-/u.test(name));
const regression = args.includes("--regression");
assert(!(regression && args.includes("--gate")), "Only independent evaluation can determine release eligibility");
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
  const legacyCombination = engine.combination ? undefined : await import(new URL("data/search-combinations.ts", base))
    .then(({ findSearchCombination }) => findSearchCombination)
    .catch((error) => { if (error.code !== "ERR_MODULE_NOT_FOUND") throw error; });
  versions.push({ index, label: labels[index], catalog, engine, dictionary, legacyCombination,
    indexMs: performance.now() - start });
}
const byKind = Object.groupBy(authored, ({ kind }) => kind);
assert.equal(new Set(authored.map(({ id }) => id)).size, authored.length, "Duplicate case ID across fixtures");
const checks = new Set();
const excluded = new Set();
const known = new Set(versions[candidateIndex].catalog.searchDocuments.map(({ slug }) => slug));
for (const row of authored) {
  const key = normalize(row.query);
  assert(key && !checks.has(key), "Duplicate query in frozen fixture");
  checks.add(key);
  assert(row.expectedSlugs.every((slug) => known.has(slug)), "Unknown expected slug in " + row.id);
  assert((row.roles ?? []).every((role) => role.expectedSlugs.every((slug) => known.has(slug))), "Unknown role slug in " + row.id);
  if (!regression && (prior.has(key) || versions.some(({ dictionary }) => dictionary.has(key)))) excluded.add(row.id);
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
const baselineCommon = new Set(versions[1].catalog.searchDocuments.map(({ slug }) => slug).filter((slug) => known.has(slug)));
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
const reports = versions.map(({ index, label, catalog, engine, legacyCombination, indexMs }) => {
  const rows = admitted.map((row) => {
    const start = performance.now();
    const hits = row.kind === "suggest" ? engine.suggest(row.query, undefined, 7) : engine.search(row.query, undefined, 5);
    const ms = performance.now() - start;
    const top = hits.map(({ slug }) => slug);
    const rank = top.findIndex((slug) => row.expectedSlugs.includes(slug)) + 1;
    const result = { id: row.id, kind: row.kind, category: row.category, group: row.group, top, rank, ms };
    if (row.kind === "natural") {
      Object.assign(result, traceSearch(engine, row, undefined, row.expectedSlugs, index === candidateIndex));
      const expected = row.expectedSlugs.filter((slug) => common.has(slug));
      if (expected.length) result.common = traceSearch(engine, row, common, expected, index === candidateIndex);
      if (requireRecipeCoverage) {
        const baselineExpected = row.expectedSlugs.filter((slug) => baselineCommon.has(slug));
        if (baselineExpected.length) result.baselineCommon = traceSearch(engine, row, baselineCommon, baselineExpected, index === candidateIndex);
      }
    }
    if (row.kind === "composite") {
      const supplied = new Set(top);
      let completeRecipe = false;
      if (engine.combination || legacyCombination) {
        const combination = (engine.combination ?? legacyCombination)(row.query);
        completeRecipe = Boolean(combination?.recipe && !combination.partial && row.expectedSlugs.includes(combination.recipe));
        for (const [slug] of combination?.steps ?? []) {
          if (catalog.catalogBySlug.has(slug)) supplied.add(slug);
        }
      } else if (index === candidateIndex) {
        engine.search(row.query, undefined, 5, { record: (stage, payload) => {
          if (stage === "intent" && payload.combination) {
            payload.combination.steps.forEach(([slug]) => supplied.add(slug));
          }
        } });
      }
      result.roles = row.roles.map(({ name, expectedSlugs }) => ({
        name, met: (requireRecipeCoverage ? completeRecipe && Boolean(rank) : Boolean(rank)) || expectedSlugs.some((slug) => supplied.has(slug)),
      }));
      result.allRoles = result.roles.every(({ met }) => met);
      result.completeAtOne = rank === 1 && (!requireRecipeCoverage || completeRecipe);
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
    ...(requireRecipeCoverage && { commonBaseline: metrics(summary.natural.flatMap(({ baselineCommon }) => baselineCommon ? [baselineCommon] : [])) }),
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
  if (index !== candidateIndex) {
    for (const item of [report.natural, report.common294, ...Object.values(report.categories), ...(report.commonBaseline ? [report.commonBaseline] : [])]) {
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
const report = { method, protocol: regression ? "regression" : "independent", digest, authored: Object.fromEntries(Object.entries(byKind).map(([kind, entries]) => [kind, entries.length])),
  excluded: [...excluded], commonCatalog: common.size, reports, gates };
const destination = process.argv.find((arg) => arg.startsWith("--details="))?.slice(10);
if (destination) writeFileSync(destination, JSON.stringify({ ...report, details }) + "\n");
console.log(JSON.stringify(report, null, 2));
if (args.includes("--gate") && Object.values(gates).some((pass) => pass !== true)) process.exitCode = 1;
