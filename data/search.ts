import evidenceRows from "./search-runtime.generated.json" with { type: "json" };
import { compileFacetRanking, createSupplementaryRanking, type RankMode, type SupplementaryEvidence } from "./search-ranking.ts";
import { intentGroups, knownTypos, preferredSuggestions } from "./dictionary.ts";
import { semanticRoutes } from "./semantic-routes.ts";
import { createLexicalSearch } from "./search-lexical.ts";
import { beginnerPhrases, suggestionGroups } from "./search-phrases.ts";
import { practiceSearchPhrases } from "./search-practice-phrases.ts";
import { compileSearchProfiles } from "./search-profiles.ts";
import { normalize, readSearchConditions } from "./search-query.ts";
import { additionalSuggestionGroups } from "./search-suggestions-v25.ts";
import { findSearchCombination } from "./search-combinations.ts";

export { normalize, readSearchConditions };

type Document = {
  slug: string;
  name: string;
  nameJa: string;
  description: string;
  topics: readonly string[];
  aliases: readonly string[];
  javascriptRequired?: boolean;
};
type Rule = { phrases: readonly string[]; slugs: readonly string[] };
type Hit = { slug: string; reason: string; score: number; relevance?: "direct" | "near" | "foundation" | "partial" };
export type Suggestion = { label: string; slug: string; name: string; technique: string };
type Evidence = { id: number; reason: string; score: number };
type Ranking = "corrected" | "lexical" | "hybrid" | "expanded" | "profile" | "combined" | "dictionary" | "contextual" | RankMode;
const articleEvidence: SupplementaryEvidence = evidenceRows as SupplementaryEvidence;
export const editorialSearchPhrases = [
  ...Object.values(articleEvidence).flatMap((entry) => entry?.phrases ?? []),
  ...additionalSuggestionGroups.flatMap(({ options }) => options.map(([label]) => label)),
];

// NFKC expands the ellipsis to three dots. Preserve its literal meaning in a cue.
export const compileSearchCue = (pattern: string) =>
  new RegExp(normalize(pattern.replaceAll("…", "\\.\\.\\.")), "u");

const ignore = new Set(["する", "したい", "とき", "もの", "やつ", "なる", "こと", "できる", "ほしい", "したら", "使う", "たい", "ある", "よう", "ない", "える", "どの", "この", "その", "ため"]);
const meaningfulCharacters = new Set("幅色親子行列値枠欄縦横丸秒数字画像");
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("ja", { granularity: "word" }) : undefined;
const dictionary = Object.entries(intentGroups).map(([id, words]) => [id, words.map((word) => {
  const key = normalize(word);
  return { key, english: /^[a-z]+$/.test(key) };
})] as const);

function grams(value: string) {
  const result = new Set<string>();
  for (const sequence of value.match(/[\p{L}\p{N}]+/gu) ?? []) {
    const letters = [...sequence];
    for (let index = 1; index < letters.length; index++) result.add(letters[index - 1] + letters[index]);
  }
  return result;
}

function signals(text: string) {
  const englishWords = new Set(text.split(/[^a-z]+/));
  return dictionary.filter(([id, words]) => words.some(({ key, english }) => {
    if (id === "show" && key === "表示") return /(?<!非)表示/.test(text);
    if (english) return englishWords.has(key);
    return text.includes(key);
  })).map(([id]) => id);
}

function keywords(text: string, keepScript = false) {
  const segments = segmenter
    ? Array.from(segmenter.segment(text)).filter((item) => item.isWordLike).map((item) => item.segment)
    : text.split(/\s+/u);
  const words = keepScript ? segments.map(normalize).filter((word) => word !== "作る" && word !== "つくる") : segments;
  return [...new Set(words.filter((word) => (word.length >= 2 || meaningfulCharacters.has(word)) && !ignore.has(word)))];
}

