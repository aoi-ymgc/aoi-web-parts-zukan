export type SearchEvidence = {
  phrases?: string[];
  context?: string[];
  detail?: string[];
  result?: string;
  limitations?: string;
  related?: string[];
  facets?: Partial<Record<FacetRole, string[]>>;
  contrasts?: string[];
} & (
  | { kind: "interface" | "recipe"; interaction?: string }
  | { kind: "reference"; operation?: string }
  | { kind: "troubleshooting"; symptom: string; operation?: string }
);

export const facetRoles = ["target", "action", "appearance", "position", "condition", "state", "symptom",
  "trigger", "result", "technology", "purpose"] as const;
export type FacetRole = typeof facetRoles[number];
