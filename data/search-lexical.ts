import { createConceptMatcher } from "./search-language.ts";

type LexicalDocument = {
  slug?: string;
  name: string;
  nameJa: string;
  aliases: readonly string[];
  description: string;
  context?: string;
  topics?: readonly string[];
};
type Posting = { id: number; weight: number; inName: boolean };

const stopwords = new Set([
  "それぞれ", "これ", "それ", "そう", "あと", "とき", "よう", "ほしい", "したい", "ため", "こと",
  "できる", "でき", "使う", "つかう", "した", "して", "する", "あり", "ある", "なる", "なり",
  "とし", "ない", "なく", "たい", "場合", "やり方", "作り方", "書き方", "手順", "つくる", "作る",
  "わから", "ひとつ", "どれ", "どの", "もの", "から", "まで", "だけ", "など", "ので", "のに",
  "ように", "として", "について", "における", "という", "いる", "れる", "られる",
  "させる", "せる", "させ", "まし", "ます", "です", "でも", "では", "には",
  "とは", "へは", "より", "ほど", "くらい", "ぐらい", "ながら", "つつ",
  "方法", "言葉", "ことば", "感じ", "ところ", "やつ", "うまく", "なんか", "ちょっと",
]);
const meaningfulSingle = new Set("幅色親子行列値枠欄縦横丸円秒数字表端影音線窓層鍵型順逆右左上下中内外角段帯底間隙幕棒星点矢指紙面絵図文語名箱札軸");
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("ja", { granularity: "word" }) : undefined;
const japanese = /[\p{Script=Hiragana}\p{Script=Han}ー]+/gu;
const katakanaRun = /[ァ-ヶー]{2,}/gu;
const kanjiRun = /\p{Script=Han}{2,}/gu;
const asciiIdent = /[a-z][a-z0-9_-]{1,}/gu;
const kanjiDigits: Record<string, string> = { 〇: "0", 一: "1", 二: "2", 三: "3", 四: "4", 五: "5", 六: "6", 七: "7", 八: "8", 九: "9" };

function normalizeDigits(text: string) {
  return text.replace(/([一二三四五六七八九])?十([一二三四五六七八九])?/gu, (_, tens, ones) =>
    String((tens ? Number(kanjiDigits[tens]) : 1) * 10 + (ones ? Number(kanjiDigits[ones]) : 0)))
    .replace(/[〇一二三四五六七八九](?=[つ個件枚行段列文字倍px%])/gu, (d) => kanjiDigits[d] ?? d);
}

