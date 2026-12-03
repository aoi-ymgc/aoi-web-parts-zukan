import { strict as assert } from "node:assert";
import { performance } from "node:perf_hooks";
import { corpus, sha256 } from "../tests/search/v22-independent.mjs";

const special = new Set(["誤入力", "対象外", "サジェスト"]);
const naturalCount = corpus.filter((item) => !special.has(item.category)).length;
const counts = Object.groupBy(corpus, ({ category }) => category);
const manifest = {
  sha256,
  naturalCount,
  total: corpus.length,
  byCategory: Object.fromEntries(Object.entries(counts).map(([name, items]) => [name, items.length])),
};


async function evaluate() {
  const { partCatalog, searchDocuments, legacySearchIntents } = await import("../data/catalog.ts");
  const { createSearch, normalize, codeAliases = [], extraSearchPhrases = [] } = await import("../data/search.ts");
  const { preferredSuggestions, knownTypos, intentGroups } = await import("../data/dictionary.ts");
  const { natural, typos, suggestions, absent } = await import("../tests/search/holdout.mjs");
  const { freshNatural } = await import("../tests/search/final-holdout.mjs");
  const { v21Natural } = await import("../tests/search/v21-holdout.mjs");
  const { v21Final } = await import("../tests/search/v21-final.mjs");
  const { v21Independent } = await import("../tests/search/v21-independent.mjs");
  const dictionary = new Set([
    ...searchDocuments.flatMap(({ name, nameJa, slug, aliases }) => [name, nameJa, slug, ...aliases]),
    ...legacySearchIntents.flatMap(({ phrases }) => phrases),
    ...preferredSuggestions.map(([label]) => label),
    ...Object.keys(knownTypos),
    ...Object.values(knownTypos),
    ...Object.values(intentGroups).flat(),
    ...codeAliases.map(([label]) => label),
    ...extraSearchPhrases,
  ].map(normalize));
  const priorEvaluation = new Set([
    ...[...natural, ...typos, ...suggestions, ...freshNatural, ...v21Natural, ...v21Final, ...v21Independent]
      .map(([query]) => query),
    ...absent,
  ].map(normalize));
  const bySlug = new Map(partCatalog.map((item) => [item.slug, item]));
  const seen = new Set();
  for (const { query, expected, category, source } of corpus) {
    const key = normalize(query);
    assert(key && !seen.has(key), "Duplicate or empty query at " + source);
    seen.add(key);
    assert.equal(category === "対象外", expected.length === 0, "Invalid list of IDs at " + source);
    assert.equal(new Set(expected).size, expected.length, "Repeated ID at " + source);
    for (const slug of expected) assert(bySlug.has(slug), "Unresolved ID " + slug + " at " + source);
  }

  const eligible = [];
  const overlaps = [];
  for (const item of corpus) {
    const key = normalize(item.query);
    const registered = dictionary.has(key);
    const prior = priorEvaluation.has(key);
    if (registered || prior) overlaps.push({ ...item, registered, prior });
    else eligible.push(item);
  }

  const init = performance.now();
  const engine = createSearch(searchDocuments, legacySearchIntents);
  const indexingMs = performance.now() - init;
  const judgments = {
    natural: [],
    typo: [],
    suggestion: [],
    negative: [],
  };
  for (const item of eligible) {
    const start = performance.now();
    const type = item.category === "サジェスト" ? "suggestion"
      : item.category === "対象外" ? "negative"
        : item.category === "誤入力" ? "typo" : "natural";
    const got = type === "suggestion" ? engine.suggest(item.query, undefined, 5)
      : engine.search(item.query, undefined, 5);
    const ms = performance.now() - start;
    const results = got.map(({ slug }) => slug);
    const topics = new Set(item.expected.flatMap((slug) => bySlug.get(slug).topics));
    const appropriate = new Set(item.expected);
    judgments[type].push({
      ...item,
      results,
      ms,
      rank: results.findIndex((slug) => appropriate.has(slug)) + 1,
      primaryRank: results.indexOf(item.expected[0]) + 1,
      useful: results.filter((slug) => appropriate.has(slug)).length,
      offTopic: results.filter((slug) => !appropriate.has(slug) &&
        !bySlug.get(slug).topics.some((topic) => topics.has(topic))).length,
    });
  }

  const naturalReport = searchMetrics(judgments.natural);
  const report = {
    manifest,
    notes: {
      independence: "Synthetic author judgments with IDs and alternatives fixed before seeing retrieval results.",
      judgment: "Only the pre-judged IDs count as appropriate. Other results can be plausible but unjudged. The off-topic proxy counts unaccepted results with no topic shared with any judged entry.",
      scope: "Positive intents use pre-V2.2 IDs; this report measures retrieval retention and generalization, not coverage of newly added entries.",
      primary: "The first ID is the preferred entry; other IDs are reasonable alternatives.",
      timing: "Node.js, single pass per eligible case, including cold query warm-up; durations cover search or suggest calls only.",
    },
    eligible: Object.fromEntries(Object.entries(judgments).map(([name, rows]) => [name, rows.length])),
    excluded: {
      total: overlaps.length,
      registered: overlaps.filter(({ registered }) => registered).length,
      priorEvaluation: overlaps.filter(({ prior }) => prior).length,
      byCategory: Object.fromEntries(Object.entries(Object.groupBy(overlaps, ({ category }) => category))
        .map(([name, rows]) => [name, rows.length])),
    },
    natural: naturalReport,
    categories: Object.fromEntries(Object.entries(Object.groupBy(judgments.natural, ({ category }) => category))
      .map(([name, rows]) => [name, searchMetrics(rows)])),
    typo: searchMetrics(judgments.typo),
    suggestions: {
      hasUseful: rate(judgments.suggestion.filter(({ useful }) => useful > 0).length, judgments.suggestion.length),
      usefulCandidates: candidateMetrics(judgments.suggestion).accepted,
      zeroResults: rate(judgments.suggestion.filter(({ results }) => !results.length).length, judgments.suggestion.length),
      repeatedSlugs: rate(judgments.suggestion.reduce((sum, { results }) => sum + results.length - new Set(results).size, 0), judgments.suggestion.reduce((sum, { results }) => sum + results.length, 0)),
      time: timing(judgments.suggestion),
    },
    unknown: {
      zeroResults: rate(judgments.negative.filter(({ results }) => !results.length).length, judgments.negative.length),
      time: timing(judgments.negative),
    },
    performance: { indexingMs: round(indexingMs), caseSearchMs: timing([
      ...judgments.natural, ...judgments.typo, ...judgments.negative,
    ]), catalogSize: partCatalog.length, node: process.version },
  };
  if (process.argv.includes("--details")) report.details = { judgments, overlaps };
  console.log(JSON.stringify(report, null, 2));
  if (process.argv.includes("--gate")) {
    const minimums = [
      ["eligible positive cases", judgments.natural.length >= 1000],
      ["natural Top 3", meets(naturalReport.top3, 85)],
      ["natural Top 5", meets(naturalReport.top5, 95)],
      ["typo Top 5", meets(report.typo.top5, 85)],
      ["suggestion useful candidate share", meets(report.suggestions.usefulCandidates, 90)],
      ["search p95", report.performance.caseSearchMs.p95 <= 100],
    ];
    const failures = minimums.filter(([, passed]) => !passed).map(([name]) => name);
    if (failures.length) {
      console.error("Unmet holdout thresholds: " + failures.join(", "));
      process.exitCode = 1;
    }
  }
}

