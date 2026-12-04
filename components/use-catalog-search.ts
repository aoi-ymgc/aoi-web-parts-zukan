import { useEffect, useMemo, useRef, useState } from "react";
import { catalogBySlug, legacySearchIntents, searchDocuments } from "../data/catalog-summary";
import { knownTypos } from "../data/dictionary";
import { normalize, readSearchConditions } from "../data/search-query";
import { lookupSuggestionGroup } from "../data/search-suggestion-groups";
import type { createSearch, Suggestion } from "../data/search";
import { runCatalogSearch, type CatalogSearchInput, type CatalogSearchOutput } from "../data/search-session";

const empty: Omit<CatalogSearchOutput, "id"> = { results: [], suggestions: [], alternatives: [], combination: undefined };

function initialSuggestions(input: string, scope: ReadonlySet<string>): Suggestion[] {
  const key = normalize(input.slice(0, 160));
  const query = Object.hasOwn(knownTypos, key) ? knownTypos[key] : key;
  const options = lookupSuggestionGroup(query, true, true);
  if (!options || searchDocuments.some(({ name, nameJa, slug }) =>
    [name, nameJa, slug].some((value) => normalize(value) === query))) return [];
  const { noJavaScript } = readSearchConditions(query);
  const seen = new Set<string>();
  const labels = new Set<string>();
  return options.flatMap(([label, slug]) => {
    const part = catalogBySlug.get(slug);
    const labelKey = normalize(label);
    if (!part || !scope.has(slug) || (noJavaScript && part.javascriptRequired) || seen.has(slug) || labels.has(labelKey)) return [];
    seen.add(slug);
    labels.add(labelKey);
    return [{ label, slug, name: part.nameJa, technique: part.name }];
  }).slice(0, 7);
}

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
      receive(runCatalogSearch(engine, id, query, scope));
    }).catch(() => { if (active) setFailure({ query, scope }); });
    return () => { active = false; };
  }, [query, scope, local]);

  const fresh = response?.query === query && response.scope === scope;
  const failed = failure?.query === query && failure.scope === scope && !fresh;
  const early = useMemo(() => initialSuggestions(query, scope), [query, scope]);
  return { ...(fresh ? response.data : empty), ...(!fresh && !failed && { suggestions: early }),
    pending: Boolean(query.trim()) && !fresh && !failed, failed };
}
