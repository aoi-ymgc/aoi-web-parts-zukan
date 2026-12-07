import { facetRoles, type FacetRole, type SearchEvidence } from "./search-evidence-schema.ts";
import { normalize } from "./search-query.ts";
import { createConceptMatcher } from "./search-language.ts";

export type RankedDocument = {
  slug: string;
  name: string;
  nameJa: string;
  description: string;
  aliases: readonly string[];
};
export type RankMode = "fielded" | "intent" | "fusion" | "semantic";
export type RankHit = { id: number; score: number; reason: string };
export type SupplementaryEvidence = Readonly<Record<string, SearchEvidence | undefined>>;

const stop = new Set([
  "もの", "こと", "ため", "これ", "それ", "でき", "する", "した", "して", "たい", "ほしい",
  "よう", "とき", "場合", "なる", "なっ", "いる", "ある", "ない", "なく", "やり方", "書き方", "作り方",
  "もう", "この", "その", "どう", "つくる", "できる", "やっ", "だけ", "同じ",
]);
const narrow = new Set(["文字", "画像", "配列", "項目", "要素", "操作", "表示", "追加", "確認", "設定", "指定"]);
const single = new Set(["色", "幅", "型", "数", "行", "列", "縦", "横", "親", "子", "枠", "影", "値", "秒", "鍵"]);
const japanese = /[\p{Script=Hiragana}\p{Script=Han}ー]+/gu;
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("ja", { granularity: "word" }) : undefined;
const concepts = createConceptMatcher(normalize);
const matchWeights: Record<FacetRole, number> = { target: 2, action: 3, appearance: 2, position: 3, condition: 4,
  state: 3, symptom: 4, trigger: 3, result: 2, technology: 3, purpose: 2 };

function featureKeys(input: string) {
  const text = input.normalize("NFKC").toLocaleLowerCase("ja-JP");
  const key = normalize(text);
  const words = segmenter ? [...segmenter.segment(text)].filter(({ isWordLike }) => isWordLike).map(({ segment }) => normalize(segment))
    : key.match(/[\p{L}\p{N}]+/gu) ?? [];
  const features = new Set(words.filter((word) => (word.length > 1 || single.has(word)) && !stop.has(word)));
  for (const sequence of key.match(japanese) ?? []) {
    for (let i = 0; i + 1 < sequence.length; i++) {
      const pair = sequence.slice(i, i + 2);
      if (!stop.has(pair)) features.add("2:" + pair);
      if (i + 2 < sequence.length) features.add("3:" + sequence.slice(i, i + 3));
    }
  }
  for (const concept of concepts.expand(key)) features.add(concept);
  return features;
}

function facetScore(query: string, facets: Map<FacetRole, string[]> | undefined) {
  if (!facets) return 0;
  let points = 0;
  let matched = 0;
  let object = false;
  let goal = false;
  for (const role of facetRoles) {
    const forms = facets.get(role);
    if (!forms?.some((form) => /^[a-z]+$/u.test(form)
      ? query.split(/[^a-z]+/u).includes(form) : query.includes(form))) continue;
    matched++;
    points += matchWeights[role];
    object ||= role === "target";
    goal ||= role === "action" || role === "symptom";
  }
  return matched >= 3 && object && goal ? points : 0;
}

type Posting = { id: number; weight: number };
type Match = { sum: number; words: number; triples: number; concepts: number; specific: number };
type RankedMatch = { id: number; score: number };

export function compileFacetRanking(documents: readonly RankedDocument[], metadata: SupplementaryEvidence) {
  const names = new Map(documents.map(({ slug }, id) => [slug, id]));
  const profiles = documents.flatMap(({ slug }, id) => {
    const fields = metadata[slug]?.facets;
    if (!fields) return [];
    const phrases = new Map(facetRoles.flatMap((role) => {
      const labels = fields[role];
      return labels ? [[role, labels.map(normalize)]] : [];
    }));
    const contrasts = (metadata[slug]?.contrasts ?? []).flatMap((other) => {
      const neighbor = names.get(other);
      return neighbor === undefined ? [] : [neighbor];
    });
    return [{ id, phrases, contrasts }];
  });
  return (query: string) => {
    const matches = new Map(profiles.map(({ id, phrases }) => [id, facetScore(query, phrases)]));
    return new Map(profiles.flatMap(({ id, contrasts }): [number, number][] => {
      const value = matches.get(id) ?? 0;
      const closest = Math.max(0, ...contrasts.map((other) => matches.get(other) ?? 0));
      return value > closest ? [[id, 99 + value + 6]] : value || closest ? [[id, -12]] : [];
    }));
  };
}

