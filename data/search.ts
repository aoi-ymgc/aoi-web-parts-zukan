import { intentGroups, preferredSuggestions } from "./dictionary.ts";
import { semanticRoutes } from "./semantic-routes.ts";

type Document = {
  slug: string;
  name: string;
  nameJa: string;
  description: string;
  topics: readonly string[];
  aliases: readonly string[];
};
type Rule = { phrases: readonly string[]; slugs: readonly string[] };
type Hit = { slug: string; reason: string; score: number };
export type Suggestion = { label: string; slug: string; name: string };
type Evidence = { id: number; reason: string; score: number };

export const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase("ja-JP")
  .replace(/[ァ-ヶ]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 96))
  .replace(/[‐‑‒–—−]/g, "-").replace(/\s+/gu, " ").trim();

const ignore = new Set(["する", "したい", "とき", "もの", "やつ", "なる", "こと", "できる", "ほしい", "したら", "使う", "たい", "ある", "よう", "ない", "える"]);
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("ja", { granularity: "word" }) : undefined;
const dictionary = Object.entries(intentGroups).map(([id, words]) => [id, words.map(normalize)] as const);

function grams(value: string) {
  const result = new Set<string>();
  for (const sequence of value.match(/[\p{L}\p{N}]+/gu) ?? []) {
    const letters = [...sequence];
    for (let index = 1; index < letters.length; index++) result.add(letters[index - 1] + letters[index]);
  }
  return result;
}

function signals(text: string) {
  return dictionary.filter(([id, words]) => words.some((word) => {
    if (id === "show" && word === "表示") return /(?<!非)表示/.test(text);
    if (/^[a-z]+$/.test(word)) return text.split(/[^a-z]+/).includes(word);
    return text.includes(word);
  })).map(([id]) => id);
}

function keywords(text: string) {
  const segments = segmenter
    ? Array.from(segmenter.segment(text)).filter((item) => item.isWordLike).map((item) => item.segment)
    : text.split(/\s+/u);
  return [...new Set(segments.filter((word) => word.length >= 2 && !ignore.has(word)))];
}

// Bounded Damerau-Levenshtein for short technical names and aliases.
function typoDistance(query: string, word: string) {
  const limit = query.length >= 12 ? 2 : 1;
  if (Math.abs(query.length - word.length) > limit) return Infinity;
  let previous = Array.from({ length: word.length + 1 }, (_, index) => index);
  let earlier = previous;
  for (let row = 1; row <= query.length; row++) {
    const current = [row];
    for (let column = 1; column <= word.length; column++) {
      current[column] = Math.min(previous[column] + 1, current[column - 1] + 1,
        previous[column - 1] + Number(query[row - 1] !== word[column - 1]));
      if (row > 1 && column > 1 && query[row - 1] === word[column - 2] && query[row - 2] === word[column - 1]) {
        current[column] = Math.min(current[column], earlier[column - 2] + 1);
      }
    }
    if (Math.min(...current) > limit) return Infinity;
    earlier = previous;
    previous = current;
  }
  return previous[word.length] <= limit ? previous[word.length] : Infinity;
}