const round = (value) => +value.toFixed(3);
const rate = (pass, all) => ({ pass, all, percent: all ? round(100 * pass / all) : null });
const meets = ({ pass, all }, percent) => all > 0 && 100 * pass >= percent * all;

function timing(rows) {
  const durations = rows.map(({ ms }) => ms).sort((a, b) => a - b);
  const quantile = (p) => durations.length ? round(durations[Math.ceil(p * durations.length) - 1]) : null;
  return { p50: quantile(0.5), p95: quantile(0.95), max: quantile(1) };
}

function candidateMetrics(rows) {
  const candidates = rows.reduce((sum, { results }) => sum + results.length, 0);
  const accepted = rows.reduce((sum, { useful }) => sum + useful, 0);
  const offTopic = rows.reduce((sum, row) => sum + row.offTopic, 0);
  return {
    accepted: rate(accepted, candidates),
    unaccepted: rate(candidates - accepted, candidates),
    offTopicProxy: rate(offTopic, candidates),
  };
}

function searchMetrics(rows) {
  const hits = (max) => rate(rows.filter(({ rank }) => rank > 0 && rank <= max).length, rows.length);
  const mean = (score) => rows.length ? round(rows.reduce((sum, row) => sum + score(row), 0) / rows.length) : null;
  const dcg = (gains) => gains.reduce((sum, gain, index) => sum + gain / Math.log2(index + 2), 0);
  return {
    top1: hits(1),
    top3: hits(3),
    top5: hits(5),
    primaryTop1: rate(rows.filter(({ primaryRank }) => primaryRank === 1).length, rows.length),
    zeroResults: rate(rows.filter(({ results }) => !results.length).length, rows.length),
    mrrAt5: mean(({ rank }) => rank ? 1 / rank : 0),
    nDcgAt5: mean(({ results, expected }) => {
      const importance = (slug) => slug === expected[0] ? 2 : Number(expected.includes(slug));
      return dcg(results.map(importance)) / dcg(expected.slice(0, 5).map(importance));
    }),
    candidates: candidateMetrics(rows),
    time: timing(rows),
  };
}

if (process.argv.includes("--manifest")) {
  console.log(JSON.stringify(manifest, null, 2));
} else {
  await evaluate();
}
