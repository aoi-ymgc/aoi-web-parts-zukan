import { suggestionGroups } from "./search-phrases.ts";
import { practicalSuggestionFamilies } from "./search-suggestion-intents.ts";
import { additionalSuggestionGroups } from "./search-suggestions-v25.ts";
import { normalize } from "./search-query.ts";

export const upgradedSuggestionGroups = [...additionalSuggestionGroups, ...practicalSuggestionFamilies]
  .map(({ stems, options }) => ({ stems: stems.map(normalize), options }));

const originalGroups = suggestionGroups.map(({ stems, options }) => ({ stems: stems.map(normalize), options }));

export function lookupSuggestionGroup(query: string, useProfiles: boolean, expanded: boolean) {
  if (!query) return undefined;
  const equivalentStem = expanded ? query.replace(/^(?:だた|でーだ)(?=属|せっと)/u, "でーた") : query;
  const asciiOnly = /^[a-z0-9_.:<>@-]+$/u.test(equivalentStem);
  const matchesGroup = (oneCharacter: boolean) => ({ stems }: { stems: readonly string[] }) => stems.some((key) =>
    key === equivalentStem ||
    ((oneCharacter || equivalentStem.length >= 2) && key.startsWith(equivalentStem) &&
      (!asciiOnly || /^[a-z0-9_.:<>@-]+$/u.test(key))) ||
    (useProfiles && key.length >= 2 && equivalentStem.startsWith(key) &&
      (expanded ? /^(?:を|の|で|が|に|す|する|すると|したら|して|した|したい)$/u : /^(?:を|す|する|した|したい)$/u).test(equivalentStem.slice(key.length))));
  const targeted = expanded && !/^(?:文字|文章|てきすと)を$/u.test(query) ? upgradedSuggestionGroups.filter(matchesGroup(true)) : [];
  const original = originalGroups.filter(matchesGroup(expanded));
  const exact = ({ stems }: { stems: readonly string[] }) => stems.includes(equivalentStem);
  const groups = targeted.some(exact) ? targeted.filter(exact) : original.some(exact) ? original.filter(exact)
    : targeted.length ? targeted : original;
  return groups.length === 1 ? groups[0].options : undefined;
}
