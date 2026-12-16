import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { catalogBySlug, legacySearchIntents, searchDocuments } from "../data/catalog-summary";
import { knownTypos } from "../data/dictionary";
import { normalize, readSearchConditions } from "../data/search-query";
import { lookupSuggestionGroup } from "../data/search-suggestion-groups";
import type { createSearch, Suggestion } from "../data/search";
import { runCatalogSearch, type CatalogSearchInput, type CatalogSearchOutput } from "../data/search-session";

const empty: Omit<CatalogSearchOutput, "id"> = { results: [], suggestions: [], alternatives: [], combination: undefined };

// Measured desktop cold worker init+query is ~1.0-1.1s and warm query is ~20-135ms.
// Allow generous headroom for slower mobile CPUs/networks before switching once to main-thread fallback.
const WORKER_COLD_TIMEOUT_MS = 6000;
const WORKER_WARM_TIMEOUT_MS = 3000;
const FALLBACK_TIMEOUT_MS = 6000;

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
  const workerReady = useRef(false);
  const fallback = useRef<ReturnType<typeof createSearch> | undefined>(undefined);
  const serial = useRef(0);
  const [local, setLocal] = useState(false);
  const [workerEpoch, setWorkerEpoch] = useState(0);
  const [failure, setFailure] = useState<{ query: string; scope: ReadonlySet<string> }>();
  const [response, setResponse] = useState<{
    query: string; scope: ReadonlySet<string>; data: CatalogSearchOutput;
  }>();

  const fallBackToMainThread = useCallback(() => {
    worker.current?.terminate();
    worker.current = undefined;
    workerReady.current = false;
    setLocal(true);
  }, []);

  const retry = useCallback(() => {
    setFailure(undefined);
    setLocal(false);
    setWorkerEpoch((epoch) => epoch + 1);
  }, []);

  useEffect(() => {
    let instance: Worker | undefined;
    const handleWorkerError = () => {
      instance?.terminate();
      if (worker.current === instance) worker.current = undefined;
      workerReady.current = false;
      setLocal(true);
    };
    try {
      instance = new Worker(new URL("../workers/catalog-search.ts", import.meta.url), { type: "module" });
      instance.addEventListener("error", handleWorkerError);
      instance.addEventListener("messageerror", handleWorkerError);
      instance.postMessage({ kind: "catalog", documents: searchDocuments, rules: legacySearchIntents } satisfies CatalogSearchInput);
      worker.current = instance;
    } catch {
      handleWorkerError();
    }
    return () => {
      instance?.terminate();
      if (worker.current === instance) worker.current = undefined;
      workerReady.current = false;
    };
  }, [workerEpoch]);

  useEffect(() => {
    if (!query.trim()) return;
    const id = ++serial.current;
    let active = true;
    const receive = (data: CatalogSearchOutput) => {
      if (!active || data.id !== id) return;
      setFailure(undefined);
      setResponse({ query, scope, data });
    };
    const instance = worker.current;
    if (instance && !local) {
      const timeoutMs = workerReady.current ? WORKER_WARM_TIMEOUT_MS : WORKER_COLD_TIMEOUT_MS;
      const timer = window.setTimeout(() => {
        if (!active) return;
        active = false;
        fallBackToMainThread();
      }, timeoutMs);
      const message = (event: MessageEvent<CatalogSearchOutput>) => {
        if (!active) return;
        workerReady.current = true;
        if (event.data?.id !== id) return;
        window.clearTimeout(timer);
        receive(event.data);
      };
      instance.addEventListener("message", message);
      try {
        instance.postMessage({ kind: "query", id, query, slugs: [...scope] } satisfies CatalogSearchInput);
      } catch {
        window.clearTimeout(timer);
        active = false;
        const fallbackNow = window.setTimeout(fallBackToMainThread, 0);
        return () => {
          window.clearTimeout(fallbackNow);
          instance.removeEventListener("message", message);
        };
      }
      return () => {
        active = false;
        window.clearTimeout(timer);
        instance.removeEventListener("message", message);
      };
    }

    const fallbackTimer = window.setTimeout(() => {
      if (!active) return;
      active = false;
      setFailure({ query, scope });
    }, FALLBACK_TIMEOUT_MS);

    void import("../data/search").then(({ createSearch }) => {
      if (!active) return;
      window.clearTimeout(fallbackTimer);
      const engine = fallback.current ??= createSearch(searchDocuments, legacySearchIntents);
      receive(runCatalogSearch(engine, id, query, scope));
    }).catch(() => {
      if (!active) return;
      window.clearTimeout(fallbackTimer);
      setFailure({ query, scope });
    });
    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, [query, scope, local, workerEpoch, fallBackToMainThread]);

  const fresh = response?.query === query && response.scope === scope;
  const failed = failure?.query === query && failure.scope === scope && !fresh;
  const early = useMemo(() => initialSuggestions(query, scope), [query, scope]);
  return { ...(fresh ? response.data : empty), ...(!fresh && !failed && { suggestions: early }),
    pending: Boolean(query.trim()) && !fresh && !failed, failed, retry };
}
