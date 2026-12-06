export const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase("ja-JP")
  .replace(/[ァ-ヶ]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 96))
  .replace(/[‐‑‒–—−]/g, "-").replace(/\s+/gu, " ").trim();

export const readSearchConditions = (query: string) => {
  const key = normalize(query);
  return {
    noJavaScript: /(?:javascript|java\s+script|js|じゃばすくりぷと)\s*(?:を|は)?\s*(?:(?:一行|1行|一つ|ひとつ|一切)も?\s*)?(?:なし|抜き|使わ[ずな]|不要|書か[ずな])|(?:css|html)\s*(?:だけ|のみ)/u.test(key),
    conceal: /表示(?:しない|したくない|させない)|出(?:さない|したくない)|非表示|隠[さしす]|消(?:す|したい)|見せない|れいあうとから.{0,8}外[すし]/u.test(key),
    stopScroll: /(?:すくろーる|背景が動).{0,10}(?:止め|させない|しない|禁止|固定|防)/u.test(key),
    smallScreen: /(?:すまほ|すまーとふぉん|もばいる|携帯|狭い画面)(?:のとき|の時|の幅|で|用)?\s*(?:だけ|のみ)/u.test(key),
    largeScreen: /(?:pc|ぱそこん|ですくとっぷ|広い画面)(?:のとき|の時|の幅|で|用)?\s*(?:だけ|のみ)/u.test(key),
  };
};

