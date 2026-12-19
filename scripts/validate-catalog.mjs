import { strict as assert } from "node:assert";
import { Script } from "node:vm";
import { categoryCounts, partCatalog, newEntries, legacySearchIntents } from "../data/catalog.ts";
import { topics } from "../data/schema.ts";
import { buildPartSeo, seoCategories } from "../data/seo.ts";
import { intentGroups, preferredSuggestions } from "../data/dictionary.ts";
import { codeAliases, compileSearchCue, normalize } from "../data/search.ts";
import { beginnerPhrases, suggestionGroups } from "../data/search-phrases.ts";
import { practiceSearchPhrases } from "../data/search-practice-phrases.ts";
import { compileSearchProfiles, searchProfiles } from "../data/search-profiles.ts";
import { semanticRoutes } from "../data/semantic-routes.ts";
import { getLegacySample } from "../samples/legacy.ts";
import { variants, variantCode } from "../samples/variants.ts";

const issues = [];
const check = (condition, message) => { if (!condition) issues.push(message); };
const ids = new Set(partCatalog.map(({ slug }) => slug));
check(ids.size === partCatalog.length, "Duplicate slug");
const signatures = new Set();
const aliases = new Set();
let links = 0;
let registeredPhrases = 0;
const phraseCollisions = new Map();
let scripts = 0;
const isText = (value) => typeof value === "string" && value.trim().length > 0;

function checkScript(script, id) {
  scripts++;
  try { new Script(script, { filename: id }); }
  catch (error) { issues.push(id + ": " + error.message); }
}

