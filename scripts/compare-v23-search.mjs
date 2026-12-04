import { strict as assert } from "node:assert";
import { registerHooks } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { corpus, sha256 } from "../tests/search/v22-independent.mjs";
import { compoundMatch, loadV24Cases } from "../tests/search/v24-assessment.mjs";

const args = process.argv.slice(2);
const option = (key) => args.find((arg) => arg.startsWith(key + "="))?.slice(key.length + 1);
const roots = args.filter((arg) => !arg.startsWith("--"));
assert(roots.length, "Pass checkout directories in version order.");
const v25Regression = args.includes("--v25-regression");
const expandedFinal = args.includes("--v25-expanded-final");
const v25 = args.includes("--v25-final") || expandedFinal || v25Regression;
assert(!(v25Regression && args.includes("--gate")), "A regression corpus cannot determine release eligibility");
const v24 = args.includes("--v24-final");
const final = args.includes("--final") || v24 || v25;
const audit = args.includes("--audit-admission");
const firstRound = args.includes("--first-round");
const ranking = option("--ranking");
const candidateLimit = option("--candidate-limit");
const candidateMode = option("--candidate-mode") ?? "rerank";
assert(!candidateLimit || /^[1-9]\d{0,2}$/u.test(candidateLimit), "Invalid candidate limit");
assert(["terms", "rerank"].includes(candidateMode), "Unknown candidate mode");
assert(!ranking || ["corrected", "lexical", "hybrid", "expanded", "profile", "combined", "dictionary", "contextual", "fielded", "intent", "fusion", "semantic"].includes(ranking), "Unknown ranking experiment");
const current = final || firstRound ? await import("../tests/search/v23-final.mjs") : undefined;
const v25Rules = v25 ? await import("../tests/search/v25-assessment.mjs") : undefined;
const { cases: sourceCases, digest } = v25Rules ? v25Rules.loadV25Cases(expandedFinal ? "v25-expanded-final.txt" : undefined) : v24 ? loadV24Cases() : current
  ? current.loadCases(firstRound)
  : { cases: corpus, digest: sha256 };

const traces = new Map();
// Trace the original ranking on historical checkouts without changing their source.
let activeTrace;
const traceKey = Symbol.for("zukan.search.audit");
globalThis[traceKey] = (read) => { if (activeTrace) read(activeTrace); };
const hook = registerHooks({
  load(url, context, next) {
    if (!traces.has(url)) return next(url, context);
    const marker = 'globalThis[Symbol.for("zukan.search.audit")]';
    const source = readFileSync(new URL(url), "utf8");
    const retrieve = "for (const [id, count] of candidates) {";
    const rank = "const highest = ordered[0]?.score ?? 0;";
    assert(source.includes(retrieve) && source.includes(rank), "Unknown search implementation: " + url);
    const baseline = audit && source.includes("const literal = hit.wordMatches");
    const diagnose = (statement) => baseline ? statement : "";
    return {
      shortCircuit: true,
      format: "module-typescript",
      source: source
      .replace("const partialIndex = row.normalizedFields.findIndex", diagnose(`${marker}?.((trace) => {
        if (trace.expected.has(rows[id].doc.slug)) trace.paths.push({
          slug: rows[id].doc.slug, path: "shared-terms", matchingTerms, termCount: terms.length,
          queryGrams: queryGrams.size, matchedGrams: count, queryIntents, meaningCount, intentConflict,
        });
      });`) + "const partialIndex = row.normalizedFields.findIndex")
      .replace("if (ratio < .25 || !(literal || connected || fragment || short)) continue;", diagnose(`${marker}?.((trace) => {
        if (trace.expected.has(rows[id].doc.slug)) trace.paths.push({
          slug: rows[id].doc.slug, path: "field-lexical", ratio, literal, connected, fragment, short,
          wordMatches: hit.wordMatches, trigrams: hit.trigrams, strong: hit.strong, terms: hit.text,
          admitted: ratio >= .25 && (literal || connected || fragment || short),
        });
      });`) + "if (ratio < .25 || !(literal || connected || fragment || short)) continue;")
      .replace("const ordered = ranked?.ordered ?? baseline;", `${marker}?.((trace) => {
        for (const id of ranked?.retrieved ?? []) trace.retrieved.add(rows[id].doc.slug);
      });const ordered = ranked?.ordered ?? baseline;`)
      .replace(retrieve, `${marker}?.((trace) => {
        for (const id of candidates.keys()) trace.retrieved.add(rows[id].doc.slug);
      });\n${retrieve}`).replace(rank, `${marker}?.((trace) => {
        trace.scored = ordered.map(({ id, score, reason }) => ({slug: rows[id].doc.slug, score, reason}));
      });\n${rank}`).replace("for (const [id, hit] of lexicalResult.evidence) {",
        `for (const [id, hit] of lexicalResult.evidence) {
          ${marker}?.((trace) => trace.retrieved.add(rows[id].doc.slug));
        `),
    };
  },
});

