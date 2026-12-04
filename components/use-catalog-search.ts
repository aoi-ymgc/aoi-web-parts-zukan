import { useEffect, useRef, useState } from "react";
import { legacySearchIntents, searchDocuments } from "../data/catalog-summary";
import type { createSearch } from "../data/search";
import type { CatalogSearchInput, CatalogSearchOutput } from "../data/search-session";

const empty = { results: [], suggestions: [], alternatives: [], unlisted: false } satisfies Omit<CatalogSearchOutput, "id">;

export function useCatalogSearch(query: string, scope: ReadonlySet<string>) {
  const worker = useRef<Worker | undefined>(undefined);
  const fallback = useRef<ReturnType<typeof createSearch> | undefined>(undefined);
  const serial = useRef(0);
  const [local, setLocal] = useState(false);
  const [failure, setFailure] = useState<{ query: string; scope: ReadonlySet<string> }>();
  const [response, setResponse] = useState<{
    query: string; scope: ReadonlySet<string>; data: CatalogSearchOutput;
  }>();

  useEffect(() => {
    let instance: Worker | undefined;
    const fallBackToMainThread = () => {
      instance?.terminate();
      worker.current = undefined;
      setLocal(true);
    };
    try {
      instance = new Worker(new URL("../workers/catalog-search.ts", import.meta.url), { type: "module" });
      instance.addEventListener("error", fallBackToMainThread);
      instance.addEventListener("messageerror", fallBackToMainThread);
      instance.postMessage({ kind: "catalog", documents: searchDocuments, rules: legacySearchIntents } satisfies CatalogSearchInput);
      worker.current = instance;
    } catch {
      fallBackToMainThread();
    }
    return () => {
      instance?.terminate();
      worker.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (!query.trim()) return;
    const id = ++serial.current;
    let active = true;
    const receive = (data: CatalogSearchOutput) => {
      if (active && data.id === id) setResponse({ query, scope, data });
    };
    const instance = worker.current;
    if (instance && !local) {
      const message = (event: MessageEvent<CatalogSearchOutput>) => receive(event.data);
      instance.addEventListener("message", message);
      instance.postMessage({ kind: "query", id, query, slugs: [...scope] } satisfies CatalogSearchInput);
      return () => instance.removeEventListener("message", message);
    }

    void import("../data/search").then(({ createSearch }) => {
      if (!active) return;
      const engine = fallback.current ??= createSearch(searchDocuments, legacySearchIntents);
      const results = engine.search(query, scope);
      const unlisted = engine.isUnlisted(query);
      receive({ id, results, suggestions: engine.suggest(query, scope, undefined, results), unlisted,
        alternatives: results.length || unlisted ? [] : engine.suggest(query, undefined, 3) });
    }).catch(() => { if (active) setFailure({ query, scope }); });
    return () => { active = false; };
  }, [query, scope, local]);

  const fresh = response?.query === query && response.scope === scope;
  const failed = failure?.query === query && failure.scope === scope && !fresh;
  return { ...(fresh ? response.data : empty), pending: Boolean(query.trim()) && !fresh && !failed, failed };
}
