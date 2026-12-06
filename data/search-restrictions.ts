export type SearchRestriction = "outside" | "unlisted" | "clarify" | "conflict";

const nonWebStart = /^(?:python|pandas|django|flask|postgresql|mysql|sqlite|oracle|mongodb|redis|excel|vba|kotlin|rust|swift|fortran|godot|unity|unreal engine|c\+\+|c#|figma|after effects|photoshop|illustrator|blender|linux|systemd|docker|kubernetes|terraform|ansible|nginx|apache|powershell|bash|zsh|ruby|rails|php|laravel|java|spring|golang|scala|elixir|dart|flutter|react native|electron|tauri|gsapの編集ソフト)(?=$|[\s\p{Script=Han}\p{Script=Hiragana}])/u;
const nonWebAnywhere = /(?:^|[^a-z])(?:swiftui|deno deploy|jetpack compose|kotlin compose|systemd|docker compose|kubernetes|postgresql|mysql|sqlite|oracle|pandas|django|flask|unreal engine|after effects|illustrator|photoshop|blender|react native|flutter|c\+\+|c#|vba|excel(?:関数|まくろ)?)(?![a-z])/u;
const web = /(?:^|[^a-z])(?:javascript|js|css|html|svg|jquery|sass|scss|wordpress)(?![a-z])/u;

export function isOutsideSearchScope(query: string) {
  return (!web.test(query) && nonWebStart.test(query)) ||
    (!web.test(query) && nonWebAnywhere.test(query)) ||
    (!web.test(query) && /(?:^|[^a-z])select文|分析関数|ストアドプロシージャ|sql(?:で|の|文)/u.test(query));
}

const explicitCss = /(?:^|[^a-z])css\s*(?:の|で使う|ぷろぱてぃ(?:の)?)\s*([a-z]+(?:-[a-z0-9]+)+)(?=$|[^a-z0-9-])/u;
const explicitCssTrailing = /(?<![a-z0-9-])([a-z]+(?:-[a-z0-9]+)+)\s*(?:ぷろぱてぃ|という(?:css|指定))/u;
const explicitHtmlBefore = /(?:の|で|要素の|たぐの|属性)\s*([a-z][a-z0-9]*(?:-[a-z0-9]+)+)(?:\s*属性|(?=\s*(?:を|に|で|は|$)))/u;
const explicitHtmlAfter = /(?<![a-z0-9-])([a-z][a-z0-9]*(?:-[a-z0-9]+)+)\s*属性/u;
const qualifiedApi = /\b(?:navigator|window|document|array\.prototype|string\.prototype|number\.prototype|object\.prototype|element\.prototype|event\.prototype|date\.prototype|history|location|intl|math|promise|reflect|css|url|crypto|performance|screen|storage|console|json)(?:\.[a-z_$][a-z0-9_$]*){1,4}(?=\s*(?:\(|の|を|で|は|が|$))/gu;
const distinctApi = /(?<![a-z])(?:getdirectory|getscreen(?:details)?|clipboarditem|speechsynthesis(?:[.]getvoices)?|filesystemdirectoryhandle|filesystemobserver|web\s*serial|web\s*midi|web\s*nfc|web\s*hid|web\s*usb|web\s*bluetooth|web\s*speech|web\s*audio|web\s*gpu|web\s*xr|web\s*rtc|web\s*authn|web\s*transport|web\s*locks|web\s*codecs|webrtc|webhid|webusb|webgpu|webxr|webgl|webauthn|websocket|background\s*sync|service\s*worker|indexeddb|bluetooth|paymentrequest|mediarecorder|barcodedetector|geolocation|watchposition|ndefreader|speechrecognition|rtcdatachannel|rtcpeerconnection|mediastreamtrackprocessor|broadcastchannel|sharedworker|eyedropper|pushmanager|screen\s*wake\s*lock|wake\s*lock|wakelock|picture-in-picture|gamepad\s*api|badging\s*api|window\s*controls\s*overlay|view\s*transitions?\s*api|navigation\s*api|credential\s*management|contact\s*picker|web\s*share|file\s*system\s*access)(?![a-z])/u;
const namedWebApi = /\b([a-z][a-z0-9-]*(?:\s+[a-z][a-z0-9-]*){0,3})\s+api\b/gu;
const mentionsPurpose = /(?:とは|使[いう]|やり方|書き方|ので|の|を|で|属性|めそっど|api|ぷろぱてぃ|関数|指定|取得|管理|あり|呼[ぶび]|読[むみ]|送[るり])/u;
const vagueExact = /^(?:やつ|もの|これ|あれ|それ|何か|なにか|方法|やり方|どうする|いい感じ|いいかんじ|よくしたい|直したい|なんとかしたい|お願いします)[\s。?!]*$/u;
const vagueSentence = /^(?:なんか|ちょっと|とりあえず|適当に|うまく|うまくなる|いい感じに|いいかんじに|なんか最初のところを|ここを|そこを|ページを|サイトを|画面を|全体を|最初(?:の|を)|ところを|あれを|これを|それを|ああ|こう|そう|\s|の|を|に|が|で|へ|も|て|して|したい|したく|したいです|する|なる|よく|良く|きれい|綺麗|おしゃれ|オシャレ|かっこよく|格好良く|素敵|すてき|直[すし]|整え|いい感じ|いいかんじ|なんとか|どうにか|お願い|おねがい|教えて|おしえて|方法|やり方|やつ|もの|これ|あれ|それ|なにか|何か)+[。?!？]*$/u;
const commonBrandOrTerm = new Set([
  "javascript", "jquery", "wordpress", "devtools", "youtube", "github", "iphone", "ipad", "macos",
  "ios", "android", "windows", "chrome", "safari", "firefox", "edge", "flexbox", "gridlayout",
  "opentype", "webvtt", "scrollspy", "sassscript", "nan", "bigint", "regexp", "nodelist", "formdata",
  "mixedcase", "camelcase", "snakecase", "kebabcase", "pascalcase", "lowercase", "uppercase",
]);
const allowedApiWords = new Set(["web", "dom", "fetch", "history", "storage", "clipboard", "observer", "animation", "animations", "intersection", "resize", "mutation", "url", "intl", "canvas", "popover", "fullscreen", "file", "form", "constraint", "validation", "rest", "json", "http", "browser"]);

function explicitConflict(query: string) {
  if (/(?:ほばー|まうすを(?:置|乗せ)).{0,35}(?:色を変[えわ]|色が変[えわ]).{1,35}(?:ほばー|まうすを(?:置|乗せ)).{0,15}(?:色を変えたくない|色を変えない)/u.test(query) ||
      /(?:押される|くりっくされる).{0,12}まで.{0,15}非表示.{0,20}(?:くりっく|押し).{0,10}反応せず.{0,24}他の条件(?:も|が)ない/u.test(query)) return true;
  if (/排他的/u.test(query) && /同時|同じ/u.test(query)) return true;
  if (/(?:同じ|同一).{0,18}(?:同時|一緒).{0,12}(\d+(?:px|em|rem|%|vw|vh))\s*(?:だけ|のみ).{0,8}(\d+(?:px|em|rem|%|vw|vh))\s*(?:だけ|のみ)/u.test(query)) return true;
  // Look for an explicitly shared condition and the same UI state on both sides.
  // Temporal toggles and settings applied in different contexts remain valid.
  if (!/同じ|同時|常に|絶対|一切|ずっと|排他的/u.test(query) ||
      /(?:押|選|たっぷ|くりっく|入力|変[えわ]|確認)し?(?:たら|とき|てから)|場合|条件に応じ|ときだけ|先に|後から|最初は|代わり|比較/u.test(query)) return false;
  const display = /非表示|表示しない|表示させない|隠[すし]|見せない/u.test(query) &&
    /通常表示|表示したい|表示する|表示してお|見えるよう/u.test(query);
  const open = /開いたまま|開きっぱなし|常に開|開いてお/u.test(query) &&
    /開いている状態が.{0,8}存在しない|開かない|常に閉|開いていない/u.test(query);
  const enable = /(?:無効|操作できない|押せない|入力できない)/u.test(query) &&
    /(?:有効|操作できる|押せる|入力できる|送信できる)/u.test(query) && /同時に|常に/u.test(query);
  return display || open || enable;
}

export function readSearchRestriction(
  query: string,
  isIndexed: (key: string) => boolean,
  rawQuery?: string,
  isNearIndexed?: (key: string) => boolean,
): SearchRestriction | undefined {
  if (isOutsideSearchScope(query)) return "outside";
  if (vagueExact.test(query) || (query.length >= 4 && vagueSentence.test(query))) return "clarify";
  if (explicitConflict(query)) return "conflict";
  if (isIndexed(query)) return undefined;

  const known = (token: string) => isIndexed(token) || Boolean(isNearIndexed?.(token));

  const property = explicitCss.exec(query)?.[1] ?? explicitCssTrailing.exec(query)?.[1];
  if (property && !known(property)) return "unlisted";

  if (/(?:^|[^a-z])html(?![a-z])/u.test(query) || /属性/u.test(query)) {
    const attribute = explicitHtmlBefore.exec(query)?.[1] ?? explicitHtmlAfter.exec(query)?.[1];
    if (attribute && !attribute.startsWith("data-") && !attribute.startsWith("aria-") && !known(attribute)) return "unlisted";
  }

  // Explicit HTML custom/unknown tag like <payment-status-meter>
  for (const match of query.matchAll(/<([a-z][a-z0-9]*(?:-[a-z0-9]+)*)>/gu)) {
    const tag = match[1];
    if (!known("<" + tag + ">") && !known(tag)) return "unlisted";
  }

  // Explicit CSS/Sass at-rule like @ambient-compass
  for (const match of query.matchAll(/(?:^|[\s;{}])(@[a-z][a-z0-9-]{2,})(?=$|[\s;({])/gu)) {
    const rule = match[1];
    if (!known(rule)) return "unlisted";
  }

  const named = distinctApi.exec(query)?.[0].trim();
  if (named && !known(named.replace(/\s+/g, ""))) return "unlisted";
  if (/音声合成(?:api)?.{0,35}(?:読み上げ|声).{0,15}(?:一覧|候補|取得)/u.test(query) && !known("speechsynthesis")) return "unlisted";

  // Explicit "<Name> API" where the named API tokens are not indexed in catalog
  for (const match of query.matchAll(namedWebApi)) {
    const words = match[1].split(/\s+/u).filter((w) => w.length >= 3);
    if (words.length && words.every((w) => !allowedApiWords.has(w) && !known(w))) return "unlisted";
  }

  // Explicit unknown DOM event handler attribute like onpastesectionfinished
  for (const match of query.matchAll(/\b(on[a-z]{6,})\b/gu)) {
    const handler = match[1];
    if (!known(handler) && !known(handler.slice(2))) return "unlisted";
  }

  // Check explicit PascalCase Web API / interface names and camelCase method names in rawQuery
  if (rawQuery && /[\p{Script=Han}\p{Script=Hiragana}]/u.test(query) && !/[{}=;]/u.test(query)) {
    for (const match of rawQuery.matchAll(/\b([A-Z][a-z0-9]+[A-Z][A-Za-z0-9]{2,}|[A-Z]{2,}[a-z][A-Za-z0-9]{3,})\b/g)) {
      const token = match[1].toLowerCase();
      if (commonBrandOrTerm.has(token)) continue;
      if (!known(token)) return "unlisted";
    }
    for (const match of rawQuery.matchAll(/\b([a-z]{2,}[A-Z][A-Za-z0-9]{3,})\b/g)) {
      const token = match[1].toLowerCase();
      if (commonBrandOrTerm.has(token)) continue;
      if (!known(token)) return "unlisted";
    }
  }

  // A browser/runtime namespace in an explicit request is a technical identifier.
  // Unknown independent functions or properties inside a code sample stay searchable.
  if (mentionsPurpose.test(query) && !/[{}=;]/u.test(query)) {
    for (const match of query.matchAll(qualifiedApi)) {
      if (!known(match[0])) return "unlisted";
    }
  }
}
