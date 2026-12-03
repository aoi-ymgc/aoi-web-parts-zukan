import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const data = readFileSync(new URL("./v23-final.txt", import.meta.url), "utf8").replaceAll("\r\n", "\n");
export const digest = createHash("sha256").update(data).digest("hex");
let category;
export const cases = data.split("\n").flatMap((raw, i) => {
  const line = raw.trim();
  if (!line) return [];
  if (line.startsWith("# ")) {
    category = line.slice(2);
    return [];
  }
  const [slugs, query, extra] = line.split("|");
  assert(category && slugs && query && !extra, "Malformed holdout at line " + (i + 1));
  return [{ category, expected: slugs === "-" ? [] : slugs.split(","), query, source: "v23-final.txt:" + (i + 1) }];
});

