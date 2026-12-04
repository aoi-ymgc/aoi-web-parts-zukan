import { createSearch } from "../data/search";
import { runCatalogSearch, type CatalogSearchInput } from "../data/search-session";

let engine: ReturnType<typeof createSearch> | undefined;
self.addEventListener("message", (event: MessageEvent<CatalogSearchInput>) => {
  const input = event.data;
  if (input.kind === "catalog") {
    engine = createSearch(input.documents, input.rules);
    return;
  }
  if (!engine) throw new Error("検索データが初期化されていません");
  self.postMessage(runCatalogSearch(engine, input.id, input.query, new Set(input.slugs)));
});
