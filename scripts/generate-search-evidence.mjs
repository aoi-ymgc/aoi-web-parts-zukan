import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { partCatalog } from "../data/catalog.ts";
import { normalize } from "../data/search-query.ts";
import { practiceSearchPhrases } from "../data/search-practice-phrases.ts";
import { beginnerPhrases } from "../data/search-phrases.ts";
import { facetRoles } from "../data/search-evidence-schema.ts";

const root = new URL("../", import.meta.url);
const directory = new URL("data/search-editorial/", root);
const editorial = new Map();
const used = new Map();
const bySlug = new Map(partCatalog.map((part) => [part.slug, part]));
const existing = [new Map(beginnerPhrases), new Map(practiceSearchPhrases)];
const out = process.argv.find((arg) => arg.startsWith("--inventory="))?.slice(12);
for (const file of readdirSync(directory).filter((file) => file.endsWith(".txt")).sort()) {
  const lines = readFileSync(new URL(file, directory), "utf8").trim().split("\n");
  const batchSlugs = new Set();
  for (const [i, raw] of lines.entries()) {
    if (!raw.trim() || raw.startsWith("#")) continue;
    const [slug, words, extra] = raw.split("|");
    assert(bySlug.has(slug) && words && !extra && !batchSlugs.has(slug), file + ":" + (i + 1));
    batchSlugs.add(slug);
    const phrases = words.split("｜").map((phrase) => phrase.trim());
    const unique = new Set(phrases.map(normalize));
    assert(phrases.length === unique.size && phrases.every((phrase) => phrase.length >= 3 && phrase.length <= 100), slug);
    for (const phrase of unique) {
      const registered = used.get(phrase);
      assert(!registered, "Duplicate editorial phrase: " + phrase + " (" + slug + " / " + registered + ")");
      used.set(phrase, slug);
    }
    editorial.set(slug, { phrases: [...(editorial.get(slug)?.phrases ?? []), ...phrases], batch: file });
  }
}
const contrastFile = new URL("contrasts.json", directory);
const contrasts = JSON.parse(readFileSync(contrastFile, "utf8"));
const allowedRoles = new Set(facetRoles);
for (const [slug, value] of Object.entries(contrasts)) {
  assert(bySlug.has(slug), slug);
  assert(value.facets?.target?.length && value.facets.action?.length, slug + " needs target and action");
  for (const [role, labels] of Object.entries(value.facets)) {
    assert(allowedRoles.has(role) && Array.isArray(labels) && labels.every((label) => label.trim()), slug + ":" + role);
  }
  assert(value.contrasts?.every((other) => other !== slug && contrasts[other]?.contrasts.includes(slug)), slug);
}

function uniqueTexts(values, excluded = []) {
  const seen = new Set(excluded.filter(Boolean).map(normalize));
  return values.filter((value) => {
    if (!value || seen.has(normalize(value))) return false;
    seen.add(normalize(value));
    return true;
  });
}

function useful(text) {
  return text && text.length >= 8 && /[\p{Script=Han}\p{Script=Hiragana}]/u.test(text) &&
    !/場面で試せる実装例|結果だけ表示|出力を確認します|設定を変更して比較します/u.test(text);
}

function contextTexts({ name, nameJa, description, entry }) {
  if (!entry) return [];
  const facts = [entry.example, "expected" in entry && entry.expected];
  return uniqueTexts(facts.filter(useful).map((text) => text.replace(/。$/u, "")), [name, nameJa, description.replace(/。$/u, "")]);
}

function detailTexts({ name, nameJa, description, reason, accessibility, keyboard, entry }, context) {
  if (!entry) {
    const legacyFacts = [
      reason,
      ...(accessibility ?? []),
      ...(keyboard ?? []).map(({ key, action }) => `${key} ${action}`),
    ];
    return uniqueTexts(
      legacyFacts.filter(useful).map((text) => text.replace(/。$/u, "")),
      [name, nameJa, description.replace(/。$/u, ""), ...context],
    );
  }
  const facts = [
    entry.change,
    "comparison" in entry && entry.comparison,
    ...(entry.explanation ?? []).map(({ title, text }) => title + " " + text),
    ...(entry.practice?.features ?? []).map(({ name, handler, api }) => [name, handler, api].filter(Boolean).join(" ")),
  ];
  return uniqueTexts(
    facts.filter(useful).map((text) => text.replace(/。$/u, "")),
    [name, nameJa, description.replace(/。$/u, ""), ...context],
  );
}