function extractWords(rawText: string, normalize: (text: string) => string) {
  const prepared = normalizeDigits(rawText.normalize("NFKC")).toLocaleLowerCase("ja-JP")
    .replace(/作り方|作る|やり方|書き方|手順|したい|するには|ようにする|つくる/gu, " ");
  const result = new Set<string>();
  const segments = segmenter ? [...segmenter.segment(prepared)].filter(({ isWordLike }) => isWordLike)
    .map(({ segment }) => segment) : (prepared.match(/[\p{L}\p{N}]+/gu) ?? []);
  for (const seg of segments) {
    const key = normalize(seg);
    if ((key.length >= 2 || meaningfulSingle.has(key)) && !stopwords.has(key)) result.add(key);
  }
  // Preserve full katakana loanwords (e.g., モーダル, スクロール) and kanji compounds
  for (const match of prepared.matchAll(katakanaRun)) {
    const key = normalize(match[0]);
    if (key.length >= 2 && !stopwords.has(key)) result.add(key);
  }
  for (const match of prepared.matchAll(kanjiRun)) {
    const key = match[0];
    if (key.length <= 6 && !stopwords.has(key)) result.add(key);
    // Also index 2-char kanji stems for compound matching (e.g. 文字幅 -> 文字, 幅)
    if (key.length >= 3) {
      for (const ch of key) {
        if (meaningfulSingle.has(ch)) result.add(ch);
      }
    }
  }
  for (const match of prepared.matchAll(asciiIdent)) {
    result.add(match[0]);
  }
  return result;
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

  function features(rawText: string) {
    const normalized = normalize(normalizeDigits(rawText));
    const content = normalized.replace(/作り方|作る|やり方|書き方|手順|したい|するには|ようにする|つくる/gu, " ");
    return { words: extractWords(rawText, normalize), grams: ngrams(content), concepts: concepts.expand(content) };
  }

  const weightsByField = [3.6, 2.5, 1.6, 1.0];
  const fields = documents.map(({ name, nameJa, aliases, description, context }) => [
    features(name + " " + nameJa),
    features(aliases.join(" ")),
    features(description),
    features(context ?? ""),
  ]);
  const averageWords = weightsByField.map((_, field) =>
    fields.reduce((sum, row) => sum + row[field].words.size, 0) / Math.max(1, fields.length));

  // Precompute lightweight domain & contrastive axis tags per document
  const docAxes = documents.map((doc) => {
    const idText = normalize(`${doc.slug ?? ""} ${doc.name} ${doc.nameJa}`);
    const topics = new Set(doc.topics ?? []);
    return {
      isCss: topics.has("CSS") || (doc.slug?.startsWith("css-") ?? false),
      isHtml: topics.has("HTML") || (doc.slug?.startsWith("html-") ?? false),
      isJs: topics.has("JavaScript") || (doc.slug?.startsWith("js-") ?? false),
      isSvg: (doc.slug?.startsWith("svg-") ?? false) || /\bsvg\b/u.test(idText),
      isUi: topics.has("UI・Webパーツ"),
      isFix: topics.has("エラー・トラブル解決") || (doc.slug?.startsWith("fix-") ?? false),
      isRecipe: topics.has("実務向けレシピ") || (doc.slug?.startsWith("recipe-") ?? false),
      isMax: /\bmax[-_]?|\bmax\b|上限|最大/u.test(idText) && !/\bmin[-_]?|\bminmax\b/u.test(idText),
      isMin: /\bmin[-_]?|\bmin\b|下限|最小/u.test(idText) && !/\bmax[-_]?|\bminmax\b/u.test(idText),
      isMargin: /margin|外側.*余白/u.test(idText) && !/padding/u.test(idText),
      isPadding: /padding|内側.*余白/u.test(idText) && !/margin/u.test(idText),
      isRow: /\brow\b|rows|-row|行(?:ごと|の|に|を)/u.test(idText) && !/column|列/u.test(idText),
      isCol: /column|列(?:ごと|の|に|を|幅|数)/u.test(idText) && !/\brow\b|rows|-row|行/u.test(idText),
      isMask: /\bmask\b|ますく|段階的.*透過/u.test(idText) && !/clip/u.test(idText),
      isClip: /\bclip\b|切り抜|切り取/u.test(idText) && !/mask/u.test(idText),
      isUl: doc.slug === "html-ul" || /順番のない|箇条書き/u.test(idText) && !/\bol\b|番号付き/u.test(idText),
      isOl: doc.slug === "html-ol" || /番号付き|順番のある/u.test(idText) && !/\bul\b/u.test(idText),
      isKeyDown: /keydown|キーを押/u.test(idText) && !/keyup|離/u.test(idText),
      isKeyUp: /keyup|キーを離|離した/u.test(idText) && !/keydown/u.test(idText),
      isFirst: /first[-_]|先頭|最初/u.test(idText) && !/last[-_]|末尾|最後/u.test(idText),
      isLast: /last[-_]|末尾|最後/u.test(idText) && !/first[-_]|先頭|最初/u.test(idText),
      isSpan: doc.slug === "html-span",
      isParagraph: doc.slug === "html-p",
      isDiv: doc.slug === "html-div",
    };
  });

  fields.forEach((row, id) => {
    const weights = new Map<string, { weight: number; inName: boolean }>();
    row.forEach(({ words, grams, concepts }, field) => {
      if (field === 3 && words.size === 0 && grams.size === 0 && concepts.length === 0) return;
      const lengthNorm = 0.72 + 0.28 * words.size / Math.max(1, averageWords[field]);
      const weight = weightsByField[field] / lengthNorm;
      for (const key of [...words, ...grams, ...concepts]) {
        const existing = weights.get(key);
        weights.set(key, { weight: (existing?.weight ?? 0) + weight, inName: field === 0 || Boolean(existing?.inName) });
      }
    });
    for (const [key, { weight, inName }] of weights) {
      const posting = pending.get(key) ?? [];
      // BM25 saturation over field weights. Repeated words inside one field are counted once.
      posting.push({ id, weight: 2.3 * weight / (1.3 + weight), inName });
      pending.set(key, posting);
    }
  });

  // Keep the immutable posting data contiguous and release the construction arrays.
  const index = new Map<string, { start: number; end: number }>();
  const prefixBuckets = new Map<string, string[]>();
  const postingCount = [...pending.values()].reduce((sum, postings) => sum + postings.length, 0);
  const docIds = new Uint32Array(postingCount);
  const scores = new Float32Array(postingCount);
  let offset = 0;
  for (const [key, postings] of pending) {
    index.set(key, { start: offset, end: offset + postings.length });
    if (!key.startsWith("2:") && !key.startsWith("3:") && !key.startsWith("concept:") && key.length >= 2) {
      for (const prefixKey of new Set([key[0], key.slice(0, 2)])) {
        const list = prefixBuckets.get(prefixKey);
        if (list) list.push(key);
        else prefixBuckets.set(prefixKey, [key]);
      }
    }
    for (const { id, weight, inName } of postings) {
      docIds[offset] = id * 2 + Number(inName);
      scores[offset] = weight;
      offset++;
    }
  }
  pending.clear();

  function expandTrailingPrefix(rawQuery: string, words: Set<string>): { extraKeys: [string, number][]; trailingOov: Set<string> } {
    const extraKeys: [string, number][] = [];
    const trailingOov = new Set<string>();
    const norm = normalize(normalizeDigits(rawQuery)).trim();
    if (norm.length < 2) return { extraKeys, trailingOov };
    // Split on spaces and common Japanese particles/boundaries to isolate the truly trailing incomplete word
    const pieces = norm.split(/(?:[\s、。]|を|が|に|で|は|の|も|と|へ|だけ|から|まで|って|して|ると|たら|とき)+/u).filter(Boolean);
    const lastPiece = pieces.at(-1) ?? "";
    const segs = segmenter ? [...segmenter.segment(lastPiece)].filter(({ isWordLike }) => isWordLike).map(({ segment }) => segment) : [lastPiece];
    const tail = (segs.at(-1) ?? lastPiece).slice(-8);
    if (!tail) return { extraKeys, trailingOov };
    // Try completing an unfinished trailing token (or trailing 1-3 char fragment of a compound like 画面遷 -> 画面 + 遷移)
    const candidates: string[] = [];
    const tailPosting = index.get(tail);
    const tailDf = tailPosting ? tailPosting.end - tailPosting.start : 0;
    const trailingKanaRaw = /[ァ-ヶー]{2,4}$/u.test(rawQuery.trim());
    if (!tailPosting || (tail.length === 1 && /^\p{Script=Han}$/u.test(tail)) || (trailingKanaRaw && tailDf < 15)) {
      candidates.push(tail);
      if (!tailPosting && words.has(tail)) trailingOov.add(tail);
    }
    if (lastPiece !== tail && !index.has(lastPiece)) {
      for (const splitLen of [1, 2, 3]) {
        if (lastPiece.length > splitLen) {
          const head = lastPiece.slice(0, lastPiece.length - splitLen);
          const frag = lastPiece.slice(lastPiece.length - splitLen);
          if (head.length >= 2 && index.has(head) && !index.has(frag)) {
            if (!words.has(head)) extraKeys.push([head, 1.0]);
            if (!candidates.includes(frag)) candidates.push(frag);
            if (words.has(lastPiece)) trailingOov.add(lastPiece);
            break;
          }
        }
      }
    }
    if (!candidates.length && tail.length >= 2 && !index.has(tail)) candidates.push(tail);
    if (tail.length >= 2) {
      // Also allow prefix completion if tail is a short 1-2 char kanji/kana stem (e.g. 非 -> 非表示, ぼか -> ぼかし)
      for (const splitLen of [1, 2]) {
        if (tail.length > splitLen) {
          const head = tail.slice(0, tail.length - splitLen);
          const frag = tail.slice(tail.length - splitLen);
          if (head.length >= 2 && index.has(head) && !index.has(frag)) {
            if (!words.has(head)) extraKeys.push([head, 1.0]);
            if (!candidates.includes(frag)) candidates.push(frag);
            if (words.has(tail)) trailingOov.add(tail);
            break;
          }
        }
      }
    }
    const seen = new Set<string>(words);
    for (const frag of candidates) {
      if (frag.length === 1 && /^\p{Script=Hiragana}$/u.test(frag)) continue;
      const bucketKey = frag.length >= 2 ? frag.slice(0, 2) : frag[0];
      const matches = (prefixBuckets.get(bucketKey) ?? [])
        .filter((word) => word.length > frag.length && word.length <= frag.length + 5 && word.startsWith(frag) && !seen.has(word))
        .sort((a, b) => ((index.get(b)?.end ?? 0) - (index.get(b)?.start ?? 0)) - ((index.get(a)?.end ?? 0) - (index.get(a)?.start ?? 0)) || a.length - b.length)
        .slice(0, 6);
      if (matches.length) {
        const weightFactor = 1.05 / Math.sqrt(matches.length);
        for (const word of matches) {
          seen.add(word);
          extraKeys.push([word, weightFactor]);
          if (matches.length <= 4) {
            for (const cKey of concepts.expand(word)) {
              if (!seen.has(cKey)) {
                seen.add(cKey);
                extraKeys.push([cKey, 0.95 / Math.sqrt(matches.length)]);
              }
            }
          }
        }
      }
    }
    return { extraKeys, trailingOov };
  }

  function calculateEvidence(rawQuery: string, partial = false) {
    const { words, grams, concepts: labels } = features(rawQuery);
    const normQuery = normalize(normalizeDigits(rawQuery));
    const { extraKeys, trailingOov } = partial ? expandTrailingPrefix(rawQuery, words) : { extraKeys: [], trailingOov: new Set<string>() };
    const evidence = new Map<number, {
      raw: number; strong: number; trigrams: number; names: number;
      wordMatches: number; conceptMatches: number; text: string[];
    }>();
    let available = 0;
    let strictAvailable = 0;
    let knownWords = 0;
    let totalWords = 0;
    let oovWords = 0;
    const allTerms: [string, number][] = [
      ...[...words, ...grams, ...labels].map((k): [string, number] => [k, 1.0]),
      ...extraKeys,
    ];
    for (const [key, scale] of allTerms) {
      const { start, end } = index.get(key) ?? { start: 0, end: 0 };
      const frequency = end - start;
      const gram = key.startsWith("2:") || key.startsWith("3:");
      const trigram = key.startsWith("3:");
      const concept = key.startsWith("concept:");
      if (!gram && !concept && scale === 1.0) {
        totalWords++;
        if (frequency > 0) knownWords++;
        else if (!trailingOov.has(key)) oovWords++;
      }
      const idf = Math.log1p((documents.length - frequency + .5) / (frequency + .5));
      const rareTechBoost = !gram && !concept && frequency > 0 && frequency <= 20 && /^[a-z][a-z0-9_-]{2,}$/u.test(key) ? 1.45 : 1.0;
      const baseWeight = (gram ? (trigram ? 0.38 : 0.14) : concept ? 0.88 : rareTechBoost) * scale;
      const weight = baseWeight * Math.min(frequency ? 4.2 : 2.0, idf);
      // Do not heavily penalize queries that contain domain-neutral OOV nouns (e.g. "会員番号", "売上")
      if (!(trailingOov.has(key) && frequency === 0)) {
        available += frequency ? weight : weight * (gram ? 0.12 : 0.25);
        strictAvailable += weight * (gram && !frequency ? 0.50 : 1.5);
      }
      for (let position = start; position < end; position++) {
        const id = docIds[position] >>> 1;
        const inName = (docIds[position] & 1) !== 0;
        const fieldWeight = scores[position];
        const hit = evidence.get(id) ?? { raw: 0, strong: 0, trigrams: 0, names: 0, wordMatches: 0, conceptMatches: 0, text: [] };
        hit.raw += weight * fieldWeight;
        hit.strong += Number(!gram);
        hit.trigrams += Number(trigram);
        hit.names += Number(inName && !gram);
        hit.wordMatches += Number(!gram && !concept);
        hit.conceptMatches += Number(concept);
        if (!gram && !concept && hit.text.length < 4) hit.text.push(key);
        evidence.set(id, hit);
      }
    }

    // Soft domain & contrastive axis refinement
    const qSvg = /\bsvg\b|べくたー|べくた|図形/u.test(normQuery);
    const qCss = /\bcss\b|すたいる/u.test(normQuery) && !/\b(?:javascript|js)\b/u.test(normQuery);
    const qHtml = /\bhtml\b|まーくあっぷ|たぐ(?:で|を|の)/u.test(normQuery) && !/\b(?:javascript|js|css)\b/u.test(normQuery);
    const qJs = /\b(?:javascript|js)\b|配列|関数|いべんと|非同期/u.test(normQuery) && !/\bcss\b/u.test(normQuery);
    const qFix = /効か|動か|反応し|崩れ|壊れ|文字化け|二重に|原因|解決|防ぐ|押し出され|えらー|失敗|はみ出|埋もれ|勝手|できな|残る|直[すし]/u.test(normQuery);
    const qMax = /上限|最高値|最大|伸びない|超えない|広がりすぎ|頭打ち/u.test(normQuery) && !/下限|最小|最低/u.test(normQuery);
    const qMin = /下限|最小|最低値|確保|縮みすぎ|下回らない/u.test(normQuery) && !/上限|最大|最高/u.test(normQuery);
    const qMargin = /外側.{0,4}余白|要素の外|まーじん/u.test(normQuery) && !/内側|ぱでぃんぐ/u.test(normQuery);
    const qPadding = /内側.{0,4}余白|枠の内|ぱでぃんぐ/u.test(normQuery) && !/外側|まーじん/u.test(normQuery);
    const qRow = /(?:行|段)(?:ごと|の|を|に|分)|複数行|新しい行/u.test(normQuery) && !/列(?:ごと|の|を|に|幅|数)|複数列/u.test(normQuery);
    const qCol = /列(?:ごと|の|を|に|幅|数)|複数列|何列|からむ/u.test(normQuery) && !/(?:行|段)(?:ごと|の|を|に|分)|複数行/u.test(normQuery);
    const qMask = /段階的.{0,4}透過|少しずつ透明|徐々に透明|溶か|ますく/u.test(normQuery);
    const qClip = /切り抜|切り取|内側.{0,6}だけ見せ|輪郭.{0,4}切/u.test(normQuery) && !/少しずつ透明|溶か|切らない|切りたくない/u.test(normQuery);
    const qUl = /順番.{0,4}(?:関係なく|ない)|先頭に点|黒点|箇条書き/u.test(normQuery) && !/番号付き|連番/u.test(normQuery);
    const qOl = /番号付き|連番|順番.{0,4}ある/u.test(normQuery) && !/順番.{0,4}(?:関係なく|ない)/u.test(normQuery);
    const qKeyUp = /きー.{0,10}離|手を離|離した/u.test(normQuery) && !/押した瞬間|押下/u.test(normQuery);
    const qKeyDown = /きー.{0,10}押|押し込/u.test(normQuery) && !/離した|手を離/u.test(normQuery);
    const qFirst = /先頭|最初.{0,4}(?:項目|要素|子|行|一つ)|1番目|一番目/u.test(normQuery) && !/末尾|最後/u.test(normQuery);
    const qLast = /末尾|最後.{0,4}(?:項目|要素|子|行|一つ)|一番後ろ/u.test(normQuery) && !/先頭|最初/u.test(normQuery);
    const qNoBreakInline = /段落を分け|改行.{0,4}(?:しない|せず)|文章中の一部分|一部だけ/u.test(normQuery);
    const qParagraph = /一段落|意味的な.*段落|段落を囲/u.test(normQuery);
    const qDiv = /意味.{0,6}(?:増やさず|加えず|持たず).{0,16}(?:ぐるーぷ|まとめ|囲)/u.test(normQuery);

    for (const [id, hit] of evidence) {
      const ax = docAxes[id];
      let factor = 1.0;
      if (qSvg) factor *= ax.isSvg ? 1.24 : ax.isJs ? 0.82 : 0.92;
      if (qCss) factor *= ax.isCss ? 1.12 : ax.isJs && !ax.isUi ? 0.86 : 1.0;
      if (qHtml) factor *= ax.isHtml ? 1.12 : ax.isJs && !ax.isUi ? 0.88 : 1.0;
      if (qJs) factor *= ax.isJs ? 1.10 : ax.isCss && !ax.isUi ? 0.88 : 1.0;
      if (qFix && ax.isFix) factor *= 1.18;
      else if (!qFix && ax.isFix) factor *= 0.84;
      if (qMax) factor *= ax.isMax ? 1.25 : ax.isMin ? 0.72 : 1.0;
      if (qMin) factor *= ax.isMin ? 1.25 : ax.isMax ? 0.72 : 1.0;
      if (qMargin) factor *= ax.isMargin ? 1.25 : ax.isPadding ? 0.72 : 1.0;
      if (qPadding) factor *= ax.isPadding ? 1.25 : ax.isMargin ? 0.72 : 1.0;
      if (qRow) factor *= ax.isRow ? 1.18 : ax.isCol ? 0.82 : 1.0;
      if (qCol) factor *= ax.isCol ? 1.18 : ax.isRow ? 0.82 : 1.0;
      if (qMask) factor *= ax.isMask ? 1.30 : ax.isClip ? 0.75 : 1.0;
      if (qClip) factor *= ax.isClip ? 1.25 : ax.isMask ? 0.78 : 1.0;
      if (qUl) factor *= ax.isUl ? 1.28 : ax.isOl ? 0.75 : 1.0;
      if (qOl) factor *= ax.isOl ? 1.28 : ax.isUl ? 0.75 : 1.0;
      if (qKeyUp) factor *= ax.isKeyUp ? 1.25 : ax.isKeyDown ? 0.80 : 1.0;
      if (qKeyDown) factor *= ax.isKeyDown ? 1.18 : ax.isKeyUp ? 0.80 : 1.0;
      if (qFirst) factor *= ax.isFirst ? 1.18 : ax.isLast ? 0.82 : 1.0;
      if (qLast) factor *= ax.isLast ? 1.18 : ax.isFirst ? 0.82 : 1.0;
      if (qNoBreakInline && ax.isSpan) factor *= 1.30;
      if (qParagraph && ax.isParagraph) factor *= 1.30;
      if (qDiv && ax.isDiv) factor *= 1.30;
      // Reward breadth of distinct strong matches (words + concepts)
      if (hit.strong >= 3) factor *= 1 + Math.min(0.18, (hit.strong - 2) * 0.045);
      hit.raw *= factor;
    }

    return { evidence, available, strictAvailable, knownWords, totalWords, oovWords, wordCount: words.size, words, grams, concepts: labels };
  }
  let previous: { query: string; partial: boolean; evidence: ReturnType<typeof calculateEvidence> } | undefined;
  function retrieve(query: string, rawQuery?: string, partial = false) {
    const cacheKey = rawQuery ?? query;
    if (previous?.query === cacheKey && previous.partial === partial) return previous.evidence;
    const evidence = calculateEvidence(cacheKey, partial);
    previous = { query: cacheKey, partial, evidence };
    return evidence;
  }
  return {
    retrieve, equivalents: concepts.equivalents,
    indexSize: { lexicalKeys: index.size, postingCount, postingBytes: docIds.byteLength + scores.byteLength },
  };
}

