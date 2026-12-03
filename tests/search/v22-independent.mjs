import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const root = new URL("./v22-independent/", import.meta.url);
const files = ["html.txt", "css.txt", "javascript.txt", "ui.txt", "practice.txt", "mixed.txt", "special.txt"];

function loadCases() {
  const cases = [];
  const hash = createHash("sha256");
  for (const file of files) {
    // Git checkouts may use CRLF. The digest identifies the same authored cases in either checkout.
    const data = readFileSync(new URL(file, root), "utf8").replaceAll("\r\n", "\n");
    hash.update(file + "\0" + data + "\0");
    let category;
    let expected;
    let intent;
    for (const [index, raw] of data.split("\n").entries()) {
      const line = raw.trim();
      const source = file + ":" + (index + 1);
      if (!line) continue;
      if (line.startsWith("# ")) {
        category = line.slice(2);
        expected = undefined;
        continue;
      }
      assert(category, "Missing category at " + source);
      if (file === "special.txt") {
        const [ids, purpose, query, extra] = line.split("|");
        assert(ids && query && purpose && !extra, "Invalid special case at " + source);
        assert(["誤入力", "対象外", "サジェスト"].includes(category), "Invalid special category at " + source);
        cases.push({ category, query, expected: ids === "-" ? [] : ids.split(","), intent: purpose, source });
      } else if (line.includes("|")) {
        const [ids, purpose, extra] = line.split("|");
        assert(ids && purpose && !extra, "Invalid intent at " + source);
        expected = ids.split(",");
        intent = purpose;
      } else {
        assert(expected?.length, "Missing intent at " + source);
        cases.push({ category, query: line, expected, intent, source });
      }
    }
  }
  return { corpus: cases, sha256: hash.digest("hex") };
}

export const { corpus, sha256 } = loadCases();
