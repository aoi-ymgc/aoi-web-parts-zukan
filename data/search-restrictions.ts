export type SearchRestriction = "outside" | "unlisted" | "clarify" | "conflict";

const nonWebStart = /^(?:python|pandas|django|flask|postgresql|mysql|sqlite|oracle|mongodb|redis|excel|vba|kotlin|rust|swift|fortran|godot|unity|unreal engine|c\+\+|c#|figma|after effects|premiere pro|davinci resolve|final cut|photoshop|illustrator|indesign|blender|canva|sketch|powerpoint|linux|systemd|docker|kubernetes|terraform|ansible|nginx|apache|powershell|bash|zsh|ruby|rails|php|laravel|java|spring|golang|scala|elixir|dart|flutter|react native|electron|tauri|graphql|prisma|firebase|supabase|git|gsapの編集ソフト)(?=$|[\s\p{Script=Han}\p{Script=Hiragana}])/u;
const nonWebAnywhere = /(?:^|[^a-z])(?:swiftui|deno deploy|jetpack compose|kotlin compose|systemd|docker|kubernetes|terraform|postgresql|mysql|sqlite|oracle|mongodb|redis|pandas|django|flask|unreal engine|after effects|premiere pro|davinci resolve|final cut|illustrator|photoshop|indesign|blender|react native|flutter|c\+\+|c#|vba|excel(?:関数|まくろ)?|graphql|prisma|git(?:の|で|\s+(?:rebase|merge|commit|push|pull|cherry-pick|reset|stash|branch)))(?![a-z])/u;
const web = /(?:^|[^a-z])(?:javascript|js|css|html|svg|jquery|sass|scss|wordpress)(?![a-z])/u;

const htmlRubyContext = /^(?:ruby)$|るび|ふりがな|振り仮名|読み仮名|囲い文字|要素|たぐ|<ruby|\brp\b|\brt\b/u;

export function isOutsideSearchScope(query: string) {
  // The catalog covers only these read-only Git workflows, not arbitrary Git subcommands.
  if (/^git\s+(?:status(?:\s+(?:--short|-s))?|diff(?:\s+--(?:staged|cached))?)$/u.test(query) ||
      (/^git(?:で|の)/u.test(query) && /変更|差分/u.test(query) && /見る|見たい|確認|一覧|比較/u.test(query))) return false;
  if (/^ruby(?=$|[\s\p{Script=Han}\p{Script=Hiragana}])/u.test(query) && htmlRubyContext.test(query)) return false;
  return (!web.test(query) && nonWebStart.test(query)) ||
    (!web.test(query) && nonWebAnywhere.test(query)) ||
    (!web.test(query) && /(?:^|[^a-z])select文|分析関数|ストアドプロシージャ|sql(?:で|の|文)/u.test(query));
}

const explicitCss = /(?:^|[^a-z])css\s*(?:の|で使う|ぷろぱてぃ(?:の)?)\s*([a-z]+(?:-[a-z0-9]+)+)(?=$|[^a-z0-9-])/u;
const explicitCssTrailing = /(?<![a-z0-9-])([a-z]+(?:-[a-z0-9]+)+)\s*(?:ぷろぱてぃ|という(?:css|指定))/u;
const explicitCssPseudo = /(?:^|[^a-z0-9])(::?[a-z][a-z0-9]*(?:-[a-z0-9]+)+)(?=$|[^a-z0-9-])/u;
const explicitDisplayValue = /\bdisplay\s*:\s*([a-z][a-z0-9-]{2,})/u;
const knownDisplayValues = new Set([
  "block", "inline", "inline-block", "flex", "inline-flex", "grid", "inline-grid", "none",
  "contents", "flow-root", "table", "inline-table", "table-row", "table-cell", "table-caption",
  "table-column", "table-row-group", "table-header-group", "table-footer-group", "list-item",
  "ruby", "ruby-base", "ruby-text", "run-in", "flow", "initial", "inherit", "unset", "revert",
]);
const explicitInputType = /<input[^>]*\btype\s*=\s*["']?([a-z][a-z0-9_-]{2,})["']?/u;
const knownInputTypes = new Set([
  "text", "password", "email", "url", "tel", "number", "range", "date", "time", "datetime-local",
  "month", "week", "color", "checkbox", "radio", "file", "search", "hidden", "submit", "reset", "button", "image",
]);
const explicitHtmlBefore = /(?:の|で|要素の|たぐの|属性)\s*([a-z][a-z0-9]*(?:-[a-z0-9]+)+)(?:\s*属性|(?=\s*(?:を|に|で|は|$)))/u;
const explicitHtmlAfter = /(?<![a-z0-9-])([a-z][a-z0-9]*(?:-[a-z0-9]+)+)\s*属性/u;
const qualifiedApi = /\b(?:navigator|window|document|array\.prototype|string\.prototype|number\.prototype|object\.prototype|element\.prototype|event\.prototype|date\.prototype|history|location|intl|math|promise|reflect|css|url|crypto|performance|screen|storage|console|json)(?:\.[a-z_$][a-z0-9_$]*){1,4}(?=\s*(?:\(|の|を|で|は|が|$))/gu;
const distinctApi = /(?<![a-z])(?:getdirectory|getscreen(?:details)?|clipboarditem|speechsynthesis(?:[.]getvoices)?|filesystemdirectoryhandle|filesystemobserver|web\s*serial|web\s*midi|web\s*nfc|web\s*hid|web\s*usb|web\s*bluetooth|web\s*speech|web\s*audio|web\s*gpu|web\s*xr|web\s*rtc|web\s*authn|web\s*transport|web\s*locks|web\s*codecs|webrtc|webhid|webusb|webgpu|webxr|webgl|webauthn|websocket|webassembly|wasm|background\s*sync|indexeddb|bluetooth|paymentrequest|mediarecorder|barcodedetector|geolocation|watchposition|ndefreader|speechrecognition|rtcdatachannel|rtcpeerconnection|mediastreamtrackprocessor|broadcastchannel|sharedworker|eyedropper|pushmanager|screen\s*wake\s*lock|wake\s*lock|wakelock|picture-in-picture|gamepad\s*api|badging\s*api|window\s*controls\s*overlay|view\s*transitions?\s*api|navigation\s*api|credential\s*management|contact\s*picker|web\s*share|file\s*system\s*access|contextmenu\s*api|menuitem|vttcue|canvas\s*2d|canvasrenderingcontext2d|offscreencanvas|audiocontext|subtlecrypto|getusermedia|getdisplaymedia|cookiestore|eventsource|notifications?\s*api|push\s*api|vibration\s*api|battery\s*api|描画こんてきすと)(?![a-z])/u;
const namedWebApi = /\b([a-z][a-z0-9-]*(?:\s+[a-z][a-z0-9-]*){0,3})\s+api\b/gu;
const indexedApiNames = new Set([
  "web", "dom", "fetch", "history", "storage", "web storage", "local storage", "session storage",
  "clipboard", "web animations", "animation", "animations", "intersection observer", "resize observer",
  "mutation observer", "url", "intl", "formdata", "popover", "fullscreen", "file", "constraint validation",
  "validation", "rest", "json", "http", "browser", "cache", "cache storage", "worker", "web worker", "performance",
]);
const mentionsPurpose = /(?:とは|使[いう]|やり方|書き方|ので|の|を|で|属性|めそっど|api|ぷろぱてぃ|関数|指定|取得|管理|あり|呼[ぶび]|読[むみ]|送[るり])/u;
const vagueExact = /^(?:やつ|もの|これ|あれ|それ|何か|なにか|方法|やり方|どうする|いい感じ|いいかんじ|よくしたい|直したい|なんとかしたい|お願いします)[\s。?!]*$/u;
const vagueSentence = /^(?:なんか|ちょっと|とりあえず|適当に|うまく|うまくなる|いかない|いかず|いかないので|だめ|困って|いい感じに|いいかんじに|なんか最初のところを|ここを|そこを|ページを|サイトを|画面を|全体を|最初(?:の|を)|ところを|あれを|これを|それを|違う|ちがう|別の|べつの|ああ|こう|そう|\s|の|を|に|が|で|へ|も|て|して|したい|したく|したいです|する|なる|よく|良く|きれい|綺麗|おしゃれ|オシャレ|かっこよく|格好良く|素敵|すてき|直[すし]|整え|いい感じ|いいかんじ|なんとか|どうにか|お願い|おねがい|教えて|おしえて|方法|やり方|やつ|もの|これ|あれ|それ|なにか|何か)+[。?!？]*$/u;
const subjectiveVibe = /えも|洗練|ぷろっぽ|雰囲気|空気感|見栄え|おしゃれ|かっこよ|流行り|今っぽ|魔法|感動|わくわく|せんす|いい感じ|良い感じ|いいかんじ|もだんっぽ|素敵|すてき|とにかく良く/u;
const concreteWebTerm = /(?:html|css|js|javascript|svg|aria|dom|url|api|http|json|flex|grid|ぼたん|りんく|画像|写真|文字|てきすと|見出し|表|てーぶる|ふぉーむ|入力|送信|選択|もーだる|だいあろぐ|めにゅー|なび|へっだー|ふったー|たぶ|かーど|りすと|箇条書き|余白|幅|高さ|色|背景|枠線|角丸|影|ぼかし|透明|中央|横並び|縦並び|固定|追従|すくろーる|くりっく|ほばー|ふぉーかす|開閉|折り返し|改行|省略|回転|拡大|縮小|配列|関数|いべんと|非同期|通信|保存|履歴|印刷|だーく|すまほ|れすぽんしぶ|えらー|崩れ|効かない|動かない|あにめーしょん|ふぇーど|ふわ|とらんじしょん|読み上げ)/u;
const commonBrandOrTerm = new Set([
  "javascript", "jquery", "wordpress", "devtools", "youtube", "github", "iphone", "ipad", "macos",
  "ios", "android", "windows", "chrome", "safari", "firefox", "edge", "flexbox", "gridlayout",
  "opentype", "webvtt", "scrollspy", "sassscript", "nan", "bigint", "regexp", "nodelist", "formdata",
  "mixedcase", "camelcase", "snakecase", "kebabcase", "pascalcase", "lowercase", "uppercase",
]);

function explicitConflict(query: string) {
  if (/(?:ほばー|まうすを(?:置|乗せ)).{0,35}(?:色を変[えわ]|色が変[えわ]).{1,35}(?:ほばー|まうすを(?:置|乗せ)).{0,15}(?:色を変えたくない|色を変えない)/u.test(query) ||
      /(?:押される|くりっくされる).{0,12}まで.{0,15}非表示.{0,20}(?:くりっく|押し).{0,10}反応せず.{0,24}他の条件(?:も|が)ない/u.test(query)) return true;
  if (/排他的/u.test(query) && /同時|同じ/u.test(query)) return true;
  if (/(?:同じ|同一|常に|同時|まったく同じ).{0,28}(\d+(?:px|em|rem|%|vw|vh)).{0,36}(\d+(?:px|em|rem|%|vw|vh))/u.test(query) &&
      !/(?:画面幅(?:に応じ|ごと|で変|によって)|ぶれいくぽいんと|狭い|広い|すまほ|pc|最小|最大|から|まで|切り替え|変える|変わ|のとき)/u.test(query)) return true;
  if (/(?:javascript|js).{0,16}(?:禁止|使わず|なし|不可|無効)|静的htmlだけ|htmlもcssもjavascriptも一切使わず/u.test(query) &&
      /(?:動的dom|りあるたいむ計算|くらいあんと.{0,12}動的|jsで動か|外部でーたべーす.{0,12}(?:更新|書き込み|保存|直接)|ぶらうざ内で.{0,12}(?:動か|あぷり))/u.test(query)) return true;
  if (/(?:接続を完全に遮断|完全おふらいん|おふらいんのまま)/u.test(query) &&
      /(?:外部さーばー|外部でーたべーす).{0,24}(?:取得|通信|受信|更新|書き込み)/u.test(query)) return true;
  if (/(?:固定したまま|絶対固定)/u.test(query) && /(?:画面外へ流れ|一緒に流れ|通常どおり.{0,12}流れ)/u.test(query)) return true;
  if (/(?:1行に収め|折り返さない)/u.test(query) && /(?:複数行|(?:\d|三|二)行に折り返)/u.test(query) && /同時|同じ/u.test(query)) return true;
  // Look for an explicitly shared condition and the same UI state on both sides.
  // Temporal toggles and settings applied in different contexts remain valid.
  if (!/同じ|同時|常に|常時|絶対|一切|ずっと|排他的|まま/u.test(query) ||
      /(?:押|選|たっぷ|くりっく|入力|変[えわ]|確認)し?(?:たら|とき|てから)|場合|条件に応じ|ときだけ|先に|後から|最初は|代わり|比較/u.test(query)) return false;
  const display = /非表示|表示しない|表示させない|隠[すし]|見せない|見えない状態|見えなくした|一切描画しない|display\s*:?\s*none|完全に.{0,8}消[しす]/u.test(query) &&
    /通常表示|表示したい|表示する|表示し[、て]|表示してお|表示させ|見えるよう|目に見え|見せて|見せる|視認できる|読みやすい|大きな本文|可視|操作できる|くりっくも?(?:できる|させ)/u.test(query);
  const open = /開いたまま|開きっぱなし|常に開|開いてお/u.test(query) &&
    /開いている状態が.{0,8}存在しない|開かない|常に閉|開いていない/u.test(query);
  const enable = /(?:無効|操作できない|操作不能|押せない|入力できない|くりっく不可|くりっくできない)/u.test(query) &&
    /(?:有効|操作できる|押せる|入力できる|送信できる|くりっく可能|くりっく実行可能|くりっくできる|いべんとを発火|打ち込め)/u.test(query) &&
    /(?:同時に|常に|常時|同じ瞬間|同じ条件|両方|まま)/u.test(query);
  const successFail = /必ず.{0,10}成功/u.test(query) && /必ず.{0,10}失敗/u.test(query) && /同じ条件|同時/u.test(query);
  const scrollConflict = /すくろーる.{0,12}(?:できる|可能|させる|連動.{0,12}進め|して.{0,10}(?:読め|見|動か))/u.test(query) &&
    /すくろーる.{0,10}(?:できない|禁止|させない|させず|止める)/u.test(query) && /同じ|同時|常に|つつ|まま|させず/u.test(query);
  const editConflict = /(?:編集|入力|文字を).{0,10}(?:できる|可能|打ち込め|自由に)/u.test(query) &&
    /(?:編集|入力).{0,10}(?:できない|不可|禁止|無効)/u.test(query) && /同じ|同時|常に|つつ|まま/u.test(query);
  return display || open || enable || successFail || scrollConflict || editConflict;
}

export function readSearchRestriction(
  query: string,
  isIndexed: (key: string) => boolean,
  rawQuery?: string,
  isNearIndexed?: (key: string) => boolean,
): SearchRestriction | undefined {
  if (isOutsideSearchScope(query)) return "outside";
  if (vagueExact.test(query)) return "clarify";
  if (explicitConflict(query)) return "conflict";
  if (isIndexed(query)) return undefined;
  if ((query.length >= 4 && vagueSentence.test(query)) ||
      (query.length >= 10 && subjectiveVibe.test(query) && !concreteWebTerm.test(query))) return "clarify";

  const known = (token: string) => isIndexed(token) || Boolean(isNearIndexed?.(token));

  const property = explicitCss.exec(query)?.[1] ?? explicitCssTrailing.exec(query)?.[1];
  if (property && !known(property)) return "unlisted";

  const displayVal = explicitDisplayValue.exec(query)?.[1];
  if (displayVal && !knownDisplayValues.has(displayVal) && !known(displayVal)) return "unlisted";

  if (/(?:^|[^a-z])css(?![a-z])/u.test(query)) {
    const pseudo = explicitCssPseudo.exec(query)?.[1];
    if (pseudo && !known(pseudo) && !known(pseudo.replace(/^:+/, ""))) return "unlisted";
  }

  const inputType = explicitInputType.exec(query)?.[1];
  if (inputType && !knownInputTypes.has(inputType) && !known(inputType)) return "unlisted";

  if (/(?:^|[^a-z])html(?![a-z])/u.test(query) || /属性/u.test(query)) {
    const attribute = explicitHtmlBefore.exec(query)?.[1] ?? explicitHtmlAfter.exec(query)?.[1];
    if (attribute && !attribute.startsWith("data-") && !attribute.startsWith("aria-") && !known(attribute)) return "unlisted";
  }

  // Explicit HTML custom/unknown tag like <payment-status-meter>
  for (const match of query.matchAll(/<([a-z][a-z0-9]*(?:-[a-z0-9]+)*)>/gu)) {
    const tag = match[1];
    if (!known("<" + tag + ">") && !known(tag)) return "unlisted";
  }

  // Explicit CSS/Sass at-rule like @ambient-compass or CSSの@quantum-layoutアットルール
  for (const match of query.matchAll(/(?<![a-z0-9_.-])(@[a-z][a-z0-9-]{2,})(?![a-z0-9_-]|\.[a-z])/gu)) {
    const rule = match[1];
    if (!known(rule)) return "unlisted";
  }

  const named = distinctApi.exec(query)?.[0].trim();
  if (named && !known(named.replace(/\s+/g, ""))) return "unlisted";
  if (/音声合成(?:api)?.{0,35}(?:読み上げ|声).{0,15}(?:一覧|候補|取得)/u.test(query) && !known("speechsynthesis")) return "unlisted";

  // Explicit "<Name> API" where the named API phrase is not an indexed API
  for (const match of query.matchAll(namedWebApi)) {
    const phrase = match[1].trim();
    if (!phrase || indexedApiNames.has(phrase)) continue;
    if (known(phrase + " api") || known(phrase)) continue;
    return "unlisted";
  }

  // Explicit unknown DOM event handler attribute like onpastesectionfinished
  for (const match of query.matchAll(/\b(on[a-z]{6,})\b/gu)) {
    const handler = match[1];
    if (!known(handler) && !known(handler.slice(2))) return "unlisted";
  }

  // Check explicit PascalCase Web API / interface names and camelCase method names in rawQuery
  if (rawQuery && /[\p{Script=Han}\p{Script=Hiragana}]/u.test(query) && !/[{}=;]/u.test(query)) {
    for (const match of rawQuery.matchAll(/\b([A-Z][a-z0-9]+[A-Z][A-Za-z0-9]{2,}|[A-Z]{2,}[a-z][A-Za-z0-9]{1,})\b/g)) {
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
