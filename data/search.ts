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
import { practicalSuggestionFamilies } from "./search-suggestion-intents.ts";
import { lookupSuggestionGroup, upgradedSuggestionGroups } from "./search-suggestion-groups.ts";
import { findSearchCombination } from "./search-combinations.ts";
import { getCapabilitySuggestions } from "./search-capabilities.ts";
import { isOutsideSearchScope, readSearchRestriction } from "./search-restrictions.ts";
import { typoDistance } from "./search-typos.ts";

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
type CandidateOptions = { candidateLimit: number; mode?: "terms" | "rerank"; capabilities?: boolean; completion?: boolean };
type Ranking = "corrected" | "lexical" | "hybrid" | "expanded" | "profile" | "combined" | "dictionary" | "contextual" | RankMode | CandidateOptions;
export type SearchTrace = {
  watch?: ReadonlySet<string>;
  record: (stage: string, evidence: unknown) => void;
};
const articleEvidence: SupplementaryEvidence = evidenceRows as SupplementaryEvidence;
export const editorialSearchPhrases = [
  ...Object.values(articleEvidence).flatMap((entry) => entry?.phrases ?? []),
  ...additionalSuggestionGroups.flatMap(({ options }) => options.map(([label]) => label)),
  ...practicalSuggestionFamilies.flatMap(({ options }) => options.map(([label]) => label)),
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

const romajiTable: Readonly<Record<string, string>> = {
  sha: "しゃ", shi: "し", shu: "しゅ", she: "しぇ", sho: "しょ",
  cha: "ちゃ", chi: "ち", chu: "ちゅ", che: "ちぇ", cho: "ちょ",
  tsu: "つ",
  kya: "きゃ", kyu: "きゅ", kyo: "きょ", gya: "ぎゃ", gyu: "ぎゅ", gyo: "ぎょ",
  sya: "しゃ", syu: "しゅ", syo: "しょ", zya: "じゃ", zyu: "じゅ", zyo: "じょ",
  ja: "じゃ", ji: "じ", ju: "じゅ", je: "じぇ", jo: "じょ",
  jya: "じゃ", jyu: "じゅ", jyo: "じょ",
  tya: "ちゃ", tyu: "ちゅ", tyo: "ちょ", dya: "ぢゃ", dyu: "ぢゅ", dyo: "ぢょ",
  nya: "にゃ", nyu: "にゅ", nyo: "にょ",
  hya: "ひゃ", hyu: "ひゅ", hyo: "ひょ", bya: "びゃ", byu: "びゅ", byo: "びょ", pya: "ぴゃ", pyu: "ぴゅ", pyo: "ぴょ",
  mya: "みゃ", myu: "みゅ", myo: "みょ", rya: "りゃ", ryu: "りゅ", ryo: "りょ",
  fa: "ふぁ", fi: "ふぃ", fe: "ふぇ", fo: "ふぉ",
  ka: "か", ki: "き", ku: "く", ke: "け", ko: "こ",
  ga: "が", gi: "ぎ", gu: "ぐ", ge: "げ", go: "ご",
  sa: "さ", si: "し", su: "す", se: "せ", so: "そ",
  za: "ざ", zi: "じ", zu: "ず", ze: "ぜ", zo: "ぞ",
  ta: "た", ti: "ち", tu: "つ", te: "て", to: "と",
  da: "だ", di: "ぢ", du: "づ", de: "で", do: "ど",
  na: "な", ni: "に", nu: "ぬ", ne: "ね", no: "の",
  ha: "は", hi: "ひ", fu: "ふ", hu: "ふ", he: "へ", ho: "ほ",
  ba: "ば", bi: "び", bu: "ぶ", be: "べ", bo: "ぼ",
  pa: "ぱ", pi: "ぴ", pu: "ぷ", pe: "ぺ", po: "ぽ",
  ma: "ま", mi: "み", mu: "む", me: "め", mo: "も",
  ya: "や", yu: "ゆ", yo: "よ",
  ra: "ら", ri: "り", ru: "る", re: "れ", ro: "ろ",
  wa: "わ", wo: "を", nn: "ん",
  a: "あ", i: "い", u: "う", e: "え", o: "お",
};

function romajiToHiragana(token: string): string | undefined {
  if (!/^[a-z]{3,24}$/u.test(token)) return undefined;
  let i = 0;
  let out = "";
  while (i < token.length) {
    if (token[i] === "n") {
      if (i + 1 === token.length) { out += "ん"; i++; continue; }
      const next = token[i + 1];
      if (next === "n") { out += "ん"; i += 2; continue; }
      if (!/[aiueoy]/u.test(next)) { out += "ん"; i++; continue; }
    }
    if (i + 1 < token.length && token[i] === token[i + 1] && /[bcdfghjklmpqrstvwxyz]/u.test(token[i])) {
      out += "っ";
      i++;
      continue;
    }
    let matched = false;
    for (const len of [3, 2, 1]) {
      const slice = token.slice(i, i + len);
      const kana = romajiTable[slice];
      if (kana) {
        out += kana;
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) return undefined;
  }
  return out.length >= 2 ? out : undefined;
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
  ["init()", "js-practice-sync"],
  ["bindEvents()", "js-practice-sync"],
  ["updateNavigation()", "js-practice-sync"],
  ["resetState()", "js-practice-sync"],
  ["updateCTA()", "js-practice-cta"],
  ["updateCTA", "js-practice-cta"],
  ["openModal()", "js-practice-modal"],
  ["switchTab()", "js-practice-tab"],
  ["updateTheme()", "js-practice-theme"],
  ["updateCurrentStyle()", "js-practice-sync"],
  ["navigator.clipboard.writeText()", "term-clipboard"],
  ["writeText", "term-clipboard"],
] as const;

export function readUnsupportedSubject(query: string) {
  return isOutsideSearchScope(normalize(query.slice(0, 160)));
}

const navigationIntent = /(?:右|左)クリック|こんてきすと|詳細メニュー/u;

export const extraSearchPhrases = [
  ...beginnerPhrases.flatMap(([, phrases]) => phrases),
  ...suggestionGroups.flatMap((group) => group.options.map(([label]) => label)),
  ...practiceSearchPhrases.flatMap(([, phrases]) => phrases),
];

export function createSearch(documents: readonly Document[], rules: readonly Rule[] = [], ranking: Ranking = {
  candidateLimit: 20, mode: "rerank", capabilities: true, completion: true,
}) {
  const rankMode = ranking === "fielded" || ranking === "intent" || ranking === "fusion" || ranking === "semantic" ? ranking : undefined;
  const candidateOptions = typeof ranking === "object" ? ranking : undefined;
  const contextual = ranking === "contextual" || Boolean(candidateOptions);
  const v25 = contextual || Boolean(rankMode);
  const expanded = ranking === "expanded" || ranking === "combined" || ranking === "dictionary" || v25;
  const useProfiles = ranking === "profile" || ranking === "combined" || ranking === "dictionary" || v25;
  const additions = new Map<string, readonly string[]>(expanded ? practiceSearchPhrases : []);
  for (const [slug, phrases] of beginnerPhrases) additions.set(slug, [...phrases, ...(additions.get(slug) ?? [])]);
  const indexedContext = contextual || ranking === "dictionary";
  const rowsWithAliases = documents.map((doc) => {
    const ev = articleEvidence[doc.slug];
    const facetWords = ev?.facets ? Object.values(ev.facets).flat() : [];
    const extraContext = indexedContext
      ? [...(ev?.context ?? []), ...(ev?.detail ?? []), ...(ev?.kind === "troubleshooting" ? [ev.symptom] : []), ...facetWords].join(" ")
      : "";
    return {
      ...doc,
      description: indexedContext ? [doc.description, ...(ev?.context ?? [])].join(" ") : doc.description,
      lexicalDescription: doc.description,
      lexicalContext: extraContext,
      aliases: [...doc.aliases, ...(additions.get(doc.slug) ?? []),
        ...(indexedContext ? ev?.phrases ?? [] : [])],
    };
  });
  const rankFacets = contextual ? compileFacetRanking(documents, articleEvidence) : undefined;
  const supplementary = rankMode && createSupplementaryRanking(rowsWithAliases, articleEvidence);
  const lexical = ranking === "corrected" ? undefined : createLexicalSearch(
    rowsWithAliases.map((row) => ({
      slug: row.slug,
      name: row.name,
      nameJa: row.nameJa,
      aliases: row.aliases,
      description: row.lexicalDescription,
      context: row.lexicalContext,
      topics: row.topics,
    })),
    normalize,
  );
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
  const fuzzyKanaIndex = new Map<string, Evidence[]>();
  const fuzzyKanaBuckets = new Map<number, Set<string>>();
  const smallKanaMap: Record<string, string> = { ぁ: "あ", ぃ: "い", ぅ: "う", ぇ: "え", ぉ: "お", ゃ: "や", ゅ: "ゆ", ょ: "よ", ゎ: "わ" };
  const fuzzyKanaKey = (value: string) =>
    value.replace(/[ーっ]/gu, "").replace(/[ぁぃぅぇぉゃゅょゎ]/gu, (c) => smallKanaMap[c] ?? c);
  const registerFuzzyKana = (word: string, hit: Evidence) => {
    const fk = fuzzyKanaKey(word);
    if (fk.length < 3) return;
    addEvidence(fuzzyKanaIndex, fk, hit);
    if (fk.length <= 24) {
      if (!fuzzyKanaBuckets.has(fk.length)) fuzzyKanaBuckets.set(fk.length, new Set());
      fuzzyKanaBuckets.get(fk.length)?.add(fk);
    }
  };
  const nonContentTerm = /^(?:html|css|javascript|js|svg|操作|設定|追加|変更|確認|指定|表示|説明|画面|要素|方法|処理|使い|検索|実装|した|する|れる|たい|できる|作成|いう|教え|ページ|ぱーつ|ぺーじ)$/u;
  const rows = rowsWithAliases.map((doc, id) => {
    const names = [doc.name, doc.nameJa, doc.slug];
    const fields = [...names, ...doc.aliases].filter(Boolean);
    const rawText = [...fields, doc.description].join(" ");
    const text = normalize(rawText);
    const primary = contextual ? new Set(keywords([...fields, documents[id].description].join(" "), true)) : undefined;
    const terms = primary ? new Set([...primary, ...keywords((articleEvidence[doc.slug]?.context ?? []).join(" "), true)])
      : new Set(keywords(text));
    return { doc, names, fields, normalizedFields: fields.map(normalize), text, primary, meanings: new Set(signals(text)),
      terms };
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
        // Register slash-separated technical names (e.g. "aria-expanded / aria-controls")
        if (word.includes(" / ")) {
          for (const part of word.split(/\s*\/\s*/u)) {
            if (/^[a-z<@][a-z0-9_.:<>@-]{2,}$/u.test(part)) {
              registerTechnicalName(part, { id, reason: raw, score: 137 });
            }
          }
        }
      }
      addEvidence(exact, word, hit);
      const registerShortKana = (word: string, hit: Evidence) => {
        const fk = fuzzyKanaKey(word);
        if (fk.length >= 2 && fk.length <= 3 && word.includes("ー")) {
          addEvidence(fuzzyKanaIndex, fk, hit);
        }
      };
      if (word.length >= 2 && /^[\p{Script=Hiragana}ー]+$/u.test(word)) {
        if (word.length >= 4) registerFuzzyKana(word, hit);
        else registerShortKana(word, hit);
      }
      // Also index standalone katakana technical terms inside fields for kana typo matching
      for (const match of raw.matchAll(/[ァ-ヶー]{3,}/gu)) {
        const kanaTerm = normalize(match[0]);
        if (kanaTerm.length >= 4) registerFuzzyKana(kanaTerm, { id, score: Math.min(score, 126), reason: match[0] });
        else registerShortKana(kanaTerm, { id, score: Math.min(score, 126), reason: match[0] });
      }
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
        const normPhrase = normalize(phrase);
        addEvidence(exact, normPhrase, { id, score: 126, reason: phrase });
        for (const match of phrase.matchAll(/[ァ-ヶー]{4,}/gu)) {
          const kanaTerm = normalize(match[0]);
          if (kanaTerm.length >= 4) registerFuzzyKana(kanaTerm, { id, score: 120, reason: match[0] });
        }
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
  for (const { options } of [...suggestionGroups, ...(v25 ? upgradedSuggestionGroups : [])]) {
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
    ...rows.flatMap(({ doc }) => [
      doc.nameJa,
      doc.name,
      ...doc.aliases.filter((alias) => normalize(alias).length <= 12),
    ].map((label) => [label, doc.slug] as const)),
  ].flatMap(([label, slug]) => {
    const id = ids.get(slug);
    if (id === undefined || !label) return [];
    const formal = rows[id].names.includes(label);
    const editorial = editorialPairs.has(label + "\0" + slug);
    const nonDiagnostic = !slug.startsWith("fix-") && !slug.startsWith("compare-") && !slug.startsWith("maintain-");
    const core = nonDiagnostic && !slug.startsWith("term-") && !slug.includes("-detail-") && !slug.includes("-platform-");
    const key = normalize(label);
    const stripped = formal ? key.replace(/^[<:@.]+/u, "") : key;
    const baseEntry = { label, slug, id, key, formal, editorial, core, nonDiagnostic, isBaseTech: formal && !key.includes(": "), subtoken: false };
    const entries = stripped && stripped !== key
      ? [baseEntry, { ...baseEntry, key: stripped, isBaseTech: !stripped.includes(": ") }]
      : [baseEntry];
    if (formal) {
      const seenKeys = new Set(entries.map((entry) => entry.key));
      const parts = new Set<string>();
      for (const piece of label.split(/[\s:/()<>.,="'[\]]+/u)) {
        const clean = piece.replace(/^[<:@.-]+|[>.:-]+$/gu, "");
        if (/^[A-Za-z][A-Za-z0-9_-]{4,}$/u.test(clean)) {
          parts.add(clean.toLowerCase());
          for (const sub of clean.split(/[-_]+/u)) {
            if (/^[A-Za-z][A-Za-z0-9]{4,}$/u.test(sub)) parts.add(sub.toLowerCase());
          }
          for (const camel of clean.split(/(?<=[a-z])(?=[A-Z])/u)) {
            if (/^[A-Za-z][A-Za-z0-9]{4,}$/u.test(camel)) parts.add(camel.toLowerCase());
          }
        }
      }
      for (const subKey of parts) {
        if (!seenKeys.has(subKey)) {
          seenKeys.add(subKey);
          entries.push({ ...baseEntry, key: subKey, isBaseTech: true, subtoken: true });
        }
      }
    }
    return entries;
  });
  const suggestionPrefixes = new Map<string, typeof suggestions>();
  for (const option of suggestions) {
    for (const key of new Set([option.key[0], option.key.slice(0, 2), option.key.slice(0, 3)])) {
      const options = suggestionPrefixes.get(key);
      if (options) options.push(option);
      else suggestionPrefixes.set(key, [option]);
    }
  }

  const catalogTechnicalTokens = new Map<string, number[]>();
  const techTokenBuckets = new Map<number, Set<string>>();
  for (const [id, row] of rows.entries()) {
    const source = [...row.fields, row.doc.description, row.doc.lexicalContext ?? ""].join(" ");
    const seenForDoc = new Set<string>();
    const addTech = (token: string) => {
      if (seenForDoc.has(token)) return;
      seenForDoc.add(token);
      const list = catalogTechnicalTokens.get(token);
      if (list) list.push(id);
      else catalogTechnicalTokens.set(token, [id]);
      if (token.length >= 5 && token.length <= 36 && /^[a-z][a-z0-9_-]+$/u.test(token)) {
        if (!techTokenBuckets.has(token.length)) techTokenBuckets.set(token.length, new Set());
        techTokenBuckets.get(token.length)?.add(token);
      }
    };
    for (const match of source.matchAll(/<([a-z][a-z0-9-]*)>/giu)) {
      addTech("<" + match[1].toLowerCase() + ">");
      addTech(match[1].toLowerCase());
    }
    for (const match of source.matchAll(/(?:^|[\s;{(])(@[a-z][a-z0-9-]*)/giu)) {
      addTech(match[1].toLowerCase());
    }
    for (const match of source.matchAll(/(?:^|[\s;{(])(::?[a-z][a-z0-9-]*)/giu)) {
      addTech(match[1].toLowerCase());
    }
    for (const match of source.matchAll(/\b([a-z][a-z0-9_-]{2,})\b/giu)) {
      addTech(match[1].toLowerCase());
    }
    const slugTail = /^(?:js|css|html|svg)-([a-z]{5,})$/u.exec(row.doc.slug)?.[1];
    if (slugTail) addTech(slugTail);
  }

  function indexedTechnicalKey(key: string) {
    const simple = key.replace(/^([a-z]+)\.prototype\./u, "$1.");
    const variants = [key, key + "()", simple, simple + "()"];
    if (key.startsWith("window.")) variants.push(key.slice(7), key.slice(7) + "()");
    if (catalogTechnicalTokens.has(key) || catalogTechnicalTokens.has(simple)) return true;
    return variants.some((form) => codeIndex.has(form) || exact.has(form));
  }

  function nearIndexedTechnicalKey(key: string) {
    if (key.length < 4 || key.length > 36) return false;
    const delta = key.length >= 12 ? 2 : 1;
    for (let length = key.length - delta; length <= key.length + delta; length++) {
      for (const word of typoBuckets.get(length) ?? []) {
        if (word[0] !== key[0] && word.at(-1) !== key.at(-1)) continue;
        if (Number.isFinite(typoDistance(key, word))) return true;
      }
      for (const word of techTokenBuckets.get(length) ?? []) {
        if (word[0] !== key[0] && word.at(-1) !== key.at(-1)) continue;
        if (Number.isFinite(typoDistance(key, word))) return true;
      }
    }
    return false;
  }

  let previousRestriction: { query: string; raw: string; reason: ReturnType<typeof readSearchRestriction> } | undefined;
  function restrict(query: string, raw = query) {
    if (previousRestriction?.query === query && previousRestriction.raw === raw) return previousRestriction.reason;
    const reason = v25 ? readSearchRestriction(query, indexedTechnicalKey, raw, nearIndexedTechnicalKey) : isOutsideSearchScope(query) ? "outside" : undefined;
    previousRestriction = { query, raw, reason };
    return reason;
  }

  function restriction(input: string) {
    const raw = input.slice(0, 160);
    return restrict(normalize(raw), raw);
  }

  const compositeClauseSplit = /[。！？、，；;\n]+|(?<=しつつ|しながら|したあと|たあと|たうえで|したうえで|そのあと|その後|次に|さらに|加えて|かつ|一方で|同時に|それから|だけでなく|ではなく|ともに|と一緒に|別々に|それぞれ|ようにして|ようにし)(?=.{4,})/u;
  const subClauseSplit = /(?<=して|閉じて|開いて|選んで|押して|動かして|変えて|付けて|出して|入れて|送って|読んで|書いて|見て|来て|って|んで|たら|ると|れば|のに|ので|よう)(?=.{5,})/u;
  const compositeConnector = /[。！？、，；;]|つつ|ながら|たうえで|たあと|かつ|同時|一方|さらに|加えて|それから|だけで|ではなく|別々|それぞれ|し、|て、|たら.{5,}|とき.{5,}(?:別|違|変|止|防|戻|出|隠|切|保|残)/u;
  const sharedTopicPattern = /(?:スマホ|スマートフォン|モバイル|表|比較表|テーブル|フォーム|入力欄|画像|写真|ボタン|モーダル|ダイアログ|小窓|カード|メニュー|ナビ|タブ|一覧|配列|文字列|キー|マウス|スクロール|印刷|引用|縦書き|SVG|CSS|HTML|URL)/gu;

  let previousCombination: { query: string; deep: boolean; plan: ReturnType<typeof findSearchCombination> } | undefined;
  let inClauseSearch = false;
  function combinationFor(query: string, allowed?: ReadonlySet<string>, raw = query, deep = false) {
    if (!useProfiles || restrict(query, raw)) return undefined;
    if (previousCombination?.query !== query || (deep && !previousCombination.deep)) {
      let plan = findSearchCombination(query, candidateOptions?.capabilities);
      const majorClauses = raw.split(compositeClauseSplit).map((part) => part.trim()).filter((part) => part.length >= 5);
      const keepExistingPlan = Boolean(
        plan && ((plan.recipe && !plan.partial) || plan.summary.includes("特定できませんでした") || plan.steps.length >= 3),
      );
      if (deep && !keepExistingPlan && candidateOptions?.capabilities && !inClauseSearch && raw.length >= 16 && compositeConnector.test(raw)) {
        const rawClauses: string[] = [];
        for (const major of majorClauses) {
          rawClauses.push(major);
          if (major.length >= 15) {
            const subs = major.split(subClauseSplit).map((p) => p.trim()).filter((p) => p.length >= 5);
            if (subs.length >= 2) {
              for (const sub of subs) if (sub !== major) rawClauses.push(sub);
            }
          }
        }
        if (rawClauses.length >= 2) {
          let activeTopics = [...new Set((majorClauses[0]?.match(sharedTopicPattern) ?? []).slice(0, 2))];
          const derivedSteps = new Map<string, string>(plan?.steps ?? []);
          inClauseSearch = true;
          try {
            for (const clause of rawClauses.slice(0, 14)) {
              const foundTopics = clause.match(sharedTopicPattern) ?? [];
              sharedTopicPattern.lastIndex = 0;
              if (foundTopics.length) activeTopics = [...new Set(foundTopics.slice(0, 2))];
              const enriched = !foundTopics.length && activeTopics.length ? activeTopics.join(" ") + " " + clause : clause;
              const clauseHits = search(enriched, allowed, 4);
              const best = clauseHits[0];
              if (best && best.score >= 70 && !derivedSteps.has(best.slug)) {
                derivedSteps.set(best.slug, rows[ids.get(best.slug)!].doc.nameJa);
              }
              const second = clauseHits[1];
              if (best && second && second.score >= 75 && best.score - second.score <= 14 && !derivedSteps.has(second.slug)) {
                derivedSteps.set(second.slug, rows[ids.get(second.slug)!].doc.nameJa);
              }
            }
          } finally {
            inClauseSearch = false;
          }
          if (derivedSteps.size >= 2) {
            const existingSteps = plan?.steps ?? [];
            const exactRecipe = Boolean(plan?.recipe && !plan.partial &&
              [...derivedSteps.keys()].every((slug) => existingSteps.some(([covered]) => covered === slug)));
            plan = {
              steps: [...derivedSteps].slice(0, 14),
              ...(exactRecipe && plan?.recipe ? { recipe: plan.recipe } : {}),
              partial: !exactRecipe,
              summary: exactRecipe && plan ? plan.summary : "入力から読み取れた条件ごとに、実装で使える技術を確認できます。",
            };
          }
        }
      }
      previousCombination = { query, deep, plan };
    }
    const combination = previousCombination.plan;
    if (!combination) return undefined;
    const { noJavaScript } = readSearchConditions(query);
    const admitted = (slug: string) => {
      const id = ids.get(slug);
      return id !== undefined && (!allowed || allowed.has(slug)) && (!noJavaScript || !rows[id].doc.javascriptRequired);
    };
    const steps = combination.steps.filter(([slug]) => admitted(slug));
    const recipe = combination.recipe && admitted(combination.recipe) ? combination.recipe : undefined;
    if (!steps.length && !recipe) return undefined;
    return { ...combination, steps, recipe, filtered: steps.length !== combination.steps.length };
  }

  function search(input: string, allowed?: ReadonlySet<string>, limit = 96, trace?: SearchTrace, partial = false, rewritten = false): Hit[] {
    const rawInput = input.slice(0, 160);
    const inputKey = normalize(rawInput);
    trace?.record("input", { input, normalized: inputKey });
    const blocked = restrict(inputKey, rawInput);
    if (!inputKey || blocked) {
      trace?.record("results", { reason: blocked ?? "empty-input", results: [] });
      return [];
    }
    const query = Object.hasOwn(knownTypos, inputKey) ? knownTypos[inputKey] : inputKey;
    const hits = new Map<number, Evidence>();
    const conditions = readSearchConditions(query);
    const { noJavaScript, conceal, stopScroll, smallScreen, largeScreen } = conditions;
    const technicalName = /^[a-z][a-z\d_-]+$/u.test(query);
    const combination = combinationFor(query, allowed, rawInput);
    trace?.record("intent", { query, conditions, combination });
    const issue = /効か|動か|反応し|崩れ|壊れ|えらー|失敗|原因|直[すし]|防[ぐぎ]|はみ出|埋もれ|勝手/u.test(query);
    const admitted = (id: number) => (!allowed || allowed.has(rows[id].doc.slug)) &&
      (!noJavaScript || !rows[id].doc.javascriptRequired);
    const watched = trace?.watch;
    const offer = (id: number, score: number, reason: string) => {
      const eligible = admitted(id);
      const previous = hits.get(id)?.score ?? 0;
      if (eligible && score > previous) hits.set(id, { id, score, reason });
      if (trace && (!watched || watched.has(rows[id].doc.slug))) {
        trace.record("offer", { slug: rows[id].doc.slug, score, previous, eligible, reason });
      }
    };
    for (const hit of exact.get(inputKey) ?? []) offer(hit.id, hit.score, "名称・別名「" + hit.reason + "」と一致");
    if (!trace && limit === 1 && v25) {
      const exact = [...hits.values()].reduce<Evidence | undefined>((best, hit) =>
        hit.score === 170 && (!best || hit.id < best.id) ? hit : best, undefined);
      if (exact) return [{ slug: rows[exact.id].doc.slug, score: exact.score, reason: exact.reason, relevance: "direct" }];
    }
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
    if (rawInput.length >= 6) {
      // Match inline camelCase/PascalCase Web API or code-alias identifiers inside Japanese prose (e.g. localStorage, DocumentFragment, updateCTA)
      for (const match of rawInput.matchAll(/\b([a-z]+[A-Z][A-Za-z0-9]*|[A-Z][a-z]+[A-Z][A-Za-z0-9]*)\b/gu)) {
        const key = normalize(match[1]);
        const hitsForIdent = exact.get(key) ?? codeIndex.get(key);
        if (hitsForIdent?.length && hitsForIdent.length <= 3) {
          for (const hit of hitsForIdent) {
            if (hit.score >= 132) offer(hit.id, 138, "コードの名称「" + match[1] + "」と一致");
          }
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
            offer(route.id, route.cues.length >= 4 ? 107 : route.cues.length === 3 ? 102 : 94, route.reason);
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
      if (v25 && combination && !recipe && !combination.partial) {
        for (const [index, [slug, role]] of combination.steps.entries()) {
          const id = ids.get(slug);
          if (id !== undefined) offer(id, 123 - index / 10, "構成技術：" + role);
        }
      }
      const recipeId = recipe ? ids.get(recipe) : undefined;
      if (recipeId !== undefined) offer(recipeId, v25 ? 124 : 117, "複数の条件を一つの実装例で確認できます");
      if (candidateOptions?.capabilities && !combination?.partial && ![...hits.values()].some(({ score }) => score >= 118)) {
        const matches = getCapabilitySuggestions(query);
        if (matches.length <= 2) {
          for (const { slug, label, strength } of matches) {
            const id = ids.get(slug);
            if (id !== undefined && (strength >= 5 || slug.startsWith("js-event-"))) {
              offer(id, strength >= 5 ? 116 : 102, "操作と条件：「" + label + "」");
            }
          }
        }
      }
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
      trace?.record("features", { terms, grams: [...queryGrams], intents: queryIntents, weights: [...termWeight] });
      const candidates = new Map<number, number>();
      for (const gram of queryGrams) {
        for (const id of ngrams.get(gram) ?? []) candidates.set(id, (candidates.get(id) ?? 0) + 1);
      }
      for (const intent of queryIntents) {
        for (const id of intents.get(intent) ?? []) if (!candidates.has(id)) candidates.set(id, 0);
      }
      trace?.record("retrieval", { field: "shared", slugs: [...candidates.keys()].map((id) => rows[id].doc.slug) });
      for (const [id, count] of candidates) {
        if (!admitted(id) || (hits.get(id)?.score ?? 0) >= 118) continue;
        const row = rows[id];
        if (row.doc.slug === "context-menu" && !navigationIntent.test(query) && !query.includes("context")) continue;
        const matchingTerms = terms.filter((word) => row.terms.has(word) || (word.length >= 3 && row.text.includes(word)));
        const primaryGate = !row.primary || hits.has(id) || !matchingTerms.length || matchingTerms.some((word) => row.primary?.has(word));
        if (trace && (!watched || watched.has(row.doc.slug))) {
          const primaryTerms = matchingTerms.filter((word) => row.primary?.has(word));
          trace.record("shared-evidence", { slug: row.doc.slug, matchingTerms, primaryTerms, primaryGate, matchingGrams: count });
        }
        if (!primaryGate) continue;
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
          const score = Math.min(86, 40 + 32 * termCoverage + 14 * coverage - 10 * intentConflict);
          offer(id, score, "「" + matchingTerms.join("」「") + "」が一致");
        }
        if (contains) offer(id, 74 + Math.min(18, query.length) - intentConflict * 12, "「" + contains + "」の一部と一致");
        if (wordMatch) offer(id, Math.min(88, 52 + 7 * meaningCount + 12 * coverage - 12 * intentConflict), "「" + matchingTerms.join("」「") + "」が一致");
        if (meaningCount >= 2 && (coverage >= 0.16 || meaningCount === queryIntents.length)) {
          const score = 26 + 12 * meaningCount + 22 * coverage - (queryIntents.length - meaningCount) * 9 - 16 * intentConflict;
          offer(id, Math.min(84, score), "操作や目的が近い候補");
        }
        if (!technicalName && coverage >= 0.62 && count >= 3) offer(id, Math.min(82, 40 + 32 * coverage + 4 * meaningCount - 12 * intentConflict), "似ている言い回し");
      }
      if (candidateOptions && query.length >= 6 && !technicalName && ![...hits.values()].some(({ score }) => score >= 118)) {
        const matches = new Map<number, { terms: string[]; weight: number }>();
        for (const [term, weight] of termWeight) {
          if (term.length < 2 || nonContentTerm.test(term)) continue;
          for (const id of termIndex.get(term) ?? []) {
            if (!admitted(id)) continue;
            const match = matches.get(id) ?? { terms: [], weight: 0 };
            match.terms.push(term);
            match.weight += weight * (rows[id].primary?.has(term) ? 1 : 0.7);
            matches.set(id, match);
          }
        }
        const shortlisted = [...matches].filter(([, match]) => match.terms.length >= 2 && match.weight >= 4.2)
          .sort((a, b) => b[1].weight - a[1].weight || a[0] - b[0]).slice(0, candidateOptions.candidateLimit);
        trace?.record("shortlist", { field: "independent-terms", eligibleCount: matches.size,
          slugs: shortlisted.map(([id]) => rows[id].doc.slug) });
        for (const [id, match] of shortlisted) {
          const row = rows[id];
          if (row.doc.slug === "context-menu" && !navigationIntent.test(query) && !query.includes("context")) continue;
          const conflicting = conceal && row.meanings.has("show") && !row.meanings.has("hide");
          const coverage = match.weight / Math.max(1, availableWeight);
          const compact = match.terms.length === 2 && (query.includes(match.terms.join("")) || query.includes(match.terms.toReversed().join("")));
          const conditionMatch = (smallScreen || largeScreen) && row.doc.topics.includes("レスポンシブ");
          const symptomMatch = issue && row.doc.topics.includes("エラー・トラブル解決");
          const existingScore = hits.get(id)?.score ?? 0;
          const rerank = candidateOptions.mode === "rerank" && existingScore >= 65 ? 6 : 0;
          if (trace && (!watched || watched.has(row.doc.slug))) trace.record("term-evidence", {
            slug: row.doc.slug, ...match, coverage, compact, conflicting, conditionMatch, symptomMatch, rerank,
          });
          const minimumCoverage = hasUnindexedTerm && match.terms.length === 2 ? .48 : .31;
          if (conflicting || compact || coverage < minimumCoverage) continue;
          const score = Math.min(110, 52 + 51 * coverage + 3 * Math.min(3, match.terms.length) +
            5 * Number(conditionMatch || symptomMatch) + rerank);
          offer(id, score, "対象を絞る語句「" + match.terms.join("・") + "」が一致");
        }
      }
    }
    if (lexical && (query.length >= 3 || (partial && query.length >= 2)) && /[\p{Script=Han}\p{Script=Hiragana}]/u.test(query)) {
      if (trace) trace.record("lexical-start", {});
      const lexicalResult = lexical.retrieve(query, query === inputKey ? input.slice(0, 160) : query, partial);
      trace?.record("lexical-features", { words: [...lexicalResult.words], grams: [...lexicalResult.grams], expansion: lexicalResult.concepts });
      trace?.record("retrieval", { field: "lexical", slugs: [...lexicalResult.evidence.keys()].map((id) => rows[id].doc.slug) });
      const oovRatio = lexicalResult.oovWords / Math.max(1, lexicalResult.totalWords);
      const lowDomainQuery = !partial && lexicalResult.totalWords >= 2 && lexicalResult.concepts.length === 0 && oovRatio >= 0.4;
      const heavyOovQuery = !partial && lexicalResult.totalWords >= 3 && oovRatio >= 0.34;
      const plainNounPhrase = !partial && query.length <= 16 && lexicalResult.oovWords >= 1 &&
        !/[a-z]{3,}|したい|する|できる|させる|変え|揃え|並べ|固定|表示|隠|消|開|閉|取得|設定|指定|確認|検証|防ぐ|直す|効かない|動かない|崩れ|読み|書き|送り|入れ|取り|戻|止め/u.test(query);
      const rankedLexical = [...lexicalResult.evidence.entries()]
        .filter(([id, hit]) => admitted(id) && (hits.get(id)?.score ?? 0) < 118 &&
          (hit.strong >= 1 || hit.trigrams >= 2) && hit.raw >= 5.0)
        .sort((a, b) => b[1].raw - a[1].raw || a[0] - b[0]);
      const maxRaw = rankedLexical[0]?.[1].raw ?? 0;
      const topCutoff = Math.max(5.0, maxRaw * 0.36);
      const topLexical = rankedLexical.slice(0, 32);
      for (const [id, hit] of topLexical) {
        const row = rows[id];
        if (row.doc.slug === "context-menu" && !navigationIntent.test(query) && !query.includes("context")) continue;
        const ratio = hit.raw / Math.max(1, lexicalResult.available);
        const strictRatio = hit.raw / Math.max(1, lexicalResult.strictAvailable);
        const rel = hit.raw / Math.max(1, maxRaw);
        // Count non-overlapping matched words so compound sub-words (e.g. 予約 + 番号 + 予約番号) count as 1 unit
        const uniqueWords = hit.text.filter((w, _, arr) => !arr.some((other) => other !== w && other.includes(w)));
        const independentUnits = Math.max(uniqueWords.length, hit.conceptMatches);
        const literal = uniqueWords.length >= 2 || (hit.wordMatches === 1 && hit.trigrams >= 2);
        const connected = hit.strong >= 2 || (hit.strong >= 1 && hit.trigrams >= 2 && ratio >= 0.24);
        const fragment = hit.trigrams >= 3 && strictRatio >= 0.32;
        const short = lexicalResult.wordCount <= 1 && hit.wordMatches === 1 && strictRatio >= 0.38;
        if (trace && (!watched || watched.has(row.doc.slug))) trace.record("lexical-evidence", {
          slug: row.doc.slug, ...hit, uniqueWords, independentUnits, ratio, strictRatio, rel, literal, connected, fragment, short,
        });
        if (hit.raw < topCutoff) continue;
        // Reject weak single-unit coincidences on unrelated non-Web queries with many OOV terms
        if (lowDomainQuery && (independentUnits < 2 || strictRatio < 0.28 || hit.raw < 14)) continue;
        if (heavyOovQuery && independentUnits <= 1 && strictRatio < 0.56) continue;
        if (plainNounPhrase) continue;
        if (lexicalResult.totalWords >= 2 && hit.strong <= 1 && (strictRatio < 0.34 || hit.raw < 11)) continue;
        if (lexicalResult.totalWords >= 2 && lexicalResult.oovWords >= 1 && independentUnits <= 1 && strictRatio < 0.48 && hit.trigrams < 3) continue;
        if (!(literal || connected || fragment || short) && (ratio < 0.20 || rel < 0.65)) continue;
        const subjectMatch = row.meanings.has("hide") && conceal;
        const conditionMatch = (smallScreen || largeScreen) && row.doc.topics.includes("レスポンシブ");
        const conflict = conceal && row.meanings.has("show") && !subjectMatch;
        const absConfidence = Math.min(1, hit.raw / 15);
        const evidenceBonus = Math.min(10, hit.strong * 2.2) + Math.min(6, hit.names * 2.5);
        const support = (hits.get(id)?.score ?? 0) >= 64 ? 4 : 0;
        const rawScore = 36 + 44 * rel * absConfidence + 20 * Math.min(1, ratio) + evidenceBonus + support +
          (issue && row.doc.topics.includes("エラー・トラブル解決") ? 6 : 0) +
          (conditionMatch ? 6 : 0) + (subjectMatch ? 6 : 0) +
          (smallScreen && conceal && row.doc.slug === "css-mobile-hide" ? 10 : 0) -
          (conflict ? 19 : 0);
        const score = rawScore <= 114.5 ? rawScore : 114.5 + 1.4 * (1 - Math.exp(-(rawScore - 114.5) / 20));
        offer(id, score, hit.text.length ? "一致する語句「" + hit.text.join("・") + "」" : "近い言い回し");
      }
    }
    if (stopScroll) {
      const overflow = ids.get("css-overflow");
      if (overflow !== undefined) offer(overflow, 104, "スクロールを止める設定");
    }
    const techWithSuffix = /^([a-z][a-z0-9.:-]{3,35})\s*(?:要素|属性|関数|たぐ|ぷろぱてぃ|めそっど)$/u.exec(query);
    const twoWords = /^([a-z][a-z-]{3,}) ([a-z][a-z-]+)$/u.exec(query);
    const strippedParens = query.replace(/\(\)$/u, "");
    const memberPart = /^[a-z][a-z0-9_]*\.([a-z][a-z0-9_]{3,})$/u.exec(strippedParens)?.[1];
    const hyphenJoined = twoWords ? twoWords[1] + "-" + twoWords[2] : undefined;
    const typoKeys = new Set([
      query,
      ...(strippedParens !== query ? [strippedParens] : []),
      ...(memberPart ? [memberPart] : []),
      ...(techWithSuffix ? [techWithSuffix[1]] : []),
      ...(twoWords ? [twoWords[1] + ": " + twoWords[2], hyphenJoined!] : []),
    ]);
    if (query.length >= 3 && query.length <= 36 && ![...hits.values()].some((hit) => hit.score >= 118)) {
      const hasStrongSentenceMatch = query.length >= 10 && [...hits.values()].some((hit) => hit.score >= 108);
      // 1) Whole-query and inline katakana/long-hiragana fuzzy kana matching ONLY for actual misspellings
      const kanaCandidates = new Set<string>();
      const trailingKana = partial ? /[ァ-ヶー]{2,}$/u.exec(rawInput)?.[0] : undefined;
      if (/^[\p{Script=Hiragana}ー\s]{4,}$/u.test(query)) {
        const joined = query.replace(/\s+/gu, "");
        if (joined.length >= 4 && !partial) kanaCandidates.add(joined);
        for (const part of query.split(/\s+/u)) {
          if (part.length >= 4 && (!partial || !query.endsWith(part))) kanaCandidates.add(part);
        }
      }
      if (query.length <= 24 && !hasStrongSentenceMatch) {
        const isWholeKana = /^[ァ-ヶー]{2,}$/u.test(rawInput.trim());
        for (const m of rawInput.matchAll(/[ァ-ヶー]{2,}/gu)) {
          if (m[0].length < 4 && !isWholeKana) continue;
          if (trailingKana && m[0] === trailingKana && !isWholeKana) continue;
          kanaCandidates.add(normalize(m[0]));
        }
        if (!partial) {
          for (const m of query.matchAll(/[\p{Script=Hiragana}ー]{4,}/gu)) kanaCandidates.add(m[0]);
        }
      }
      for (const kana of kanaCandidates) {
        // Skip valid catalog terms so normal natural sentences are never hijacked by typo scores
        if (exact.has(kana) || termIndex.has(kana)) continue;
        const fk = fuzzyKanaKey(kana);
        if (fk.length < 2) continue;
        const fkHits = fuzzyKanaIndex.get(fk);
        if (fkHits?.length) {
          // If the exact spelling already exists in indexed reasons, this is NOT a misspelling!
          if (fkHits.some((h) => normalize(h.reason) === kana)) continue;
          const uniqueIds = new Set(fkHits.map((h) => h.id));
          if (uniqueIds.size <= 6) {
            for (const hit of fkHits) offer(hit.id, 117, "「" + hit.reason + "」に近い表記");
          }
          continue;
        }
        if (fk.length < 3 || partial) continue;
        // 1-edit distance on normalized fuzzy kana (e.g. どろあめにゆ -> どろわめにゆ, おばすくる -> おばすくろる)
        let matchedKana = false;
        if (fk.length >= 4 && fk.length <= 20) {
          for (let len = fk.length - 1; len <= fk.length + 1; len++) {
            for (const word of fuzzyKanaBuckets.get(len) ?? []) {
              if (word[0] !== fk[0] && word.at(-1) !== fk.at(-1)) continue;
              const dist = typoDistance(fk, word);
              if (dist <= 1) {
                const hitsForWord = fuzzyKanaIndex.get(word) ?? [];
                const uniqueIds = new Set(hitsForWord.map((h) => h.id));
                if (uniqueIds.size <= 6) {
                  matchedKana = true;
                  for (const hit of hitsForWord) {
                    offer(hit.id, 114, "「" + hit.reason + "」に近い表記");
                  }
                }
              }
            }
          }
        }
        // Compound kana split (e.g. すくろるすなぷ -> すくろる + すなぷ, どろあめにゆ -> どろあ(どろわ) + めにゆ)
        if (!matchedKana && fk.length >= 6 && fk.length <= 20) {
          const lookupFuzzyPart = (part: string): Set<number> => {
            const out = new Set<number>();
            for (const h of fuzzyKanaIndex.get(part) ?? []) out.add(h.id);
            if (!out.size && part.length >= 3) {
              for (let len = part.length - 1; len <= part.length + 1; len++) {
                for (const word of fuzzyKanaBuckets.get(len) ?? []) {
                  if (word[0] !== part[0] && word.at(-1) !== part.at(-1)) continue;
                  if (typoDistance(part, word) <= 1) {
                    for (const h of fuzzyKanaIndex.get(word) ?? []) out.add(h.id);
                  }
                }
              }
            }
            return out;
          };
          for (let split = 3; split <= fk.length - 3; split++) {
            const left = fk.slice(0, split);
            const right = fk.slice(split);
            const leftIds = lookupFuzzyPart(left);
            const rightIds = lookupFuzzyPart(right);
            if (!leftIds.size || !rightIds.size) continue;
            const shared = [...leftIds].filter((id) => rightIds.has(id));
            if (shared.length && shared.length <= 6) {
              for (const id of shared) offer(id, 113, "複合カタカナ表記に近い候補");
              break;
            }
            if (leftIds.size <= 3) {
              for (const id of leftIds) offer(id, 108, "「" + left + "」に近い表記");
            }
            if (rightIds.size <= 3) {
              for (const id of rightIds) offer(id, 108, "「" + right + "」に近い表記");
            }
          }
        }
      }

      // 2) Whole-query and inline ASCII technical identifier typo matching
      const inlineAscii = [...query.matchAll(/\b([a-z][a-z0-9_-]{3,35})\b/gu)]
        .map((m) => m[1])
        .filter((tok) => !exact.has(tok) && !codeIndex.has(tok) && !catalogTechnicalTokens.has(tok));
      const allTypoKeys = new Set<string>([
        ...(query.length <= 36 || !query.includes(" ") ? typoKeys : []),
        ...inlineAscii,
      ]);
      for (const key of allTypoKeys) {
        if (key.length < 3 || key.length > 36) continue;
        const delta = key.length >= 12 ? 2 : 1;
        for (let length = key.length - delta; length <= key.length + delta; length++) {
          for (const word of typoBuckets.get(length) ?? []) {
            if (word[0] !== key[0] && word.at(-1) !== key.at(-1)) continue;
            const distance = typoDistance(key, word);
            if (!Number.isFinite(distance)) continue;
            for (const hit of exact.get(word) ?? []) {
              const typoScore = distance === 1 ? 117 : 108;
              offer(hit.id, typoScore + (hit.score === 170 ? 1 : 0), "「" + hit.reason + "」に近い表記");
            }
          }
          // Also match typos against technical tokens appearing in descriptions/context (e.g. intersectonRatio -> intersectionRatio)
          if (/^[a-z][a-z0-9_-]{5,}$/u.test(key)) {
            for (const word of techTokenBuckets.get(length) ?? []) {
              if (word[0] !== key[0] && word.at(-1) !== key.at(-1)) continue;
              const distance = typoDistance(key, word);
              if (distance <= 1) {
                const idsForWord = catalogTechnicalTokens.get(word) ?? [];
                if (idsForWord.length <= 5) {
                  for (const id of idsForWord) offer(id, 115, "「" + word + "」に近い表記");
                }
              }
            }
          }
        }
      }
    }
    if (rankFacets && query.length >= 4 && ![...hits.values()].some(({ score }) => score >= 118)) {
      if (trace) trace.record("facet-rerank-start", {});
      for (const [id, score] of rankFacets(query)) {
        if (score > 0) offer(id, Math.min(117, score), "対象と目的、条件が一致");
        else {
          const hit = hits.get(id);
          if (hit) {
            hit.score += score;
            if (trace && (!watched || watched.has(rows[id].doc.slug))) {
              trace.record("penalty", { slug: rows[id].doc.slug, score, reason: "類似候補の条件と比較" });
            }
          }
        }
      }
    }
    const baseline = [...hits.values()].sort((left, right) => right.score - left.score || left.id - right.id);
    const useSupplementary = rankMode && supplementary && baseline[0]?.score !== 170 &&
      /[\p{Script=Han}\p{Script=Hiragana}]/u.test(query) && query.length >= 3;
    const ranked = useSupplementary ? supplementary.rank(input.slice(0, 160), query, baseline, admitted, rankMode) : undefined;
    const ordered = ranked?.ordered ?? baseline;
    const highest = ordered[0]?.score ?? 0;
    if (!partial && !rewritten && highest < 95 && query.length <= 40) {
      let alt = rawInput;
      // 1) Replace misspelled high-frequency katakana tokens (e.g. フオーカス -> フォーカス) with canonical catalog spelling
      alt = alt.replace(/[ァ-ヶー]{3,}/gu, (tok) => {
        const nk = normalize(tok);
        if (exact.has(nk) || termIndex.has(nk)) return tok;
        const fk = fuzzyKanaKey(nk);
        const fkHits = fuzzyKanaIndex.get(fk);
        if (!fkHits?.length || fkHits.some((h) => normalize(h.reason) === nk)) return tok;
        const counts = new Map<string, number>();
        for (const h of fkHits) counts.set(h.reason, (counts.get(h.reason) ?? 0) + 1);
        const bestReason = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
        return bestReason ?? tok;
      });
      // 2) Convert non-technical romaji tokens (e.g. "sticky kikanai" -> "sticky きかない") to hiragana
      alt = alt.replace(/\b([a-z]{3,24})\b/giu, (tok) => {
        const lower = tok.toLowerCase();
        if (exact.has(lower) || codeIndex.has(lower) || catalogTechnicalTokens.has(lower) || Object.hasOwn(knownTypos, lower)) return tok;
        return romajiToHiragana(lower) ?? tok;
      });
      if (alt !== rawInput) {
        const altResults = search(alt, allowed, limit, trace, partial, true);
        if (altResults.length && altResults[0].score > highest) return altResults;
      }
    }
    const threshold = highest >= 118 ? 76 : Math.max(56, highest * 0.55);
    trace?.record("ranking", { threshold, scored: ordered.map(({ id, score, reason }) => ({ slug: rows[id].doc.slug, score, reason })) });
    const results = ordered.filter((hit) => hit.score >= threshold).slice(0, limit)
      .map(({ id, score, reason }): Hit => {
        const slug = rows[id].doc.slug;
        if (!v25) return { slug, score, reason };
        const relevance = reason.startsWith("構成技術：") ? "partial"
          : slug === combination?.recipe || score >= 126 || reason === "対象と目的、条件が一致" ? "direct"
          : combination && !combination.partial || score < 76 ? "foundation" : "near";
        return { slug, score, reason, relevance };
      });
    trace?.record("results", results);
    return results;
  }

  function suggest(input: string, allowed?: ReadonlySet<string>, limit = v25 ? 7 : 6, sameScopeResults?: readonly Hit[]): Suggestion[] {
    const rawInput = input.slice(0, 160);
    const inputKey = normalize(rawInput);
    const corrected = Object.hasOwn(knownTypos, inputKey);
    const query = corrected ? knownTypos[inputKey] : inputKey;
    if (!query || restrict(query, rawInput)) return [];
    const collected = new Map<string, Suggestion>();
    const collectedSlugs = new Set<string>();
    const { noJavaScript } = readSearchConditions(query);
    const admitted = (slug: string) => ids.has(slug) && (!allowed || allowed.has(slug)) &&
      (!noJavaScript || !rows[ids.get(slug)!].doc.javascriptRequired);
    const add = (label: string, slug: string) => {
      const key = normalize(label);
      const id = ids.get(slug);
      if (id !== undefined && collected.size < limit && !collected.has(key) && !collectedSlugs.has(slug)) {
        const { nameJa, name } = rows[id].doc;
        collected.set(key, { label, slug, name: nameJa, technique: name });
        collectedSlugs.add(slug);
      }
    };
    const grouped = lookupSuggestionGroup(query, useProfiles, v25);
    const hasExactEnglishFormal = exact.get(query)?.some(({ score, reason }) => score === 170 && /^[a-z<@:]/iu.test(reason));
    if (grouped && !hasExactEnglishFormal) {
      for (const [label, slug] of grouped) if (admitted(slug)) add(label, slug);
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
    const directPrefix = editorOptions.filter((option) => option.key.startsWith(query) && admitted(option.slug));
    // For short 1-3 char prefixes or exact formal prefixes, use prefix matching;
    // for longer unfinished natural phrases (4+ chars) without a strong formal prefix, prefer BM25 search().
    const usePrefixMatches = query.length <= 3 || directPrefix.some((option) => option.formal || option.editorial || option.key.length <= query.length + 4);
    if (usePrefixMatches) {
      const variants = directPrefix.length || query.length > 4 ? [] : (lexical?.equivalents(query) ?? []).slice(0, 4);
      const candidates = variants.length ? [...new Set([query, ...variants].flatMap((key) =>
        suggestionPrefixes.get(key.slice(0, 3)) ?? []))] : editorOptions;
      const prefixMatches = candidates.filter((option) =>
        (option.key.startsWith(query) || variants.some((key) => option.key.startsWith(key))) && admitted(option.slug) &&
        (option.formal || option.editorial || option.key.length <= query.length + 5));
      const asciiPrefix = /^[a-z<@:][a-z0-9_.:<>@-]*$/u.test(query);
      prefixMatches.sort((a, b) =>
        Number(a.subtoken) - Number(b.subtoken) ||
        Number(b.key === query) - Number(a.key === query) ||
        Number(b.editorial) - Number(a.editorial) ||
        Number(b.formal) - Number(a.formal) ||
        (asciiPrefix
          ? (Number(b.nonDiagnostic) - Number(a.nonDiagnostic) ||
             Number(b.isBaseTech) - Number(a.isBaseTech) ||
             Number(b.core) - Number(a.core) ||
             a.id - b.id ||
             a.key.length - b.key.length)
          : a.key.length - b.key.length));
      const prefixCap = !asciiPrefix && query.length >= 5 ? 2 : Math.min(limit, 3);
      for (const option of prefixMatches) {
        if (collected.size >= prefixCap) break;
        if (seenSlugs.has(option.slug) || (query.length === 1 && !option.formal)) continue;
        if (collected.size > 0 && !option.formal && option.key.length > query.length + 5) continue;
        add(option.label, option.slug);
        seenSlugs.add(option.slug);
      }
    }
    if (!collected.size && query.length >= 2) {
      const ranked = !corrected && sameScopeResults && query.length < 4
        ? sameScopeResults.slice(0, limit)
        : search(rawInput, allowed, limit, undefined, true);
      const best = ranked[0];
      if (best && best.score >= 54) {
        const isLongPartial = query.length >= 6;
        const maxSuggest = query.length >= 8 && best.score >= 100 ? 1 : isLongPartial ? 2 : 3;
        const margin = isLongPartial ? 0.6 : 4.0;
        const relFloor = isLongPartial ? 0.99 : 0.94;
        const minSecond = isLongPartial ? 92 : 76;
        const hasIssueCue = /効かない|動かない|反応しない|崩れ|壊れ|えらー|失敗|原因|直|防|はみ出|埋もれ|ずれ|勝手|隠|消え|残る|できな|戻|ずー|拡大/u.test(query);
        const hasTermCue = /用語|とは|意味|概念|指標|計測/u.test(query);
        for (const hit of ranked) {
          if (collected.size >= maxSuggest) break;
          if (hit !== best && (hit.score < minSecond || hit.score < best.score * relFloor || best.score - hit.score > margin)) continue;
          if (hit !== best && !hasIssueCue && hit.slug.startsWith("fix-") && !best.slug.startsWith("fix-")) continue;
          if (hit !== best && !hasTermCue && hit.slug.startsWith("term-") && !best.slug.startsWith("term-")) continue;
          const doc = rows[ids.get(hit.slug)!].doc;
          add(doc.nameJa, doc.slug);
        }
      }
    }
    if (!collected.size && query.length >= 6 && candidateOptions?.completion) {
      const roles = getCapabilitySuggestions(query).filter(({ slug }) => admitted(slug));
      if (roles.length && roles.length <= 2) {
        for (const { slug } of roles) add(rows[ids.get(slug)!].doc.nameJa, slug);
      }
    }
    return [...collected.values()];
  }
  return { search, suggest, restriction, combination: (input: string, allowed?: ReadonlySet<string>) => {
      const raw = input.slice(0, 160);
      return combinationFor(normalize(raw), allowed, raw, true);
    },
    isUnlisted: (input: string) => Boolean(restriction(input)), indexSize: { ...lexical?.indexSize, ...(supplementary ? supplementary.indexSize : {}) } };
}