const round = (n) => +n.toFixed(3);
const share = (pass, all) => ({ pass, all, percent: all ? round(100 * pass / all) : null });
const total = (rows, fn) => rows.reduce((sum, row) => sum + fn(row), 0);
function mean(rows, fn) {
  return rows.length ? round(total(rows, fn) / rows.length) : null;
}
function timing(rows) {
  const times = rows.map(({ ms }) => ms).sort((a, b) => a - b);
  const q = (p) => times.length ? round(times[Math.ceil(p * times.length) - 1]) : null;
  return { p50: q(.5), p95: q(.95), max: q(1) };
}
function metrics(rows) {
  const hits = (n) => share(rows.filter(({ rank }) => rank && rank <= n).length, rows.length);
  const dcg = (gains) => total(gains.map((gain, index) => gain / Math.log2(index + 2)), Number);
  const all = total(rows, ({ results }) => results.length);
  return {
    top1: hits(1), top3: hits(3), top5: hits(5),
    mrr: mean(rows, ({ rank }) => rank ? 1 / rank : 0),
    nDcgAt5: mean(rows, ({ results, expected }) => {
      const gain = (slug) => slug === expected[0] ? 2 : Number(expected.includes(slug));
      return dcg(results.slice(0, 5).map(({ slug }) => gain(slug))) / dcg(expected.slice(0, 5).map(gain));
    }),
    retrieval: share(rows.filter(({ retrieved }) => retrieved).length, rows.length),
    zero: share(rows.filter(({ results }) => !results.length).length, rows.length),
    returnedUnjudgedTop5: share(total(rows, ({ unjudged }) => unjudged), total(rows, ({ top }) => top.length)),
    categoryMismatchTop5: share(total(rows, ({ offTopic }) => offTopic), total(rows, ({ top }) => top.length)),
    returned: all,
    timing: timing(rows),
  };
}

const versions = [];
for (const root of roots) {
  const base = pathToFileURL(resolve(root) + "/");
  const searchUrl = new URL("data/search.ts", base).href;
  traces.set(searchUrl, true);
  const [catalog, search, words] = await Promise.all(["catalog", "search", "dictionary"].map((file) =>
    import(new URL("data/" + file + ".ts", base).href)));
  const indexStart = performance.now();
  const engine = search.createSearch(catalog.searchDocuments, catalog.legacySearchIntents,
    roots.at(-1) === root && candidateLimit ? { candidateLimit: Number(candidateLimit), mode: candidateMode }
      : roots.at(-1) === root ? ranking : undefined);
  const indexingMs = round(performance.now() - indexStart);
  const dictionary = new Set([
    ...catalog.searchDocuments.flatMap(({ name, nameJa, slug, aliases }) => [name, nameJa, slug, ...aliases]),
    ...catalog.legacySearchIntents.flatMap(({ phrases }) => phrases),
    ...words.preferredSuggestions.map(([phrase]) => phrase),
    ...Object.keys(words.knownTypos), ...Object.values(words.knownTypos),
    ...Object.values(words.intentGroups).flat(),
    ...(search.codeAliases ?? []).map(([phrase]) => phrase),
    ...(search.extraSearchPhrases ?? []),
    ...(v25 ? search.editorialSearchPhrases ?? [] : []),
    ...(expandedFinal ? catalog.partCatalog.flatMap(({ description, entry }) =>
      [description, entry?.example, entry?.expected].filter(Boolean)
        .flatMap((text) => [text, text.replace(/。$/u, "")])) : []),
  ].map(search.normalize));
  versions.push({ base, catalog, search, engine, indexingMs, dictionary });
}
hook.deregister();

