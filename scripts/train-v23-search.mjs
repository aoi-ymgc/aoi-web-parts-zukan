import { writeFileSync } from "node:fs";
import { corpus, sha256 } from "../tests/search/v22-independent.mjs";
import { learnQueryFeatures } from "../data/search-training.ts";
import { normalize } from "../data/search.ts";

const nonTraining = new Set(["誤入力", "対象外", "サジェスト"]);
const fingerprints = new Map();
let trained = 0;
for (const item of corpus) {
  if (nonTraining.has(item.category) || Number(item.source.split(":").at(-1)) % 3 === 0) continue;
  const [slug] = item.expected;
  const counts = fingerprints.get(slug) ?? new Map();
  for (const key of learnQueryFeatures(normalize(item.query))) counts.set(key, (counts.get(key) ?? 0) + 1);
  fingerprints.set(slug, counts);
  trained++;
}

const histogram = new Map();
for (const counts of fingerprints.values()) {
  for (const [feature, count] of counts) {
    if (count >= 2) histogram.set(feature, (histogram.get(feature) ?? 0) + 1);
  }
}
const output = {};
for (const [slug, counts] of fingerprints) {
  const kept = [...counts].filter(([key, n]) => n >= 2 && histogram.get(key) <= 6 &&
    !/^(?:した|する|よう|たい|ため|ない|でき|ある|なる|って|られ|され|どの|どれ)/u.test(key));
  kept.sort((a, b) => (b[1] / histogram.get(b[0])) - (a[1] / histogram.get(a[0])) || b[0].length - a[0].length);
  if (kept.length) output[slug] = kept.slice(0, 32).map(([key, count]) => [key, Math.min(6, count) / histogram.get(key)]);
}
writeFileSync(new URL("../data/search-training.generated.json", import.meta.url), JSON.stringify(output) + "\n");
console.log({ corpus: sha256, trained, slugs: Object.keys(output).length, features: Object.values(output).flat().length });