for (const part of partCatalog) {
  check(/^[a-z\d]+(?:-[a-z\d]+)*$/.test(part.slug), "Invalid slug: " + part.slug);
  check([part.name, part.nameJa, part.description, part.level].every(isText), "Missing metadata: " + part.slug);
  check(part.topics.length > 0 && [...new Set(part.topics)].length === part.topics.length && part.topics.every((t) => topics.includes(t)), "Invalid topics: " + part.slug);
  check(part.related.every((id) => id !== part.slug && ids.has(id)), "Invalid related id: " + part.slug);
  const signature = normalize(part.name + " " + part.description);
  check(!signatures.has(signature), "Duplicate data: " + part.slug);
  signatures.add(signature);
  const words = part.aliases.map(normalize).filter(Boolean);
  registeredPhrases += words.length;
  for (const word of words) {
    aliases.add(word);
    const targets = phraseCollisions.get(word) ?? new Set();
    targets.add(part.slug);
    phraseCollisions.set(word, targets);
  }
  const entry = part.entry;
  if (!entry) {
    const sample = getLegacySample(part);
    check(isText(sample), "Missing legacy sample: " + part.slug);
    for (const match of sample.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) checkScript(match[1], part.slug);
    continue;
  }
  check([entry.example, entry.change, entry.caution, entry.reference].every(isText) && entry.aliases.length >= 3, "Incomplete entry: " + entry.slug);
  let safe = false;
  try { const url = new URL(entry.reference); safe = url.protocol === "https:" && !url.username && !url.password; } catch { /* reported below */ }
  check(safe, "Invalid reference URL: " + entry.slug);
  links += Number(safe);
  if (entry.kind === "sample") {
    check(Object.values(entry.code).some(isText) && isText(entry.expected), "Missing sample content: " + entry.slug);
    check(!/<\s*script[\s>]/i.test(entry.code.html ?? ""), "Store scripts in the JavaScript field: " + entry.slug);
    if (entry.code.javascript) checkScript(entry.code.javascript, entry.slug);
  } else if (entry.kind === "troubleshooting") {
    check([entry.before, entry.after, entry.language, entry.diagnosis].every(isText) && entry.before !== entry.after, "Incomplete fix: " + entry.slug);
    if (entry.language === "JavaScript") checkScript(entry.after, entry.slug);
  } else {
    check([entry.snippet, entry.language, entry.expected].every(isText), "Incomplete concept: " + entry.slug);
  }
}
for (const rule of legacySearchIntents) {
  check(rule.slugs.every((id) => ids.has(id)), "Unknown rule target: " + rule.slugs.join(", "));
  registeredPhrases += rule.phrases.length;
  rule.phrases.map(normalize).filter(Boolean).forEach((word) => aliases.add(word));
}
for (const [phrase, id] of [...preferredSuggestions, ...codeAliases]) {
  registeredPhrases++;
  check(ids.has(id) && isText(phrase), "Invalid preferred suggestion: " + phrase);
  aliases.add(normalize(phrase));
}
for (const dictionary of [beginnerPhrases, practiceSearchPhrases]) {
  const extraOwners = new Set();
  for (const [id, phrases] of dictionary) {
    check(ids.has(id) && !extraOwners.has(id), "Invalid alias target: " + id);
    extraOwners.add(id);
    const words = phrases.map(normalize);
    check(words.every(isText) && new Set(words).size === words.length, "Empty or repeated new alias: " + id);
    registeredPhrases += words.length;
    words.forEach((word) => aliases.add(word));
  }
}
const profileIds = new Set(searchProfiles.map(({ slug }) => slug));
check(new Set(searchProfiles.map((profile) => JSON.stringify(profile))).size === searchProfiles.length, "Duplicate search profile");
for (const { slug, reason, facets } of searchProfiles) {
  const roles = Object.keys(facets);
  check(ids.has(slug) && isText(reason) && facets.subject && roles.length >= 3 &&
    Boolean(facets.action || facets.symptom || facets.appearance), "Incomplete search profile: " + slug);
}
compileSearchProfiles(compileSearchCue);
for (const [slug, choices] of Object.entries(variants)) {
  check(ids.has(slug), "Unknown sample variation: " + slug);
  for (const [i, choice] of choices.entries()) {
    const code = variantCode(choice);
    if (code.javascript) checkScript(code.javascript, slug + "-variant-" + (i + 1));
  }
}
for (const { stems, options } of suggestionGroups) {
  check(stems.length && stems.every(isText), "Missing suggestion stem");
  const targets = options.map(([, id]) => id);
  check(new Set(targets).size === targets.length, "Repeated destination in group: " + stems[0]);
  for (const [label, id] of options) {
    check(ids.has(id) && isText(label), "Invalid suggestion: " + label + " (" + id + ")");
    registeredPhrases++;
    aliases.add(normalize(label));
  }
}
for (const [id, reason, cues] of semanticRoutes) {
  check(ids.has(id) && isText(reason) && cues.every(isText), "Invalid intent target: " + id);
  try { cues.forEach(compileSearchCue); } catch { issues.push("Invalid intent pattern: " + id); }
}
const sharedTerms = new Set(Object.values(intentGroups).flat().map(normalize));
const seoCategorySlugs = new Set();
const seoCategoryTopics = new Set();
for (const item of seoCategories) {
  check(/^[a-z\d]+(?:-[a-z\d]+)*$/.test(item.slug), "Invalid SEO category slug: " + item.slug);
  check(!seoCategorySlugs.has(item.slug), "Duplicate SEO category slug: " + item.slug);
  seoCategorySlugs.add(item.slug);
  check(topics.includes(item.topic) && !seoCategoryTopics.has(item.topic), "Invalid or duplicate SEO category topic: " + item.topic);
  seoCategoryTopics.add(item.topic);
  for (const starterSlug of item.starterSlugs) {
    check(ids.has(starterSlug), "Invalid SEO category starterSlug: " + item.slug + " -> " + starterSlug);
  }
}
for (const topic of topics) {
  check(seoCategoryTopics.has(topic), "Missing SEO category for topic: " + topic);
}
const seoTitles = new Map();
const seoDescriptions = new Map();
for (const part of partCatalog) {
  const seo = buildPartSeo(part);
  check(!seoTitles.has(seo.title), "Duplicate SEO title: " + part.slug + " & " + seoTitles.get(seo.title));
  seoTitles.set(seo.title, part.slug);
  check(!seoDescriptions.has(seo.description), "Duplicate SEO description: " + part.slug + " & " + seoDescriptions.get(seo.description));
  seoDescriptions.set(seo.description, part.slug);
}
console.log(JSON.stringify({ entries: ids.size, added: newEntries.length, registeredPhrases, uniquePhrases: aliases.size, sharedEntryPhrases: [...phraseCollisions.values()].filter((targets) => targets.size > 1).length, sharedTerms: sharedTerms.size, semanticRules: semanticRoutes.length, searchProfiles: profileIds.size, referenceUrls: links, javascriptSyntaxChecks: scripts, categoryCounts, issues }, null, 2));
assert.deepEqual(issues, []);