const { normalize } = versions.at(-1).search;
const { natural, typos, suggestions, absent } = await import("../tests/search/holdout.mjs");
const prior = new Set([
  ...[...natural, ...typos, ...suggestions,
    ...(await import("../tests/search/final-holdout.mjs")).freshNatural,
    ...(await import("../tests/search/v21-holdout.mjs")).v21Natural,
    ...(await import("../tests/search/v21-final.mjs")).v21Final,
    ...(await import("../tests/search/v21-independent.mjs")).v21Independent,
    ...(current ? corpus.map(({ query }) => [query]) : []),
    ...(final && !firstRound ? current.loadCases(true).cases.map(({ query }) => [query]) : []),
    ...(v24 || v25 ? current.loadCases().cases.map(({ query }) => [query]) : []),
    ...(v25 ? loadV24Cases().cases.map(({ query }) => [query]) : []),
    ...(expandedFinal ? v25Rules.loadV25Cases().cases.map(({ query }) => [query]) : []),
  ].map(([query]) => query), ...absent,
].map(normalize));
const seen = new Set();
const overlaps = [];
const catalogIds = new Set(versions.flatMap(({ catalog }) => catalog.searchDocuments.map(({ slug }) => slug)));
const cases = sourceCases.filter((item) => {
  if (!final && args.includes("--development-validation") && !["誤入力", "対象外", "サジェスト"].includes(item.category) &&
      Number(item.source.split(":").at(-1)) % 3 !== 0) return false;
  const key = normalize(item.query);
  assert(key && !seen.has(key), "Duplicate or empty query: " + item.query);
  assert(item.expected.every((slug) => catalogIds.has(slug)), "Unknown expected article: " + item.query);
  assert(new Set(item.expected).size === item.expected.length, "Duplicate judgment: " + item.query);
  seen.add(key);
  const matched = versions.map(({ dictionary }, index) => dictionary.has(key) ? index : -1).filter((i) => i >= 0);
  if (matched.length || prior.has(key)) {
    overlaps.push({ ...item, versions: matched, prior: prior.has(key) });
    return v25;
  }
  return true;
});
assert(!v25 || v25Regression || !overlaps.length, "Final input overlaps registered phrases or evaluation cases: " + JSON.stringify(overlaps));
const special = new Set(["誤入力", "対象外", "サジェスト", "未掲載"]);
if (args.includes("--preflight")) {
  console.log(JSON.stringify({ digest, sourceCount: sourceCases.length, accepted: cases.length, overlaps,
    categoryCounts: Object.fromEntries(Object.entries(Object.groupBy(cases, ({ category }) => category))
      .map(([category, rows]) => [category, rows.length])) }, null, 2));
  process.exit(0);
}
const reports = [];
const details = [];
const commonIds = new Set(versions[0].catalog.searchDocuments.map(({ slug }) => slug));
const restrictCommon = v25 && versions.some((version) => version.catalog.searchDocuments.length !== commonIds.size);
async function compare({ catalog, search, engine, indexingMs }, label) {
  const rows = [];
  const bySlug = new Map(catalog.searchDocuments.map((row) => [row.slug, row]));
  for (const item of cases) {
    const suggestion = item.category === "サジェスト";
    const start = performance.now();
    const suggestionLimit = v25 ? 7 : 5;
    const got = suggestion ? engine.suggest(item.query, undefined, suggestionLimit)
      : engine.search(item.query, undefined, 5);
    const ms = performance.now() - start;
    const trace = { retrieved: new Set(), scored: [], paths: [], expected: new Set(item.expected) };
    activeTrace = trace;
    const results = suggestion ? got : engine.search(item.query, undefined, bySlug.size);
    activeTrace = undefined;
    assert.deepEqual(results.slice(0, suggestion ? suggestionLimit : 5), got, "Tracing altered the results");
    const rank = results.findIndex(({ slug }) => item.expected.includes(slug)) + 1;
    const present = item.expected.filter((slug) => bySlug.has(slug));
    const topics = new Set(present.flatMap((slug) => bySlug.get(slug).topics));
    const top = results.slice(0, suggestion ? suggestionLimit : 5);
    const expectedRanks = item.expected.map((slug) => ({
      slug,
      present: bySlug.has(slug),
      retrieved: trace.retrieved.has(slug),
      rank: results.findIndex((hit) => hit.slug === slug) + 1 || null,
      beforeThreshold: trace.scored.findIndex((hit) => hit.slug === slug) + 1 || null,
      score: trace.scored.find((hit) => hit.slug === slug)?.score ?? null,
    }));
    const retrieved = expectedRanks.some((hit) => hit.retrieved || hit.beforeThreshold);
    const commonExpected = item.expected.filter((slug) => commonIds.has(slug));
    let common;
    if (restrictCommon && commonExpected.length && !special.has(item.category)) {
      const commonTrace = { retrieved: new Set(), scored: [], paths: [], expected: new Set(commonExpected) };
      activeTrace = commonTrace;
      const startCommon = performance.now();
      const commonResults = engine.search(item.query, commonIds, commonIds.size);
      const commonMs = performance.now() - startCommon;
      activeTrace = undefined;
      const commonTop = commonResults.slice(0, 5);
      const commonTopics = new Set(commonExpected.flatMap((slug) => bySlug.get(slug)?.topics ?? []));
      common = {
        expected: commonExpected, rank: commonResults.findIndex(({ slug }) => commonExpected.includes(slug)) + 1,
        results: commonResults, top: commonTop, ms: commonMs,
        offTopic: commonTop.filter(({ slug }) => !commonExpected.includes(slug) &&
          !bySlug.get(slug)?.topics.some((topic) => commonTopics.has(topic))).length,
        retrieved: commonExpected.some((slug) => commonTrace.retrieved.has(slug) || commonTrace.scored.some((row) => row.slug === slug)),
        unjudged: commonTop.filter(({ slug }) => !commonExpected.includes(slug)).length,
      };
    }
    const failure = rank && rank <= 5 ? undefined
      : !present.length ? (item.expected.length ? "missing" : undefined)
      : !retrieved ? "retrieval"
      : expectedRanks.some((hit) => hit.rank) ? "below-top-five"
      : expectedRanks.some((hit) => hit.beforeThreshold) ? "below-output-threshold" : "rejected-during-scoring";
    rows.push({
      ...item, rank, retrieved, returned: results.length, results, top, failure, expectedRanks, ms, common,
      ...(audit ? { candidateIds: [...new Set([...trace.retrieved, ...trace.scored.map(({ slug }) => slug)])],
        expectedEvidence: trace.paths, scored: trace.scored } : {}),
      unjudged: top.filter((hit) => !item.expected.includes(hit.slug)).length,
      offTopic: top.filter(({ slug }) => !item.expected.includes(slug) &&
        !bySlug.get(slug)?.topics.some((topic) => topics.has(topic))).length,
    });
  }

  const named = new Map();
  for (const article of catalog.searchDocuments) {
    for (const label of [article.name, article.nameJa, article.slug]) {
      const key = search.normalize(label);
      const entry = named.get(key) ?? { label, slugs: new Set() };
      entry.slugs.add(article.slug);
      named.set(key, entry);
    }
  }
  const official = [...named.values()].filter(({ label, slugs }) => slugs.has(engine.search(label, undefined, 1)[0]?.slug));
  const positives = rows.filter(({ category }) => !special.has(category));
  const suggestions = rows.filter(({ category }) => category === "サジェスト");
  const negative = (category) => {
    const subset = rows.filter((row) => row.category === category);
    return share(subset.filter(({ returned }) => !returned).length, subset.length);
  };
  const report = {
    label, catalog: bySlug.size, indexingMs,
    official: share(official.length, named.size),
    natural: metrics(positives),
    commonCatalogNatural: metrics(positives.filter(({ expected }) => expected.some((slug) => commonIds.has(slug)))),
    ...(restrictCommon && {
      commonRestrictedNatural: metrics(positives.flatMap(({ common }) => common ? [common] : [])),
      commonCatalogSize: commonIds.size,
    }),
    retrievalForListed: share(positives.filter(({ retrieved }) => retrieved).length,
      positives.filter(({ expected }) => expected.some((slug) => bySlug.has(slug))).length),
    categories: Object.fromEntries(Object.entries(Object.groupBy(positives, ({ category }) => category))
      .map(([category, subset]) => [category, metrics(subset)])),
    failures: Object.fromEntries(Object.entries(Object.groupBy(positives.filter(({ failure }) => failure), ({ failure }) => failure))
      .map(([failure, subset]) => [failure, subset.length])),
    typo: metrics(rows.filter(({ category }) => category === "誤入力")),
    suggestion: {
      useful: share(total(suggestions, ({ top, unjudged }) => top.length - unjudged), total(suggestions, ({ top }) => top.length)),
      withUseful: share(suggestions.filter(({ rank }) => rank).length, suggestions.length),
      coverage: share(suggestions.filter(({ returned }) => returned).length, suggestions.length),
      timing: timing(suggestions),
    },
    outOfScopeEmpty: negative("対象外"),
    unlistedEmpty: negative("未掲載"),
    ...((v24 || v25) && {
      compoundTop5: share(rows.filter((row) => row.requirements && (v25Rules?.meetsV25Requirements(row) ?? compoundMatch(row))).length,
        rows.filter((row) => row.requirements).length),
      unlistedFalsePresent: share(rows.filter(({ category, returned }) => category === "未掲載" && returned > 0).length,
        rows.filter(({ category }) => category === "未掲載").length),
    }),
    overallTop5OrAppropriateEmpty: share(rows.filter((row) => {
      if (row.category === "対象外" || row.category === "未掲載") return !row.returned;
      if (v25 && row.requirements) return v25Rules.meetsV25Requirements(row);
      return row.rank > 0 && row.rank <= 5;
    }).length, rows.length),
    searchTiming: timing(rows.filter(({ category }) => category !== "サジェスト")),
  };
  reports.push(report);
  details.push({ label, rows: rows.map(({ results, common, ...row }) => ({
    ...row, tail: results.length - row.top.length,
    ...(common && { common: { ...common, results: undefined } }),
  })) });
}