// Technical fragments are used as lookup keys. Pasted text is never evaluated.
function codeKeys(text: string) {
  const keys = new Set<string>();
  const declaration = /^([a-z][a-z-]+):\s*([a-z0-9][a-z0-9.% -]*?)\s*;?$/u.exec(text);
  if (declaration) keys.add(declaration[1] + ": " + declaration[2]);
  for (const match of text.matchAll(/(?:^|[\s;{])([a-z][a-z-]+)\s*:\s*([^;{}\n]{1,64})(?=[;}]|$)/gu)) {
    keys.add(match[1] + ": " + match[2].trim());
    keys.add(match[1]);
  }
  for (const match of text.matchAll(/(?:^|[\s=.(])([a-z_$][a-z0-9_$]*)\s*\(/gu)) keys.add(match[1]);
  for (const match of text.matchAll(/<([a-z][a-z0-9-]*)[\s>/]/gu)) keys.add("<" + match[1] + ">");
  for (const match of text.matchAll(/(?:^|[\s;{}])(@[a-z][a-z-]*)\b/gu)) keys.add(match[1]);
  return keys;
}

export const codeAliases = [
  ["display: flex", "css-flex-row"],
  ["display: grid", "css-grid-columns"],
  ["optional chaining", "js-optional-chain"],
  ["box-sizing: border-box", "css-border-box"],
  ["Event.preventDefault()", "js-event-prevent-default"],
  ["preventDefault", "js-event-prevent-default"],
  ["classlist.toggle", "js-class-toggle"],
] as const;

const unsupportedSubject = /^(python|pandas|django|flask|postgresql|mysql|sqlite|excel|vba|kotlin|rust|swift|fortran|godot|unity|unreal engine|c\+\+|c#)(?=$|[\s\p{Script=Han}\p{Script=Hiragana}])/u;
const webSubject = /(?:^|[^a-z])(?:javascript|js|css|html|svg|jquery|sass|scss|wordpress)(?![a-z])/u;

export function readUnsupportedSubject(query: string) {
  const key = normalize(query.slice(0, 160));
  return !webSubject.test(key) && unsupportedSubject.test(key);
}

const navigationIntent = /(?:右|左)クリック|こんてきすと|詳細メニュー/u;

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

export const extraSearchPhrases = [
  ...beginnerPhrases.flatMap(([, phrases]) => phrases),
  ...suggestionGroups.flatMap((group) => group.options.map(([label]) => label)),
  ...practiceSearchPhrases.flatMap(([, phrases]) => phrases),
];

export function createSearch(documents: readonly Document[], rules: readonly Rule[] = [], ranking: Ranking = "contextual") {
  const rankMode = ranking === "fielded" || ranking === "intent" || ranking === "fusion" || ranking === "semantic" ? ranking : undefined;
  const contextual = ranking === "contextual";
  const v25 = contextual || Boolean(rankMode);
  const expanded = ranking === "expanded" || ranking === "combined" || ranking === "dictionary" || v25;
  const useProfiles = ranking === "profile" || ranking === "combined" || ranking === "dictionary" || v25;
  const additions = new Map<string, readonly string[]>(expanded ? practiceSearchPhrases : []);
  for (const [slug, phrases] of beginnerPhrases) additions.set(slug, [...phrases, ...(additions.get(slug) ?? [])]);
  const indexedContext = contextual || ranking === "dictionary";
  const rowsWithAliases = documents.map((doc) => ({
    ...doc, description: indexedContext ? [doc.description, ...(articleEvidence[doc.slug]?.context ?? [])].join(" ") : doc.description,
    aliases: [...doc.aliases, ...(additions.get(doc.slug) ?? []),
      ...(indexedContext ? articleEvidence[doc.slug]?.phrases ?? [] : [])],
  }));
  const rankFacets = contextual ? compileFacetRanking(documents, articleEvidence) : undefined;
  const supplementary = rankMode && createSupplementaryRanking(rowsWithAliases, articleEvidence);
  const lexical = ranking === "corrected" ? undefined : createLexicalSearch(rowsWithAliases, normalize);
  const ids = new Map(documents.map((doc, index) => [doc.slug, index]));
  const profiles = useProfiles ? compileSearchProfiles(compileSearchCue).flatMap((profile) => {
    const id = ids.get(profile.slug);
    return id === undefined ? [] : [{ ...profile, id }];
  }) : [];
  const semantic = semanticRoutes.flatMap(([slug, reason, fields]) => {
    const id = ids.get(slug);
    return id === undefined ? [] : [{ id, reason, cues: fields.map(compileSearchCue) }];
  });
  const codeIndex = new Map<string, Evidence[]>();
  const exact = new Map<string, Evidence[]>();
  const prefix = new Map<string, Evidence[]>();
  const ngrams = new Map<string, Set<number>>();
  const termIndex = new Map<string, Set<number>>();
  const intents = new Map<string, Set<number>>();
  const rulesByPhrase = new Map<string, number[]>();
  const typoBuckets = new Map<number, Set<string>>();
  const rows = rowsWithAliases.map((doc, id) => {
    const names = [doc.name, doc.nameJa, doc.slug];
    const fields = [...names, ...doc.aliases].filter(Boolean);
    const rawText = [...fields, doc.description].join(" ");
    const text = normalize(rawText);
    const primary = contextual ? new Set(keywords([...fields, documents[id].description].join(" "), true)) : undefined;
    return { doc, names, fields, normalizedFields: fields.map(normalize), text, primary, meanings: new Set(signals(text)),
      terms: new Set(keywords(contextual ? rawText : text, contextual)) };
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

  function registerTechnicalName(key: string, hit: Evidence) {
    addEvidence(exact, key, hit);
    addEvidence(codeIndex, key, hit);
    if (!typoBuckets.has(key.length)) typoBuckets.set(key.length, new Set());
    typoBuckets.get(key.length)?.add(key);
  }

  rows.forEach((row, id) => {
    const words = new Set<string>();
    row.fields.forEach((raw, offset) => {
      const word = row.normalizedFields[offset];
      const score = offset < row.names.length ? 170 : 126;
      if (!word || words.has(word)) return;
      words.add(word);
      const hit = { id, score, reason: raw };
      if (offset < row.names.length) {
        const tag = /^<([a-z][a-z\d-]{3,})>$/u.exec(word);
        if (tag) {
          registerTechnicalName(tag[1], { id, score: 137, reason: raw });
        }
        const property = /^([a-z][a-z-]{4,}): +[a-z]/u.exec(word);
        if (property) registerTechnicalName(property[1], { id, score: 124, reason: property[1] });
        const api = /^[a-z][a-z0-9_]*[.]([a-z][a-z0-9_]{4,})$/u.exec(word);
        if (api) registerTechnicalName(api[1], { id, score: 137, reason: raw });
        for (const method of raw.matchAll(/\b([a-z][a-z\d]{2,})\(\)/gi)) {
          const key = normalize(method[1]);
          registerTechnicalName(key, { id, reason: method[1], score: 137 });
        }
      }
      addEvidence(exact, word, hit);
      if (offset < row.names.length) {
        for (const key of codeKeys(word)) {
          if (key === word || key.startsWith("<")) addEvidence(codeIndex, key, hit);
        }
        if (/^[a-z][a-z0-9-]+$/u.test(word)) addEvidence(codeIndex, word, hit);
      }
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
    row.terms.forEach((term) => addPosting(termIndex, term, id));
    row.meanings.forEach((intent) => addPosting(intents, intent, id));
  });

  if (rankMode) {
    for (const [id, { slug }] of documents.entries()) {
      for (const phrase of articleEvidence[slug]?.phrases ?? []) {
        addEvidence(exact, normalize(phrase), { id, score: 126, reason: phrase });
      }
    }
  }

  for (const [phrase, slug] of codeAliases) {
    const id = ids.get(slug);
    if (id === undefined) continue;
    const hit = { id, score: 139, reason: phrase };
    registerTechnicalName(normalize(phrase), hit);
  }
  for (const [phrase, slug] of preferredSuggestions) {
    const id = ids.get(slug);
    if (id !== undefined) addEvidence(exact, normalize(phrase), { id, score: 126, reason: phrase });
  }
  for (const { options } of [...suggestionGroups, ...(v25 ? additionalSuggestionGroups : [])]) {
    for (const [label, slug] of options) {
      const id = ids.get(slug);
      if (id !== undefined) addEvidence(exact, normalize(label), { id, score: 126, reason: label });
    }
  }

  for (const rule of rules) {
    const group = rule.slugs.flatMap((slug) => ids.has(slug) ? [ids.get(slug)!] : []);
    for (const phrase of rule.phrases) {
      const key = normalize(phrase);
      rulesByPhrase.set(key, [...new Set([...(rulesByPhrase.get(key) ?? []), ...group])]);
    }
  }

  const editorialPairs = new Set(preferredSuggestions.map(([label, slug]) => label + "\0" + slug));
  const suggestions = [
    ...preferredSuggestions,
    ...rows.flatMap(({ doc }) => [doc.nameJa, ...doc.aliases, ...(rankMode ? articleEvidence[doc.slug]?.phrases ?? [] : []), doc.name].map((label) => [label, doc.slug] as const)),
  ].flatMap(([label, slug]) => {
    const id = ids.get(slug);
    if (id === undefined || !label) return [];
    const formal = rows[id].names.includes(label);
    const editorial = editorialPairs.has(label + "\0" + slug);
    return [{ label, slug, key: normalize(label), formal, editorial }];
  });
  const suggestionPrefixes = new Map<string, typeof suggestions>();
  for (const option of suggestions) {
    for (const key of new Set([option.key[0], option.key.slice(0, 2), option.key.slice(0, 3)])) {
      const options = suggestionPrefixes.get(key);
      if (options) options.push(option);
      else suggestionPrefixes.set(key, [option]);
    }
  }

  function explicitlyUnlisted(query: string) {
    if (!v25) return false;
    const property = /(?:^|[^a-z])css\s*(?:の|で使う)\s*([a-z]+(?:-[a-z0-9]+)+)(?=$|[^a-z0-9-])/u.exec(query)?.[1];
    if (property && !exact.has(property) && !codeIndex.has(property)) return true;
    return /(?:^|[^a-z])(?:swiftui|deno deploy|jetpack compose|kotlin compose)(?![a-z])/u.test(query) &&
      !webSubject.test(query);
  }

  function isUnlisted(input: string) {
    const query = normalize(input.slice(0, 160));
    return readUnsupportedSubject(query) || explicitlyUnlisted(query);
  }

  function search(input: string, allowed?: ReadonlySet<string>, limit = 96): Hit[] {
    const inputKey = normalize(input.slice(0, 160));
    if (!inputKey || isUnlisted(inputKey)) return [];
    const query = Object.hasOwn(knownTypos, inputKey) ? knownTypos[inputKey] : inputKey;
    const hits = new Map<number, Evidence>();
    const { noJavaScript, conceal, stopScroll, smallScreen, largeScreen } = readSearchConditions(query);
    const technicalName = /^[a-z][a-z\d_-]+$/u.test(query);
    const combination = useProfiles ? findSearchCombination(query) : undefined;
    const issue = /効かない|動かない|反応しない|崩れ|壊れ|えらー|失敗/u.test(query);
    const admitted = (id: number) => (!allowed || allowed.has(rows[id].doc.slug)) &&
      (!noJavaScript || !rows[id].doc.javascriptRequired);
    const offer = (id: number, score: number, reason: string) => {
      if (admitted(id) && score > (hits.get(id)?.score ?? 0)) hits.set(id, { id, score, reason });
    };
    for (const hit of exact.get(inputKey) ?? []) offer(hit.id, hit.score, "名称・別名「" + hit.reason + "」と一致");
    if (query !== inputKey) {
      for (const hit of exact.get(query) ?? []) offer(hit.id, Math.min(hit.score, 126), "表記を補正：「" + query + "」");
    }
    if (/[(:<@]/u.test(query)) {
      for (const key of new Set([query, ...codeKeys(query)])) {
        for (const hit of codeIndex.get(key) ?? []) {
          const score = key.includes(": ") || key.startsWith("<") || key.startsWith("@") ? 141 : 132;
          offer(hit.id, score, "コードの名称「" + key + "」と一致");
        }
      }
    }
    for (const hit of prefix.get(query.slice(0, 3)) ?? []) {
      if (normalize(hit.reason).startsWith(query)) offer(hit.id, hit.score + Math.min(query.length, 14), "「" + hit.reason + "」の先頭と一致");
    }
    for (const [phrase, group] of rulesByPhrase) {
      if (query === phrase || (phrase.length >= 4 && query.includes(phrase))) {
        group.forEach((id, index) => offer(id, (query === phrase ? 118 : 64) - index * 4, "目的の表現「" + phrase + "」に対応"));
      }
    }
    if (query.length >= 4 && ranking !== "lexical") {
      for (const route of semantic) {
        if (route.cues.every((cue) => cue.test(query))) {
          const conflict = conceal && rows[route.id].meanings.has("show") && !rows[route.id].meanings.has("hide");
          if (!conflict && !(stopScroll && rows[route.id].doc.slug === "scroll-reveal")) {
            offer(route.id, route.cues.length >= 4 ? 115 : route.cues.length === 3 ? 111 : 102, route.reason);
          }
        }
      }
    }
    if (query.length >= 6) {
      for (const profile of profiles) {
        if (!admitted(profile.id) || profile.excludes?.test(query)) continue;
        const matched = profile.cues.filter(({ pattern }) => pattern.test(query));
        if (matched.length < 3 || !matched.some(({ facet }) => facet === "subject") ||
            !matched.some(({ facet }) => facet === "action" || facet === "symptom" || facet === "appearance")) continue;
        const conflict = conceal && rows[profile.id].meanings.has("show") && !rows[profile.id].meanings.has("hide");
        if (conflict) continue;
        const complete = matched.length === profile.cues.length;
        offer(profile.id, complete ? Math.min(117, 108 + matched.length * 2) : 101, profile.reason);
      }
      if (useProfiles && /すくろーる|読み進/u.test(query) && /ついて[く来]|追従/u.test(query) &&
          !/右下|左下|最初から|常に|上端|途中から|まで来|達し|消え|効かない/u.test(query)) {
        const fixed = ids.get("css-position-fixed");
        const sticky = ids.get("css-sticky");
        if (fixed !== undefined) offer(fixed, 106, "画面の同じ位置にずっと固定する場合");
        if (sticky !== undefined) offer(sticky, 105, "指定位置に達したあと、親の範囲内で貼り付く場合");
      }
      const recipe = combination?.recipe;
      if (v25 && combination && !recipe) {
        for (const [index, [slug, role]] of combination.steps.entries()) {
          const id = ids.get(slug);
          if (id !== undefined) offer(id, 123 - index / 10, "構成技術：" + role);
        }
      }
      const recipeId = recipe ? ids.get(recipe) : undefined;
      if (recipeId !== undefined) offer(recipeId, v25 ? 124 : 117, "複数の条件を一つの実装例で確認できます");
    }
    if (query.length >= 2 && ranking !== "lexical") {
      const queryGrams = grams(query);
      const terms = keywords(contextual && query === inputKey ? input.slice(0, 160) : query, contextual);
      const termWeight = new Map(terms.map((word) => {
        const frequency = termIndex.get(word)?.size;
        return [word, contextual && !frequency ? Math.min(4.5, Math.log1p(rows.length)) :
          Math.log1p(rows.length / (frequency ?? rows.length))];
      }));
      const hasUnindexedTerm = contextual && terms.some((word) => !termIndex.has(word));
      const availableWeight = [...termWeight.values()].reduce((sum, weight) => sum + weight, 0);
      const queryIntents = signals(query).filter((intent) => intent !== "show" || !conceal);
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
        if (row.doc.slug === "context-menu" && !navigationIntent.test(query) && !query.includes("context")) continue;
        const matchingTerms = terms.filter((word) => row.terms.has(word) || (word.length >= 3 && row.text.includes(word)));
        if (row.primary && !hits.has(id) && matchingTerms.length && !matchingTerms.some((word) => row.primary?.has(word))) continue;
        const coverage = count / Math.max(1, queryGrams.size);
        const meaningCount = queryIntents.filter((intent) => row.meanings.has(intent)).length;
        const intentConflict = Number(queryIntents.includes("broken") && !row.doc.topics.includes("エラー・トラブル解決")) +
          Number(conceal && row.meanings.has("show") && !row.meanings.has("hide"));
        const partialIndex = row.normalizedFields.findIndex((field) => field.includes(query));
        const contains = row.fields[partialIndex];
        const independentEvidence = !contextual || matchingTerms.length !== 2 || coverage >= 0.57 ||
          (!query.includes(matchingTerms.join("")) && !query.includes(matchingTerms[1] + matchingTerms[0]));
        const wordMatch = matchingTerms.length >= 2 && matchingTerms.length === terms.length && independentEvidence;
        const matchedWeight = matchingTerms.reduce((sum, word) => sum + (termWeight.get(word) ?? 0), 0);
        const termCoverage = matchedWeight / Math.max(1, availableWeight);
        if (matchingTerms.some((word) => word.length > 1) && matchingTerms.length >= 2 && independentEvidence &&
            (!hasUnindexedTerm || termCoverage >= 0.53) && matchedWeight >= 4.2 &&
            coverage >= (matchingTerms.length > 2 ? 0.23 : 0.32)) {
          const score = 43 + 36 * termCoverage + 15 * coverage - 10 * intentConflict;
          offer(id, score, "「" + matchingTerms.join("」「") + "」が一致");
        }
        if (contains) offer(id, 74 + Math.min(18, query.length) - intentConflict * 12, "「" + contains + "」の一部と一致");
        if (wordMatch) offer(id, 55 + 8 * meaningCount + 14 * coverage - 12 * intentConflict, "「" + matchingTerms.join("」「") + "」が一致");
        if (meaningCount >= 2 && (coverage >= 0.16 || meaningCount === queryIntents.length)) {
          const score = 28 + 14 * meaningCount + 27 * coverage - (queryIntents.length - meaningCount) * 9 - 16 * intentConflict;
          offer(id, Math.min(107, score), "操作や目的が近い候補");
        }
        if (!technicalName && coverage >= 0.62 && count >= 3) offer(id, 42 + 35 * coverage + 4 * meaningCount - 12 * intentConflict, "似ている言い回し");
      }
    }
    if (lexical && query.length >= 3 && /[\p{Script=Han}\p{Script=Hiragana}]/u.test(query)) {
      const lexicalResult = lexical.retrieve(query);
      for (const [id, hit] of lexicalResult.evidence) {
        if (!admitted(id) || (hits.get(id)?.score ?? 0) >= 118) continue;
        const ratio = hit.raw / Math.max(1, lexicalResult.available);
        const literal = hit.wordMatches >= 2 || (hit.wordMatches === 1 && hit.trigrams >= 2);
        const connected = hit.strong >= 3 || (hit.strong >= 2 && hit.trigrams >= 2 && ratio >= .34);
        const fragment = hit.trigrams >= 3 && ratio >= .57;
        const short = lexicalResult.wordCount <= 1 && hit.wordMatches === 1 && ratio >= .64;
        if (ratio < .25 || !(literal || connected || fragment || short)) continue;
        const row = rows[id];
        if (contextual && hit.strong === 0 && (hits.get(id)?.score ?? 0) < 96) continue;
        if (row.primary && !hits.has(id) && !hit.text.some((word) => row.primary?.has(word)) &&
            (hit.trigrams < 3 || hit.strong < 2)) continue;
        const subjectMatch = row.meanings.has("hide") && conceal;
        const conditionMatch = (smallScreen || largeScreen) && row.doc.topics.includes("レスポンシブ");
        const conflict = conceal && row.meanings.has("show") && !subjectMatch;
        const evidence = Math.min(12, hit.strong * 3) + Math.min(6, hit.names * 3);
        const support = (hits.get(id)?.score ?? 0) >= 64 ? 7 : 0;
        const score = Math.min(115, 38 + 44 * ratio + evidence + support +
          (issue && row.doc.topics.includes("エラー・トラブル解決") ? 8 : 0) +
          (conditionMatch ? 7 : 0) + (subjectMatch ? 6 : 0) - (conflict ? 19 : 0));
        offer(id, score, hit.text.length ? "一致する語句「" + hit.text.join("・") + "」" : "近い言い回し");
      }
    }
    if (stopScroll) {
      const overflow = ids.get("css-overflow");
      if (overflow !== undefined) offer(overflow, 104, "スクロールを止める設定");
    }
    const techWithSuffix = /^([a-z][a-z0-9.:-]{3,35})\s*(?:要素|属性|関数|たぐ|ぷろぱてぃ|めそっど)$/u.exec(query);
    const twoWords = /^([a-z][a-z-]{3,}) ([a-z][a-z-]+)$/u.exec(query);
    const typoKeys = new Set([query, ...(techWithSuffix ? [techWithSuffix[1]] : []),
      ...(twoWords ? [twoWords[1] + ": " + twoWords[2]] : [])]);
    if (query.length >= 3 && query.length <= 36 && (query.length <= 20 || !query.includes(" ")) &&
      ![...hits.values()].some((hit) => hit.score >= 118)) {
      for (const key of typoKeys) {
        const delta = key.length >= 12 ? 2 : 1;
        for (let length = key.length - delta; length <= key.length + delta; length++) {
          for (const word of typoBuckets.get(length) ?? []) {
            if (word[0] !== key[0] && word.at(-1) !== key.at(-1)) continue;
            const distance = typoDistance(key, word);
            if (!Number.isFinite(distance)) continue;
            for (const hit of exact.get(word) ?? []) {
              offer(hit.id, 107 - distance * 9 + (hit.score === 170 ? 4 : 0), "「" + hit.reason + "」に近い表記");
            }
          }
        }
      }
    }
    if (rankFacets && query.length >= 4 && ![...hits.values()].some(({ score }) => score >= 118)) {
      for (const [id, score] of rankFacets(query)) {
        if (score > 0) offer(id, Math.min(117, score), "対象と目的、条件が一致");
        else {
          const hit = hits.get(id);
          if (hit) hit.score += score;
        }
      }
    }
    const baseline = [...hits.values()].sort((left, right) => right.score - left.score || left.id - right.id);
    const useSupplementary = rankMode && supplementary && baseline[0]?.score !== 170 &&
      /[\p{Script=Han}\p{Script=Hiragana}]/u.test(query) && query.length >= 3;
    const ranked = useSupplementary ? supplementary.rank(input.slice(0, 160), query, baseline, admitted, rankMode) : undefined;
    const ordered = ranked?.ordered ?? baseline;
    const highest = ordered[0]?.score ?? 0;
    const threshold = highest >= 118 ? 76 : Math.max(56, highest * 0.55);
    return ordered.filter((hit) => hit.score >= threshold).slice(0, limit)
      .map(({ id, score, reason }): Hit => {
        const slug = rows[id].doc.slug;
        if (!v25) return { slug, score, reason };
        const relevance = reason.startsWith("構成技術：") ? "partial"
          : slug === combination?.recipe || score >= 126 || reason === "対象と目的、条件が一致" ? "direct"
          : combination || score < 76 ? "foundation" : "near";
        return { slug, score, reason, relevance };
      });
  }

  function suggest(input: string, allowed?: ReadonlySet<string>, limit = v25 ? 7 : 6): Suggestion[] {
    const inputKey = normalize(input.slice(0, 160));
    const corrected = Object.hasOwn(knownTypos, inputKey);
    const query = corrected ? knownTypos[inputKey] : inputKey;
    if (!query || readUnsupportedSubject(query) || explicitlyUnlisted(query)) return [];
    const collected = new Map<string, Suggestion>();
    const { noJavaScript } = readSearchConditions(query);
    const admitted = (slug: string) => ids.has(slug) && (!allowed || allowed.has(slug)) &&
      (!noJavaScript || !rows[ids.get(slug)!].doc.javascriptRequired);
    const add = (label: string, slug: string) => {
      const key = normalize(label);
      const id = ids.get(slug);
      if (id !== undefined && collected.size < limit && !collected.has(key)) {
        const { nameJa, name } = rows[id].doc;
        collected.set(key, { label, slug, name: nameJa, technique: name });
      }
    };
    const matchesGroup = (includeOneCharacter: boolean) => ({ stems }: { stems: readonly string[] }) => stems.some((stem) => {
      const key = normalize(stem);
      if (includeOneCharacter && query.length === 1 && key.startsWith(query)) return true;
      return key === query || (query.length >= 2 && key.startsWith(query)) ||
        (useProfiles && key.length >= 2 && query.startsWith(key) &&
          (v25 ? /^(?:を|の|で|が|す|する|した|したい)$/u : /^(?:を|す|する|した|したい)$/u).test(query.slice(key.length)));
    });
    const targeted = v25 && !/^(?:文字|文章|てきすと)を$/u.test(query)
      ? additionalSuggestionGroups.filter(matchesGroup(true)) : [];
    const groups = targeted.length ? targeted : suggestionGroups.filter(matchesGroup(v25));
    if (groups.length === 1 && !exact.get(query)?.some(({ score }) => score === 170)) {
      for (const [label, slug] of groups[0].options) {
        if (admitted(slug)) add(label, slug);
      }
      if (collected.size || !useProfiles) return [...collected.values()];
    }
    const editorOptions = suggestionPrefixes.get(query.slice(0, 3)) ?? [];
    const editorialSlugs = new Set<string>();
    for (const option of editorOptions) {
      if (!editorialSlugs.has(option.slug) && option.editorial && option.key.startsWith(query) && admitted(option.slug) &&
          (!corrected || !/消える|切り替え/.test(option.label))) {
        add(option.label, option.slug);
        editorialSlugs.add(option.slug);
      }
    }
    if (collected.size >= 2) return [...collected.values()];
    const seenSlugs = new Set([...collected.values()].map((option) => option.slug));
    const variants = lexical?.equivalents(query) ?? [];
    const candidates = variants.length ? [...new Set([query, ...variants].flatMap((key) =>
      suggestionPrefixes.get(key.slice(0, 3)) ?? []))] : editorOptions;
    const prefixMatches = candidates.filter((option) =>
      (option.key.startsWith(query) || variants.some((key) => option.key.startsWith(key))) && admitted(option.slug));
    prefixMatches.sort((a, b) => Number(b.formal) - Number(a.formal) || a.key.length - b.key.length);
    for (const option of prefixMatches) {
      if (collected.size >= limit) break;
      if (seenSlugs.has(option.slug) || (query.length === 1 && !option.formal)) continue;
      if (collected.size > 0 && !option.formal && option.key.length > query.length + 7) continue;
      add(option.label, option.slug);
      seenSlugs.add(option.slug);
    }
    if (!collected.size && query.length >= 2) {
      for (const hit of search(query, allowed, limit)) {
        if (hit.score < 96) continue;
        const doc = rows[ids.get(hit.slug)!].doc;
        add(doc.nameJa, doc.slug);
      }
    }
    return [...collected.values()];
  }
  return { search, suggest, isUnlisted, indexSize: { ...lexical?.indexSize, ...(supplementary ? supplementary.indexSize : {}) } };
}
