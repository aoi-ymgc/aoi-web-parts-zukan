import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const destination = process.argv[2] ?? "outputs/quality/v25/experiments";
mkdirSync(destination, { recursive: true });
const methods = [
  ["A", "combined"], ["B", "dictionary"], ["C", "fielded"],
  ["D", "intent"], ["E", "fusion"], ["F", "semantic"], ["B+D", "contextual"],
];
for (const [label, rank] of methods) {
  const run = spawnSync(process.execPath, [
    "scripts/compare-v23-search.mjs", ".", "--ranking=" + rank, "--development-validation",
    "--details=" + destination + "/" + label + "-rows.json",
  ], { encoding: "utf8", maxBuffer: 5 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(run.stderr || String(run.error));
  writeFileSync(destination + "/" + label + ".json", run.stdout);
  const { cases, reports: [report] } = JSON.parse(run.stdout);
  console.log(JSON.stringify({ label, rank, cases, indexMs: report.indexingMs, official: report.official,
    natural: report.natural, suggestions: report.suggestion, emptyOutsideScope: report.outOfScopeEmpty }));
}
