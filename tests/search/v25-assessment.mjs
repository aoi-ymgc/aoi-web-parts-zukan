import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const compound = {
  "header-anchor": {
    recipes: ["recipe-anchor-header"],
    groups: [["css-sticky", "css-position-fixed"], ["html-anchor-link"], ["css-scroll-margin", "css-scroll-padding"]],
  },
  "mobile-reveal": {
    recipes: [],
    groups: [["css-media-width-range"], ["css-position-fixed"], ["scroll-reveal"], ["css-fade-in", "scroll-reveal"]],
    // The scroll-reveal article contains both trigger and opacity transition.
    // css-position-fixed contains the bottom placement example.
  },
  "image-lightbox": {
    recipes: [],
    groups: [["css-object-fit", "css-object-fit-values"], ["lightbox"]],
  },
  "debounced-combobox": {
    recipes: [],
    groups: [["js-debounce"], ["combobox"]],
  },
};

export function loadV25Cases() {
  const file = "v25-final.txt";
  const text = readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const digest = createHash("sha256").update(text).digest("hex");
  let category;
  const cases = text.trim().split("\n").flatMap((raw, i) => {
    const line = raw.trim();
    if (!line) return [];
    if (line.startsWith("# ")) {
      category = line.slice(2);
      return [];
    }
    const [labels, queries, excess] = line.split("|");
    const source = file + ":" + (i + 1);
    assert(category && labels && queries && !excess, "Malformed assessment at " + source);
    const requirements = category === "複合条件" ? compound[labels] : undefined;
    assert(category !== "複合条件" || requirements, "Unspecified compound judgment at " + source);
    const expected = requirements ? [...new Set([...requirements.recipes, ...requirements.groups.flat()])] :
      labels === "-" ? [] : labels.split(",");
    return queries.split("｜").map((query) => ({ category, expected, requirements, query: query.trim(), source }));
  });
  return { cases, digest };
}

export function meetsV25Requirements({ requirements, top }) {
  const shown = new Set(top.map(({ slug }) => slug));
  return requirements.recipes.some((slug) => shown.has(slug)) ||
    requirements.groups.every((alternatives) => alternatives.some((slug) => shown.has(slug)));
}
