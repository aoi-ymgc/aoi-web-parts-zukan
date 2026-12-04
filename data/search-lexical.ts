import { createConceptMatcher } from "./search-language.ts";

type LexicalDocument = { name: string; nameJa: string; aliases: readonly string[]; description: string };
type Posting = { id: number; weight: number; inName: boolean };

const stopwords = new Set([
  "それぞれ", "これ", "それ", "そう", "あと", "とき", "よう", "ほしい", "したい", "ため", "こと",
  "できる", "でき", "使う", "つかう", "した", "して", "する", "あり", "ある", "なる", "なり",
  "とし", "ない", "なく", "たい", "場合", "やり方", "作り方", "書き方", "手順", "つくる", "作る",
  "わから", "ひとつ", "どれ", "どの",
]);
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("ja") : undefined;
const japanese = /[\p{Script=Hiragana}\p{Script=Han}ー]+/gu;

function terms(text: string) {
  const segments = segmenter ? [...segmenter.segment(text)].filter(({ isWordLike }) => isWordLike)
    .map(({ segment }) => segment) : (text.match(/[\p{L}\p{N}]+/gu) ?? []);
  return new Set(segments.filter((term) => term.length >= 2 && !stopwords.has(term)));
}

function ngrams(text: string) {
  const result = new Set<string>();
  for (const match of text.matchAll(japanese)) {
    const chars = [...match[0]];
    for (let index = 0; index + 1 < chars.length; index++) {
      result.add("2:" + chars[index] + chars[index + 1]);
      if (index + 2 < chars.length) result.add("3:" + chars[index] + chars[index + 1] + chars[index + 2]);
    }
  }
  return result;
}

export function createLexicalSearch(documents: readonly LexicalDocument[], normalize: (text: string) => string) {
  const pending = new Map<string, Posting[]>();
  const concepts = createConceptMatcher(normalize);

  function features(text: string) {
    const content = text.replace(/作り方|作る|やり方|書き方|手順|したい|するには|ようにする|つくる/gu, " ");
    return { words: terms(content), grams: ngrams(content), concepts: concepts.expand(content) };
  }

  const weightsByField = [3, 2, 1];
  const fields = documents.map(({ name, nameJa, aliases, description }) => [
    features(normalize(name + " " + nameJa)), features(normalize(aliases.join(" "))), features(normalize(description)),
  ]);
  const averageWords = weightsByField.map((_, field) =>
    fields.reduce((sum, row) => sum + row[field].words.size, 0) / Math.max(1, fields.length));

  fields.forEach((row, id) => {
    const weights = new Map<string, { weight: number; inName: boolean }>();
    row.forEach(({ words, grams, concepts }, field) => {
      const lengthNorm = 0.7 + 0.3 * words.size / Math.max(1, averageWords[field]);
      const weight = weightsByField[field] / lengthNorm;
      for (const key of [...words, ...grams, ...concepts]) {
        const existing = weights.get(key);
        weights.set(key, { weight: (existing?.weight ?? 0) + weight, inName: field === 0 || Boolean(existing?.inName) });
      }
    });
    for (const [key, { weight, inName }] of weights) {
      const posting = pending.get(key) ?? [];
      // BM25 saturation over field weights. Repeated words inside one field are counted once.
      posting.push({ id, weight: 2.2 * weight / (1.2 + weight), inName });
      pending.set(key, posting);
    }
  });

  // Keep the immutable posting data contiguous and release the construction arrays.
  const index = new Map<string, { start: number; end: number }>();
  const postingCount = [...pending.values()].reduce((sum, postings) => sum + postings.length, 0);
  const docIds = new Uint32Array(postingCount);
  const scores = new Float32Array(postingCount);
  let offset = 0;
  for (const [key, postings] of pending) {
    index.set(key, { start: offset, end: offset + postings.length });
    for (const { id, weight, inName } of postings) {
      docIds[offset] = id * 2 + Number(inName);
      scores[offset] = weight;
      offset++;
    }
  }
  pending.clear();

  function calculateEvidence(query: string) {
    const { words, grams, concepts: labels } = features(query);
    const evidence = new Map<number, { raw: number; strong: number; trigrams: number; names: number; wordMatches: number; text: string[] }>();
    let available = 0;
    for (const key of [...words, ...grams, ...labels]) {
      const { start, end } = index.get(key) ?? { start: 0, end: 0 };
      const frequency = end - start;
      const gram = key.startsWith("2:") || key.startsWith("3:");
      const trigram = key.startsWith("3:");
      const concept = key.startsWith("concept:");
      const idf = Math.log1p((documents.length - frequency + .5) / (frequency + .5));
      const weight = (gram ? (trigram ? 0.43 : 0.16) : concept ? .67 : 1) * Math.min(frequency ? 4 : 2.6, idf);
      available += weight * (gram && !frequency ? .50 : 1);
      for (let position = start; position < end; position++) {
        const id = docIds[position] >>> 1;
        const inName = (docIds[position] & 1) !== 0;
        const fieldWeight = scores[position];
        const hit = evidence.get(id) ?? { raw: 0, strong: 0, trigrams: 0, names: 0, wordMatches: 0, text: [] };
        hit.raw += weight * fieldWeight;
        hit.strong += Number(!gram);
        hit.trigrams += Number(trigram);
        hit.names += Number(inName && !gram);
        hit.wordMatches += Number(!gram && !concept);
        if (!gram && !concept && hit.text.length < 4) hit.text.push(key);
        evidence.set(id, hit);
      }
    }
    return { evidence, available, wordCount: words.size, words, grams, concepts: labels };
  }
  let previous: { query: string; evidence: ReturnType<typeof calculateEvidence> } | undefined;
  function retrieve(query: string) {
    if (previous?.query === query) return previous.evidence;
    const evidence = calculateEvidence(query);
    previous = { query, evidence };
    return evidence;
  }
  return {
    retrieve, equivalents: concepts.equivalents,
    indexSize: { lexicalKeys: index.size, postingCount, postingBytes: docIds.byteLength + scores.byteLength },
  };
}

