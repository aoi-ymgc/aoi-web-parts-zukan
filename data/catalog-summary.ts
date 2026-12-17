
import rows from "./catalog-summary.generated.json";
import { legacyCategories, legacyIntents } from "./legacy.ts";
import { topics, type Topic } from "./schema.ts";
import type { CatalogPart } from "./catalog.ts";

type Summary = Omit<CatalogPart, "entry" | "reason" | "accessibility" | "keyboard"> & {
  entryKind: "sample" | "concept" | "troubleshooting" | "legacy";
};

export const partCatalog = rows as Summary[];
export const catalogBySlug = new Map(partCatalog.map((part) => [part.slug, part]));
export const categoryList = ["すべて", ...topics];
export const additionalCategories = legacyCategories.filter((category) => !categoryList.includes(category));
export const inCategory = (part: Summary, category: string) =>
  category === "すべて" || part.category === category || part.topics.includes(category as Topic);

export function countCatalogCategories(parts: readonly Pick<Summary, "category" | "topics">[]) {
  const counts: Record<string, number> = Object.fromEntries(categoryList.map((category) => [category, 0]));
  counts["すべて"] = parts.length;
  for (const part of parts) {
    // Count an entry once even when its primary category also occurs in its topics.
    for (const category of new Set([part.category, ...part.topics])) {
      if (category !== "すべて" && Object.hasOwn(counts, category)) counts[category]++;
    }
  }
  return counts;
}

export const categoryCounts = countCatalogCategories(partCatalog);

export const searchDocuments = partCatalog;
export const legacySearchIntents = legacyIntents;
