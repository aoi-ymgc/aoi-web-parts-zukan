import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export function loadCases(firstRound = false) {
  const file = firstRound ? "v23-first-round.txt" : "v23-final.txt";
  const data = readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const digest = createHash("sha256").update(data).digest("hex");
  let category;
  const cases = data.split("\n").flatMap((raw, i) => {
    const line = raw.trim();
    if (!line) return [];
    if (line.startsWith("# ")) {
      category = line.slice(2);
      return [];
    }
    const [slugs, query, extra] = line.split("|");
    assert(category && slugs && query && !extra, "Malformed holdout at line " + (i + 1));
    return [{ category, expected: slugs === "-" ? [] : slugs.split(","), query, source: file + ":" + (i + 1) }];
  });
  return { cases, digest };
}