export function createSearch(documents: readonly Document[], rules: readonly Rule[] = []) {
  const ids = new Map(documents.map((doc, index) => [doc.slug, index]));
  const semantic = semanticRoutes.flatMap(([slug, reason, fields]) => {
    const id = ids.get(slug);
    return id === undefined ? [] : [{ id, reason, cues: fields.map((pattern) => new RegExp(normalize(pattern), "u")) }];
  });
  const exact = new Map<string, Evidence[]>();
  const prefix = new Map<string, Evidence[]>();
  const ngrams = new Map<string, Set<number>>();
  const intents = new Map<string, Set<number>>();
  const rulesByPhrase = new Map<string, number[]>();
  const typoBuckets = new Map<number, Set<string>>();
  const rows = documents.map((doc) => {
    const names = [doc.name, doc.nameJa, doc.slug];
    const fields = [...names, ...doc.aliases].filter(Boolean);
    const text = normalize([...fields, doc.description].join(" "));
    return { doc, names, fields, text, meanings: new Set(signals(text)), terms: new Set(keywords(text)) };
  });

  function addEvidence(index: Map<string, Evidence[]>, key: string, hit: Evidence) {
    const list = index.get(key);
    if (list) list.push(hit);
    else index.set(key, [hit]);
  }

  function addPosting(index: Map<string, Set<number>>, key: string, id: number) {
    const list = index.get(key);
    if (list) list.add(id);
    else index.set(key, new Set([id]));
  }

  rows.forEach((row, id) => {
    const words = new Set<string>();
    row.fields.forEach((raw, offset) => {
      const word = normalize(raw);
      const score = offset < row.names.length ? 170 : 126;
      if (!word || words.has(word)) return;
      words.add(word);
      const hit = { id, score, reason: raw };
      addEvidence(exact, word, hit);
      if (word.length >= 3 && word.length <= 36 && (offset < row.names.length || !word.includes(" "))) {
        if (!typoBuckets.has(word.length)) typoBuckets.set(word.length, new Set());
        typoBuckets.get(word.length)?.add(word);
      }
      if (word.length >= 2) {
        for (const key of new Set([word[0], word.slice(0, 2), word.slice(0, 3)])) {
          addEvidence(prefix, key, { id, reason: raw, score: score / 2 });
        }
      }
    });
    grams(row.text).forEach((gram) => addPosting(ngrams, gram, id));
    row.meanings.forEach((intent) => addPosting(intents, intent, id));
  });

  for (const [phrase, slug] of preferredSuggestions) {
    const id = ids.get(slug);
    if (id !== undefined) addEvidence(exact, normalize(phrase), { id, score: 126, reason: phrase });
  }

  for (const rule of rules) {
    const group = rule.slugs.flatMap((slug) => ids.has(slug) ? [ids.get(slug)!] : []);
    for (const phrase of rule.phrases) {
      const key = normalize(phrase);
      rulesByPhrase.set(key, [...new Set([...(rulesByPhrase.get(key) ?? []), ...group])]);
    }
  }

  const suggestions = [
    ...preferredSuggestions,
    ...rows.flatMap(({ doc }) => [doc.nameJa, ...doc.aliases, doc.name].map((label) => [label, doc.slug] as const)),
  ].flatMap(([label, slug]) => {
    const id = ids.get(slug);
    if (id === undefined || !label) return [];
    return [{ label, slug, name: rows[id].doc.nameJa, key: normalize(label) }];
  });
  const suggestionPrefixes = new Map<string, typeof suggestions>();
  for (const option of suggestions) {
    for (const key of new Set([option.key[0], option.key.slice(0, 2), option.key.slice(0, 3)])) {
      const options = suggestionPrefixes.get(key);
      if (options) options.push(option);
      else suggestionPrefixes.set(key, [option]);
    }
  }

  function search(input: string, allowed?: ReadonlySet<string>, limit = 96): Hit[] {
    const query = normalize(input).slice(0, 160);
    if (!query) return [];
    const hits = new Map<number, Evidence>();
    const admitted = (id: number) => !allowed || allowed.has(rows[id].doc.slug);
    const offer = (id: number, score: number, reason: string) => {
      if (admitted(id) && score > (hits.get(id)?.score ?? 0)) hits.set(id, { id, score, reason });
    };
    for (const hit of exact.get(query) ?? []) offer(hit.id, hit.score, "名称・別名「" + hit.reason + "」と一致");
    for (const hit of prefix.get(query.slice(0, 3)) ?? []) {
      if (normalize(hit.reason).startsWith(query)) offer(hit.id, hit.score + Math.min(query.length, 14), "「" + hit.reason + "」の先頭と一致");
    }
    for (const [phrase, group] of rulesByPhrase) {
      if (query === phrase || (phrase.length >= 4 && query.includes(phrase))) {
        group.forEach((id, index) => offer(id, (query === phrase ? 118 : 64) - index * 4, "目的の表現「" + phrase + "」に対応"));
      }
    }
    if (query.length >= 4) {
      for (const route of semantic) {
        if (route.cues.every((cue) => cue.test(query))) {
          offer(route.id, route.cues.length >= 3 ? 114 : 108, "目的の手がかりが一致：「" + route.reason + "」");
        }
      }
    }
    if (query.length >= 2) {
      const queryGrams = grams(query);
      const terms = keywords(query);
      const queryIntents = signals(query);
      const candidates = new Map<number, number>();
      for (const gram of queryGrams) {
        for (const id of ngrams.get(gram) ?? []) candidates.set(id, (candidates.get(id) ?? 0) + 1);
      }
      for (const intent of queryIntents) {
        for (const id of intents.get(intent) ?? []) if (!candidates.has(id)) candidates.set(id, 0);
      }
      for (const [id, count] of candidates) {
        if (!admitted(id) || (hits.get(id)?.score ?? 0) >= 118) continue;
        const row = rows[id];
        const matchingTerms = terms.filter((word) => row.terms.has(word) || row.text.includes(word));
        const coverage = count / Math.max(1, queryGrams.size);
        const meaningCount = queryIntents.filter((intent) => row.meanings.has(intent)).length;
        const intentConflict = Number(queryIntents.includes("broken") && !row.doc.topics.includes("エラー・トラブル解決"));
        const contains = row.fields.find((field) => normalize(field).includes(query));
        const wordMatch = matchingTerms.length >= 2 && matchingTerms.length === terms.length;
        if (contains) offer(id, 74 + Math.min(18, query.length) - intentConflict * 12, "「" + contains + "」の一部と一致");
        if (wordMatch) offer(id, 55 + 8 * meaningCount + 14 * coverage - 12 * intentConflict, "「" + matchingTerms.join("」「") + "」が一致");
        if (meaningCount >= 2 && (coverage >= 0.16 || meaningCount === queryIntents.length)) {
          const score = 28 + 14 * meaningCount + 27 * coverage - (queryIntents.length - meaningCount) * 9 - 16 * intentConflict;
          offer(id, Math.min(107, score), "操作や目的が近い候補");
        }
        if (coverage >= 0.62 && count >= 3) offer(id, 42 + 35 * coverage + 4 * meaningCount - 12 * intentConflict, "似ている言い回し");
      }
    }
    if (query.length >= 3 && query.length <= 36 && (query.length <= 14 || !query.includes(" ")) &&
      ![...hits.values()].some((hit) => hit.score >= 118)) {
      const delta = query.length >= 12 ? 2 : 1;
      const lexicon = new Set<string>();
      for (let length = query.length - delta; length <= query.length + delta; length++) {
        for (const word of typoBuckets.get(length) ?? []) lexicon.add(word);
      }
      for (const word of lexicon) {
        if (word[0] !== query[0] && word.slice(-2) !== query.slice(-2)) continue;
        const distance = typoDistance(query, word);
        if (!Number.isFinite(distance)) continue;
        for (const hit of exact.get(word) ?? []) offer(hit.id, 107 - distance * 9 + (hit.score === 170 ? 4 : 0), "「" + hit.reason + "」に近い表記");
      }
    }
    const ordered = [...hits.values()].sort((left, right) => right.score - left.score || left.id - right.id);
    const threshold = Math.min(76, Math.max(47, (ordered[0]?.score ?? 0) * 0.48));
    return ordered.filter((hit) => hit.score >= threshold).slice(0, limit)
      .map(({ id, score, reason }) => ({ slug: rows[id].doc.slug, score, reason }));
  }

  function suggest(input: string, allowed?: ReadonlySet<string>, limit = 6): Suggestion[] {
    const query = normalize(input).slice(0, 160);
    if (!query) return [];
    const collected = new Map<string, Suggestion>();
    for (const option of suggestionPrefixes.get(query.slice(0, 3)) ?? []) {
      if (option.key.startsWith(query) && (!allowed || allowed.has(option.slug))) {
        if (!collected.has(option.key)) collected.set(option.key, option);
        if (collected.size === limit) break;
      }
    }
    if (query.length >= 2) {
      for (const [label, slug] of preferredSuggestions) {
        if (collected.size >= limit) break;
        const key = normalize(label);
        const id = ids.get(slug);
        if (id !== undefined && key.includes(query) && !collected.has(key) && (!allowed || allowed.has(slug))) {
          collected.set(key, { label, slug, name: rows[id].doc.nameJa });
        }
      }
    }
    if (collected.size < limit && query.length >= 2) {
      for (const hit of search(query, allowed, limit)) {
        const doc = rows[ids.get(hit.slug)!].doc;
        if (![...collected.values()].some((option) => option.slug === doc.slug)) {
          collected.set(normalize(doc.nameJa), { label: doc.nameJa, slug: doc.slug, name: doc.name });
        }
        if (collected.size === limit) break;
      }
    }
    return [...collected.values()];
  }
  return { search, suggest };
}