for (const version of versions) await compare(version, decodeURIComponent(version.base.pathname.split("/").at(-2)));
if (args.includes("--same-engine")) {
  assert(versions.length === 2, "--same-engine needs two versions");
  const [before, after] = versions;
  await compare({
    ...after,
    catalog: { ...before.catalog, searchDocuments: after.catalog.searchDocuments.filter(({ slug }) => before.catalog.catalogBySlug.has(slug)) },
    engine: after.search.createSearch(after.catalog.searchDocuments.filter(({ slug }) => before.catalog.catalogBySlug.has(slug)), after.catalog.legacySearchIntents),
    indexingMs: null,
  }, "V2.2 engine, V2.1.2 IDs, V2.2 metadata");
}
const report = { digest, sourceCount: sourceCases.length, overlaps: overlaps.length, cases: cases.length,
  ...(v25Regression && { protocol: "regression", exactOverlapCasesRetained: true }), node: process.version, reports };
if (option("--details")) writeFileSync(option("--details"), JSON.stringify({ ...report, overlaps, details }) + "\n");
console.log(JSON.stringify(report, null, 2));
if (args.includes("--gate")) {
  assert(final, "--gate requires a frozen final corpus");
  const candidate = reports[versions.length - 1];
  const minimums = [
    ["正式名称 Top 1", candidate.official.percent >= 98],
    ["自然文 Top 3", candidate.natural.top3.percent >= 85],
    ["自然文 Top 5", candidate.natural.top5.percent >= 95],
    ["サジェスト", candidate.suggestion.useful.percent >= 90],
    ["サジェスト入力", candidate.suggestion.withUseful.percent >= 90],
    ["誤入力 Top 5", candidate.typo.top5.percent >= 85],
    ["検索 p95", candidate.searchTiming.p95 <= 100],
    ...(v25 && reports.length >= 2 ? [
      ["本番基準の自然文 Top 3 から改善", candidate.natural.top3.percent > reports[0].natural.top3.percent],
      ["本番基準の共通対象 Top 5 から改善", (candidate.commonRestrictedNatural ?? candidate.commonCatalogNatural).top5.percent >
        (reports[0].commonRestrictedNatural ?? reports[0].commonCatalogNatural).top5.percent],
    ] : []),
  ];
  for (const [label, pass] of minimums) if (!pass) console.error("未達 " + label);
  if (minimums.some(([, pass]) => !pass)) process.exitCode = 1;
}

