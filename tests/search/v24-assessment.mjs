import { strict as assert } from "node:assert";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const compound = {
  "html-img-srcset": [["html-img-srcset"], ["html-image-intrinsic-size", "fix-picture-size"]],
  "recipe-anchor-header": [["recipe-anchor-header"], ["css-scroll-padding", "css-scroll-margin"]],
  "css-position-fixed": [["css-position-fixed"], ["css-media-width-range"], ["scroll-reveal"]],
  "recipe-plan-comparison": [["recipe-plan-comparison"]],
  "html-detail-details-name-group": [["html-detail-details-name-group"]],
};

export function loadV24Cases() {
  const file = "v24-final.txt";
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
    const [labels, queries, extra] = line.split("|");
    assert(category && labels && queries && !extra, "Malformed assessment at line " + (i + 1));
    const expected = labels === "-" ? [] : labels.split(",");
    const requirements = category === "複合条件" ? compound[expected[0]] : undefined;
    assert(category !== "複合条件" || requirements, "Missing compound judgment at line " + (i + 1));
    return queries.split("｜").map((query) =>
      ({ category, expected, query, requirements, source: file + ":" + (i + 1) }));
  });
  return { cases, digest };
}

export function compoundMatch({ requirements, top }) {
  const results = new Set(top.map(({ slug }) => slug));
  if (requirements[0].includes("recipe-anchor-header") && results.has("recipe-anchor-header")) return true;
  if (requirements[0].includes("recipe-anchor-header")) {
    return results.has("css-sticky") && results.has("html-anchor-link") &&
      requirements[1].some((slug) => results.has(slug));
  }
  return requirements.every((alternatives) => alternatives.some((slug) => results.has(slug)));
}
