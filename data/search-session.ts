import type { createSearch, Suggestion } from "./search";
import type { SearchRestriction } from "./search-restrictions";

type Engine = ReturnType<typeof createSearch>;
export type CatalogSearchInput =
  | { kind: "catalog"; documents: Parameters<typeof createSearch>[0]; rules: NonNullable<Parameters<typeof createSearch>[1]> }
  | { kind: "query"; id: number; query: string; slugs: string[] };

export type CatalogSearchOutput = {
  id: number;
  results: ReturnType<Engine["search"]>;
  suggestions: Suggestion[];
  alternatives: Suggestion[];
  restriction?: SearchRestriction;
  combination: ReturnType<Engine["combination"]>;
};

export function runCatalogSearch(engine: Engine, id: number, query: string, scope: ReadonlySet<string>): CatalogSearchOutput {
  const restriction = engine.restriction(query);
  if (restriction) return { id, results: [], suggestions: [], alternatives: [], restriction, combination: undefined };
  const results = engine.search(query, scope);
  return {
    id, results, suggestions: engine.suggest(query, scope, undefined, results),
    alternatives: results.length ? [] : engine.suggest(query, undefined, 3),
    combination: engine.combination(query, scope),
  };
}