function evidenceOf(part) {
  const { slug, entry } = part;
  const context = contextTexts(part);
  const detail = detailTexts(part, context);
  const result = entry && "expected" in entry && useful(entry.expected) ? entry.expected : undefined;
  const phrases = uniqueTexts(editorial.get(slug)?.phrases ?? [],
    [part.name, part.nameJa, slug, ...part.aliases, ...existing.flatMap((map) => map.get(slug) ?? [])]);
  const kind = part.topics.includes("実務向けレシピ") ? "recipe" : !entry ? "interface" :
    entry.kind === "troubleshooting" ? "troubleshooting" : "reference";
  const related = part.related.filter((id) => id !== slug && bySlug.has(id));
  return {
    kind,
    ...(phrases.length && { phrases }),
    ...(context.length && { context }),
    ...(detail.length && { detail }),
    ...(result && { result }),
    ...(useful(entry?.caution ?? part.reason) && { limitations: entry?.caution ?? part.reason }),
    ...(related.length && { related }),
    ...(kind === "troubleshooting" && { symptom: entry.diagnosis }),
    ...(useful(entry?.change) && (kind === "interface" || kind === "recipe"
      ? { interaction: entry.change } : { operation: entry.change })),
    ...contrasts[slug],
  };
}

const rows = Object.fromEntries(partCatalog.map((part) => [part.slug, evidenceOf(part)]));
const runtime = Object.fromEntries(Object.entries(rows).map(([slug, row]) => {
  const { kind, phrases, context, detail, facets, contrasts } = row;
  return [slug, { kind, phrases, context, ...(detail?.length ? { detail } : {}), facets, contrasts, symptom: row.symptom }];
}));
for (const [file, data] of [["search-evidence.generated.json", rows], ["search-runtime.generated.json", runtime]]) {
  const destination = new URL("data/" + file, root);
  const json = "{\n" + Object.entries(data).map(([slug, entry]) => JSON.stringify(slug) + ":" + JSON.stringify(entry)).join(",\n") + "\n}\n";
  if (process.argv.includes("--check")) {
    assert.equal(readFileSync(destination, "utf8"), json, file + " is stale. Run npm run generate:search");
  } else {
    writeFileSync(destination, json);
  }
}
const coverage = partCatalog.map(({ slug, category, aliases, name, nameJa }) => ({
  slug, category, kind: rows[slug].kind,
  phrases: uniqueTexts([...aliases, ...existing.flatMap((map) => map.get(slug) ?? []), ...(rows[slug].phrases ?? [])], [name, nameJa, slug]).length,
  newPhrases: rows[slug].phrases?.length ?? 0, withFacets: !!rows[slug].facets,
  batch: editorial.get(slug)?.batch ?? null,
}));
const report = {
  articles: coverage.length, editorialArticles: coverage.filter(({ batch }) => batch).length,
  withNewPhrases: coverage.filter(({ newPhrases }) => newPhrases).length,
  newPhrases: coverage.reduce((total, { newPhrases }) => total + newPhrases, 0),
  withContext: Object.values(rows).filter(({ context }) => context).length,
  withFacets: coverage.filter(({ withFacets }) => withFacets).length,
  bands: Object.fromEntries([[0, 4], [5, 9], [10, 19], [20, 29], [30, 50], [51, Infinity]].map(([min, max]) =>
    [min + "–" + (Number.isFinite(max) ? max : "∞"), coverage.filter(({ phrases }) => phrases >= min && phrases <= max).length])),
};
if (out) {
  mkdirSync(new URL("outputs/", root), { recursive: true });
  writeFileSync(out, JSON.stringify({ ...report, coverage }, null, 2) + "\n");
}
console.log(JSON.stringify(report));
