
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

export const categoryCounts = Object.fromEntries(categoryList.map((category) => [
  category, partCatalog.filter((part) => inCategory(part, category)).length,
]));

export const searchDocuments = partCatalog;
export const legacySearchIntents = legacyIntents;
