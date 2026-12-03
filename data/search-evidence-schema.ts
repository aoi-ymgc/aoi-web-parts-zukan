export type SearchEvidence = {
  phrases?: string[];
  context?: string[];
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

export type FacetRole = "target" | "action" | "appearance" | "position" | "condition" | "state" | "symptom";
