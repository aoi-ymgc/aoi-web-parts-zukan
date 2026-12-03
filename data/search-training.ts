const sequence = /[\p{Script=Han}\p{Script=Hiragana}ー]+|[a-z][\w-]+/gu;
export function learnQueryFeatures(text: string) {
  const features = new Set<string>();
  for (const [word] of text.matchAll(sequence)) {
    if (/^[a-z]/.test(word)) {
      features.add(word);
      continue;
    }
    for (let at = 0; at < word.length - 1; at++) {
      for (let n = 2; n <= 4 && at + n <= word.length; n++) {
        const span = word.slice(at, at + n);
        if (span.length >= 3 || /[\p{Script=Han}ー]/u.test(span)) features.add(span);
      }
    }
  }
  return features;
}

