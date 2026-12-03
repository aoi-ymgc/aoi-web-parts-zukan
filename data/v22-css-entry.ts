import { aliases, cssRef, type Entry, type Topic } from "./schema.ts";

export type CssExample = [
  id: string,
  name: string,
  nameJa: string,
  phrases: string,
  description: string,
  html: string,
  css: string,
  example: string,
  change: string,
  caution: string,
  options?: {
    level?: Entry["level"];
    topics?: Topic[];
    reference?: string;
    related?: string[];
    comparison?: string;
  },
];

export function cssEntry([
  id, name, nameJa, phrases, description, html, css, example, change, caution, options = {},
]: CssExample): Entry {
  const { level = "中級", topics = [], reference = "Reference/Properties/" + name, related, comparison } = options;
  const common = {
    slug: "css-" + id,
    name, nameJa, description, aliases: aliases(phrases), example, change, caution, level,
    topics: ["CSS" as const, ...topics],
    reference: reference.startsWith("https:") ? reference : cssRef + reference,
    related,
  };
  if (!html) {
    return { ...common, kind: "concept", snippet: css, language: "CSS", expected: description };
  }
  return { ...common, kind: "sample", code: { html, css }, expected: description, comparison };
}
