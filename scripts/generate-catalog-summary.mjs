
import { writeFile } from "node:fs/promises";
import { partCatalog } from "../data/catalog.ts";

const summaries = partCatalog.map((part) => {
  const { slug, name, nameJa, category, topics, description, aliases, level, javascriptRequired, related, icon } = part;
  return { slug, name, nameJa, category, topics, description, aliases, level, javascriptRequired, related, icon, entryKind: part.entry?.kind ?? "legacy" };
});

await writeFile(new URL("../data/catalog-summary.generated.json", import.meta.url), JSON.stringify(summaries) + "\n");
