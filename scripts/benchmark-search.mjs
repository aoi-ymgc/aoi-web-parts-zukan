import { gzipSync } from "node:zlib";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { natural } from "../tests/search/holdout.mjs";

const checkout = process.argv.slice(2).find((arg) => arg.startsWith("--checkout="))?.slice(11);
const root = checkout ? pathToFileURL(resolve(checkout) + "/") : new URL("../", import.meta.url);
const { searchDocuments, legacySearchIntents } = await import(new URL("data/catalog.ts", root));
const { createSearch } = await import(new URL("data/search.ts", root));
function survey(documents, iterations) {
  globalThis.gc?.();
  const memory = process.memoryUsage().heapUsed;
  const buffers = process.memoryUsage().arrayBuffers;
  const start = performance.now();
  const engine = createSearch(documents, legacySearchIntents);
  const indexMs = performance.now() - start;
  globalThis.gc?.();
  const heapDeltaMiB = (process.memoryUsage().heapUsed - memory) / (1024 * 1024);
  const bufferDeltaMiB = (process.memoryUsage().arrayBuffers - buffers) / (1024 * 1024);
  const queries = ["ふ", "画像", "押した", "abcdefghixyz", "querySelectorAll", ...natural.map(([q]) => q)];
  for (const query of queries) engine.search(query);
  const samples = [];
  const searchTimes = [];
  const suggestTimes = [];
  for (let run = 0; run < iterations; run++) {
    for (const query of queries) {
      const start = performance.now();
      engine.search(query);
      const searched = performance.now();
      engine.suggest(query);
      const finished = performance.now();
      searchTimes.push(searched - start);
      suggestTimes.push(finished - searched);
      samples.push(finished - start);
    }
  }
  const metrics = (values) => {
    values.sort((a, b) => a - b);
    return {
      p50Ms: +values[Math.floor(values.length * .5)].toFixed(2),
      p95Ms: +values[Math.floor(values.length * .95)].toFixed(2),
      maxMs: +values.at(-1).toFixed(2),
    };
  };
  const combined = metrics(samples);
  const compressed = gzipSync(JSON.stringify(documents)).length;
  return { entries: documents.length, indexMs: +indexMs.toFixed(2), heapDeltaMiB: +heapDeltaMiB.toFixed(2),
    bufferDeltaMiB: +bufferDeltaMiB.toFixed(2), indexSize: engine.indexSize, gzipDataBytes: compressed, rounds: samples.length,
    medianMs: combined.p50Ms, p95Ms: combined.p95Ms, maxMs: combined.maxMs,
    search: metrics(searchTimes), suggest: metrics(suggestTimes) };
}

function synthetic(size) {
  return Array.from({ length: size }, (_, i) => {
    const origin = searchDocuments[i % searchDocuments.length];
    return i < searchDocuments.length ? origin : { ...origin, slug: "bench-" + i, name: origin.name + " " + i, nameJa: origin.nameJa + " " + i };
  });
}

console.log(JSON.stringify({
  runtime: process.version, platform: process.platform, measurement: "search + suggest per operation; synthetic rows are for load only",
  actual: survey(searchDocuments, 8),
  ...(!process.argv.includes("--actual-only") && { synthetic1000: survey(synthetic(1000), 8), synthetic3000: survey(synthetic(3000), 3) }),
  ...(process.argv.includes("--scale") && { synthetic10000: survey(synthetic(10000), 1) }),
}, null, 2));
