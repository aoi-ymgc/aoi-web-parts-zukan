import { gzipSync } from "node:zlib";
import { searchDocuments, legacySearchIntents } from "../data/catalog.ts";
import { createSearch } from "../data/search.ts";
import { natural } from "../tests/search/holdout.mjs";

function survey(documents, iterations) {
  globalThis.gc?.();
  const memory = process.memoryUsage().heapUsed;
  const start = performance.now();
  const engine = createSearch(documents, legacySearchIntents);
  const indexMs = performance.now() - start;
  globalThis.gc?.();
  const heapDeltaMiB = (process.memoryUsage().heapUsed - memory) / (1024 * 1024);
  const queries = ["ふ", "画像", "押した", "abcdefghixyz", "querySelectorAll", ...natural.map(([q]) => q)];
  for (const query of queries) engine.search(query);
  const samples = [];
  for (let run = 0; run < iterations; run++) {
    for (const query of queries) {
      const start = performance.now();
      engine.search(query);
      engine.suggest(query);
      samples.push(performance.now() - start);
    }
  }
  samples.sort((a, b) => a - b);
  const compressed = gzipSync(JSON.stringify(documents)).length;
  return { entries: documents.length, indexMs: +indexMs.toFixed(2), heapDeltaMiB: +heapDeltaMiB.toFixed(2), gzipDataBytes: compressed, rounds: samples.length,
    medianMs: +samples[Math.floor(samples.length * .5)].toFixed(2), p95Ms: +samples[Math.floor(samples.length * .95)].toFixed(2), maxMs: +samples.at(-1).toFixed(2) };
}

function synthetic(size) {
  return Array.from({ length: size }, (_, i) => {
    const origin = searchDocuments[i % searchDocuments.length];
    return i < searchDocuments.length ? origin : { ...origin, slug: "bench-" + i, name: origin.name + " " + i, nameJa: origin.nameJa + " " + i };
  });
}

console.log(JSON.stringify({
  runtime: process.version, platform: process.platform, measurement: "search + suggest per operation; synthetic rows are for load only",
  actual: survey(searchDocuments, 8), synthetic1000: survey(synthetic(1000), 8), synthetic3000: survey(synthetic(3000), 3),
}, null, 2));