export function createSupplementaryRanking(documents: readonly RankedDocument[], metadata: SupplementaryEvidence) {
  const index = new Map<string, Posting[]>();
  const names = new Map(documents.map(({ slug }, id) => [slug, id]));
  const rankFacets = compileFacetRanking(documents, metadata);
  const clusters = new Map(documents.map(({ slug }, id) => [id, slug]));
  const keywords = new Map<number, string[]>();
  const conceptsByDoc = new Map<number, number>();
  let postings = 0;

  for (const [id, doc] of documents.entries()) {
    const extra = metadata[doc.slug];
    const fields: [number, readonly string[]][] = [
      [1.0, [doc.name, doc.nameJa]], [.85, extra?.phrases ?? []], [.78, doc.aliases],
      [.68, [doc.description]], [.54, extra?.context ?? []],
      [.60, extra?.kind === "troubleshooting" ? [extra.symptom] : []],
    ];
    const weights = new Map<string, number>();
    for (const [weight, texts] of fields) {
      for (const text of texts) {
        for (const key of featureKeys(text)) {
          weights.set(key, Math.max(weight, weights.get(key) ?? 0));
        }
      }
    }
    for (const [key, weight] of weights) {
      const row = index.get(key) ?? [];
      row.push({ id, weight });
      index.set(key, row);
      postings++;
    }
    const labels = [...weights.keys()].filter((key) => key.startsWith("concept:"));
    conceptsByDoc.set(id, labels.length);
    keywords.set(id, (extra?.phrases ?? []).map(normalize));
    const aliasCluster = doc.slug.replace(/-(?:values|variants)$/u, "");
    if (names.has(aliasCluster)) clusters.set(id, aliasCluster);
  }

  function rank(input: string, corrected: string, baseline: readonly RankHit[], admitted: (id: number) => boolean, mode: RankMode) {
    const weights = new Map<number, Match>();
    const meaning = mode === "fielded" ? new Map<number, number>() : rankFacets(corrected);
    const searchConcepts = new Map<number, number>();
    let available = 0;
    let conceptWeight = 0;

    const keys = featureKeys(input);
    if (normalize(input) !== corrected) {
      for (const key of featureKeys(corrected)) keys.add(key);
    }
    for (const key of keys) {
      const pair = key.startsWith("2:");
      const triple = key.startsWith("3:");
      const concept = key.startsWith("concept:");
      const common = narrow.has(key);
      const matches = index.get(key) ?? [];
      const idf = Math.min(matches.length ? 5 : 2.2, Math.log1p(documents.length / (1 + matches.length)));
      const weight = idf * (pair ? .18 : triple ? .38 : concept ? .84 : common ? .55 : 1);
      available += weight;
      if (concept) conceptWeight += weight;
      for (const { id, weight: field } of matches) {
        const datum = weights.get(id) ?? { sum: 0, words: 0, triples: 0, concepts: 0, specific: 0 };
        datum.sum += weight * field;
        datum.words += Number(!pair && !triple && !concept);
        datum.triples += Number(triple);
        datum.concepts += Number(concept);
        datum.specific += Number(!pair && !triple && !concept && !common);
        weights.set(id, datum);
        if (concept) searchConcepts.set(id, (searchConcepts.get(id) ?? 0) + weight * field);
      }
    }
    const raw = new Map<number, RankedMatch>();
    const semantic = new Map<number, RankedMatch>();
    const directPhrase = new Set<number>();
    const legacy = new Map(baseline.map((hit) => [hit.id, hit]));

    for (const [id, match] of weights) {
      if (!admitted(id)) continue;
      const coverage = match.sum / Math.max(1, available);
      const evidence = match.words >= 2 && (match.specific >= 1 || match.triples >= 2) ||
        match.words >= 1 && match.triples >= 3 || match.triples >= 5 || match.concepts >= 2 && match.specific >= 1;
      const anchored = keywords.get(id)?.some((phrase) => phrase.length >= 8 &&
        (corrected.includes(phrase) || (corrected.length >= 8 && phrase.includes(corrected))));
      if (anchored) directPhrase.add(id);
      if (anchored || evidence && coverage >= .29 || evidence && coverage >= .22 && legacy.has(id)) {
        const baseText = 49 + 83 * coverage + Math.min(5, match.specific);
        const textScore = anchored
          ? 113 + 1.5 * Math.min(1, coverage) + 0.3 * Math.min(1, match.specific / 3)
          : (baseText <= 110 ? baseText : 110 + 1.8 * (1 - Math.exp(-(baseText - 110) / 15)));
        raw.set(id, { id, score: textScore });
      }
      if (match.concepts >= 2 || (meaning.get(id) ?? 0) > 0) {
        const density = Math.sqrt(Math.max(2, conceptsByDoc.get(id) ?? 0));
        const covered = (searchConcepts.get(id) ?? 0) / Math.max(1, conceptWeight);
        if (covered >= .45) semantic.set(id, { id, score: Math.min(106, 55 + 36 * covered + 9 / density) });
      }
    }

    const matched = new Set([...legacy.keys(), ...raw.keys(), ...meaning.keys(), ...semantic.keys()]);
    const ranked = (hits: Iterable<RankedMatch>) => [...hits].sort((a, b) => b.score - a.score || a.id - b.id);
    const legacyOrder = new Map(ranked(baseline).map(({ id }, i) => [id, i]));
    const textOrder = new Map(ranked(raw.values()).map(({ id }, i) => [id, i]));
    const semanticOrder = new Map(ranked(semantic.values()).map(({ id }, i) => [id, i]));
    const scores: RankHit[] = [];
    const rankCredit = (place: number | undefined) => place === undefined ? 0 : 12 / (2 + place);
    for (const id of matched) {
      if (!admitted(id)) continue;
      const historic = legacy.get(id);
      if (historic && historic.score >= 118) {
        scores.push(historic);
        continue;
      }
      const text = raw.get(id)?.score ?? 0;
      const semanticScore = semantic.get(id)?.score ?? 0;
      const semanticFallback = mode === "semantic" ? semanticScore : 0;
      const cues = meaning.get(id) ?? 0;

      const oldScore = historic?.score ?? 0;
      const component = Math.max(oldScore, mode === "semantic" ? 0 : text, semanticFallback,
        Math.max(0, Math.min(117, cues)));
      if (!component) continue;
      const consensus = mode === "fusion" ?
        (text > 0 && oldScore > 0 ? rankCredit(textOrder.get(id)) + rankCredit(legacyOrder.get(id)) : 0) +
        (text > 0 ? rankCredit(semanticOrder.get(id)) / 2 : 0) : 0;
      const rawFinal = component + consensus + Math.min(0, cues);
      const score = rawFinal <= 115.5 ? rawFinal : 115.5 + 2.3 * (1 - Math.exp(-(rawFinal - 115.5) / 10));
      const reason = cues > 0 && component > Math.max(text, oldScore) ? "対象と目的、条件が一致"
        : directPhrase.has(id) && text >= oldScore ? "目的の表現が一致"
        : semanticFallback > Math.max(oldScore, text) ? "関連する目的の候補"
        : text > oldScore ? "目的や使い方に近い候補" : historic?.reason ?? "関連する基礎技術";
      scores.push({ id, score, reason });
    }
    const ordered = scores.sort((a, b) => b.score - a.score || a.id - b.id);
    const seen = new Set<string>();
    // Only move the nearly identical variant when the caller has other strong options.
    if (mode === "fusion" && ordered.length >= 5 && ordered[0].score < 118) {
      for (const hit of ordered.slice(0, 8)) {
        const cluster = clusters.get(hit.id)!;
        if (seen.has(cluster) && hit.score < 113) hit.score -= 5;
        seen.add(cluster);
      }
      ordered.sort((a, b) => b.score - a.score || a.id - b.id);
    }
    return { ordered, retrieved: weights.keys() };
  }

  return { rank, indexSize: { supplementaryKeys: index.size, supplementaryPostings: postings } };
}
