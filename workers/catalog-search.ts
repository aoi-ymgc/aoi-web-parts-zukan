import { createSearch } from "../data/search";
import type { CatalogSearchInput, CatalogSearchOutput } from "../data/search-session";

let engine: ReturnType<typeof createSearch> | undefined;
self.addEventListener("message", (event: MessageEvent<CatalogSearchInput>) => {
  const input = event.data;
  if (input.kind === "catalog") {
    engine = createSearch(input.documents, input.rules);
    return;
  }
  if (!engine) throw new Error("検索データが初期化されていません");
  const scope = new Set(input.slugs);
  const results = engine.search(input.query, scope);
  const suggestions = engine.suggest(input.query, scope, undefined, results);
  const unlisted = engine.isUnlisted(input.query);
  const alternatives = results.length || unlisted ? [] : engine.suggest(input.query, undefined, 3);
  self.postMessage({ id: input.id, results, suggestions, alternatives, unlisted } satisfies CatalogSearchOutput);
});
