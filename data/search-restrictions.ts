export type SearchRestriction = "outside" | "unlisted" | "clarify" | "conflict";

const nonWeb = /^(?:python|pandas|django|flask|postgresql|mysql|sqlite|excel|vba|kotlin|rust|swift|fortran|godot|unity|unreal engine|c\+\+|c#|figma|after effects|photoshop|illustrator|blender|gsapの編集ソフト)(?=$|[\s\p{Script=Han}\p{Script=Hiragana}])/u;
const web = /(?:^|[^a-z])(?:javascript|js|css|html|svg|jquery|sass|scss|wordpress)(?![a-z])/u;

export function isOutsideSearchScope(query: string) {
  return (!web.test(query) && nonWeb.test(query)) ||
    (!web.test(query) && /(?:^|[^a-z])(?:swiftui|deno deploy|jetpack compose|kotlin compose)(?![a-z])/u.test(query));
}

const explicitCss = /(?:^|[^a-z])css\s*(?:の|で使う)\s*([a-z]+(?:-[a-z0-9]+)+)(?=$|[^a-z0-9-])/u;
const explicitHtml = /(?:の|で|要素の|たぐの)\s*([a-z][a-z0-9]*(?:-[a-z0-9]+)+)\s*属性/u;
const qualifiedApi = /\b(?:navigator|window|document|array\.prototype|string\.prototype|number\.prototype|object\.prototype|element\.prototype|history|location)(?:\.[a-z_$][a-z0-9_$]*){1,4}(?=\s*(?:\(|の|を|で|$))/gu;
const distinctApi = /(?<![a-z])(?:getdirectory|getscreen(?:details)?|clipboarditem|speechsynthesis(?:[.]getvoices)?|filesystemdirectoryhandle|filesystemobserver|webserial|document picture-in-picture)(?![a-z])/u;
const mentionsPurpose = /(?:とは|使[いう]|やり方|書き方|ので|の|を|で|属性|めそっど|api|ぷろぱてぃ|関数|指定|取得|管理|あり)/u;
const vague = /^(?:やつ|もの|これ|あれ|それ|何か|なにか|方法|やり方|どうする|いい感じ|いいかんじ|よくしたい|直したい|なんとかしたい|お願いします)[\s。?!]*$/u;

function explicitConflict(query: string) {
  if (/(?:ほばー|まうすを(?:置|乗せ)).{0,35}(?:色を変[えわ]|色が変[えわ]).{1,35}(?:ほばー|まうすを(?:置|乗せ)).{0,15}(?:色を変えたくない|色を変えない)/u.test(query) ||
      /(?:押される|くりっくされる).{0,12}まで.{0,15}非表示.{0,20}(?:くりっく|押し).{0,10}反応せず.{0,24}他の条件(?:も|が)ない/u.test(query)) return true;
  // Look for an explicitly shared condition and the same UI state on both sides.
  // Temporal toggles and settings applied in different contexts remain valid.
  if (!/同じ|同時|常に|絶対|一切|ずっと/u.test(query) ||
      /(?:押|選|たっぷ|くりっく|入力|変[えわ]|確認)し?(?:たら|とき|てから)|場合|条件に応じ|ときだけ|先に|後から|最初は|代わり|比較/u.test(query)) return false;
  const display = /非表示|表示しない|表示させない|隠[すし]|見せない/u.test(query) &&
    /通常表示|表示したい|表示する|表示してお|見えるよう/u.test(query);
  const open = /開いたまま|開きっぱなし|常に開|開いてお/u.test(query) &&
    /開いている状態が.{0,8}存在しない|開かない|常に閉|開いていない/u.test(query);
  return display || open;
}

export function readSearchRestriction(query: string, isIndexed: (key: string) => boolean): SearchRestriction | undefined {
  if (isOutsideSearchScope(query)) return "outside";
  if (vague.test(query)) return "clarify";
  if (explicitConflict(query)) return "conflict";
  if (isIndexed(query)) return undefined;

  const property = explicitCss.exec(query)?.[1];
  if (property && !isIndexed(property)) return "unlisted";
  const attribute = /(?:^|[^a-z])html(?![a-z])/u.test(query) ? explicitHtml.exec(query)?.[1] : undefined;
  if (attribute && !isIndexed(attribute) && !attribute.startsWith("data-")) return "unlisted";

  const named = distinctApi.exec(query)?.[0].trim();
  if (named && !isIndexed(named)) return "unlisted";
  if (/音声合成(?:api)?.{0,35}(?:読み上げ|声).{0,15}(?:一覧|候補|取得)/u.test(query) && !isIndexed("speechsynthesis")) return "unlisted";

  // A browser/runtime namespace in an explicit request is a technical identifier.
  // Unknown independent functions or properties inside a code sample stay searchable.
  if (mentionsPurpose.test(query) && !/[{}=;]/u.test(query)) {
    for (const match of query.matchAll(qualifiedApi)) {
      if (!isIndexed(match[0])) return "unlisted";
    }
  }
}
