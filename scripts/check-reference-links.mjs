import { newEntries } from "../data/catalog.ts";

const links = [...new Set(newEntries.map((entry) => entry.reference))];
const results = [];
for (let index = 0; index < links.length; index += 8) {
  const batch = links.slice(index, index + 8);
  const checked = await Promise.all(batch.map(async (url) => {
    try {
      let response = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(7000) });
      if (response.status === 405 || response.status === 403) {
        response = await fetch(url, { signal: AbortSignal.timeout(7000) });
        await response.body?.cancel();
      }
      return { url, status: response.status, final: response.url };
    } catch (error) {
      return { url, status: null, error: error.cause?.code ?? error.name };
    }
  }));
  results.push(...checked);
}
const failures = results.filter((row) => !row.status || row.status >= 400);
console.log(JSON.stringify({ checked: results.length, ok: results.length - failures.length, failures, results }, null, 2));
if (failures.length) process.exitCode = 1;
