import type { createSearch, Suggestion } from "./search";

type Engine = ReturnType<typeof createSearch>;
export type CatalogSearchInput =
  | { kind: "catalog"; documents: Parameters<typeof createSearch>[0]; rules: NonNullable<Parameters<typeof createSearch>[1]> }
  | { kind: "query"; id: number; query: string; slugs: string[] };

export type CatalogSearchOutput = {
  id: number;
  results: ReturnType<Engine["search"]>;
  suggestions: Suggestion[];
  alternatives: Suggestion[];
  unlisted: boolean;
};
