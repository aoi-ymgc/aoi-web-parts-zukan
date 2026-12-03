import { aliases, htmlRef, type Entry, type Topic } from "./schema.ts";

type Example = [id: string, name: string, label: string, description: string, phrases: string, html: string, change: string, caution: string, source: string];
const formExamples: Example[] = [
  ["autocomplete","autocomplete","入力候補に連絡先を使う","ブラウザが入力欄の用途を判断できるようにします。","住所を自動入力|ブラウザの名前候補|連絡先を補完|入力を自動で埋める",'<label>姓 <input name="family" autocomplete="family-name"></label>',"名の入力欄には given-name を指定します。","保存情報や端末の設定で候補が表示されない場合があります。","Attributes/autocomplete"],
  ["inputmode","inputmode","スマホで数字のキーボードを出す","入力補助として、スマホに表示するキーボードを指定します。","数字キーボード|テンキーを出したい|郵便番号の入力|スマホのキーを変える",'<label>郵便番号 <input name="zip" inputmode="numeric" autocomplete="postal-code"></label>',"小数点が必要な欄では decimal を検討します。","値の形式を検証する属性ではありません。","Global_attributes/inputmode"],
  ["input-password","input[type=password]","パスワードの文字を伏せる","入力中の文字をブラウザが伏せて表示します。","パスワード入力欄|入力文字を黒丸に|秘密の文字を伏せる|パスワード用input",'<label>新しいパスワード <input type="password" autocomplete="new-password" minlength="12"></label>',"ログイン用にするなら autocomplete を current-password に変えます。","画面表示だけを伏せます。送信にはHTTPSと適切なサーバー処理が必要です。","Elements/input/password"],
  ["input-tel","input[type=tel]","電話番号用のキーボードを出す","端末が電話番号向けの入力操作を提供できます。","電話番号入力欄|ハイフン込みの電話番号|スマホの電話キー|電話用input",'<label>連絡先電話番号 <input type="tel" name="phone" autocomplete="tel"></label>',"用途に応じてラベルを携帯電話などに変えます。","地域ごとに形式が異なります。固定長の数字だけに制限する前に対象地域を確認します。","Elements/input/tel"],
  ["input-time","input[type=time]","時刻をブラウザの入力欄で選ぶ","時分の入力に適したコントロールを表示します。","時間を選ぶ欄|開始時刻選択|何時何分を入力|タイムピッカー",'<label>相談開始時刻 <input type="time" name="start" min="09:00" max="17:00" step="900" value="10:00"></label>',"step=900 を step=1800 にすると30分単位になります。","表示形式は端末に依存し、値は時分を表す文字列です。","Elements/input/time"],
  ["input-month","input[type=month]","年と月だけを選ぶ","年月を選択して、YYYY-MM形式で値を取得します。","何年何月入力|月単位の予約|年月だけ選ぶ|日付のいらない入力",'<label>集計対象月 <input type="month" name="billing" value="2026-04"></label>',"初期値を変更する場合は年月の区切りをハイフンにします。","専用UIが実装されていないブラウザでは文字入力になります。","Elements/input/month"],
  ["input-color","input[type=color]","色をカラーピッカーで選ぶ","色の選択UIをブラウザに任せます。","色を選ぶ欄|カラーピッカー|ダイアログから色|カラーコード入力",'<label>見出しの色 <input type="color" name="heading" value="#216356"></label>',"value に初期色を設定します。","色以外の手がかりも用意し、選択色が掲載文字のコントラストを満たすか確認します。","Elements/input/color"],
  ["input-accept","accept","選びやすいファイル形式を絞る","ファイル選択ダイアログに受け入れる形式のヒントを渡します。","PDFだけアップロード欄|ファイル選択の拡張子|アップロードの形式指定|添付を画像に絞る",'<label>申込書（PDF） <input type="file" name="application" accept=".pdf,application/pdf"></label>',"PNGも受け付ける場合は .png,image/png を追記します。","ファイル種別を保証しません。アップロード先で容量や内容を検証します。","Attributes/accept"],
  ["input-multiple","multiple","複数の添付を一度に選ぶ","対応する入力欄で複数の値を選べるようにします。","ファイルを何個も選択|複数添付|写真をまとめて選ぶ|添付を一括指定",'<label>写真（複数可） <input type="file" name="photos" accept="image/*" multiple></label>',"1件だけにする場合は multiple を外します。","上限枚数や容量がある場合は選ぶ前に表示します。","Attributes/multiple"],
  ["maxlength","maxlength","入力できる長さに上限を付ける","テキスト入力欄で、入力内容の最大長を指定します。","入力文字数制限|80文字まで|入力欄の書き過ぎを防ぐ|テキストの上限",'<label>相談したいこと（80以内）<br><textarea name="request" maxlength="80"></textarea></label>',"80を運用上の最大長へ変えます。","UTF-16のコード単位で数えるため、絵文字などは見た目の文字数と一致しない場合があります。","Attributes/maxlength"],
  ["readonly","readonly","入力内容を編集不可にして表示する","入力欄の値を読める状態のまま編集だけ制限します。","値を見せるが編集不可|読み取り専用入力|フォームでコピーできる固定値|readonlyとdisabledの違い",'<label>受付番号 <input name="ref" value="A-012" readonly></label>',"value に表示したい値を設定します。","readonlyの欄はその値を送信できます。重要な値はサーバーで再確認します。","Attributes/readonly"],
  ["fieldset-disabled","fieldset[disabled]","入力のまとまりをまとめて無効にする","fieldset内にあるフォーム部品を一括で無効にします。","入力欄をグループごと無効|申込み不可の項目|複数の入力をまとめてdisable|フォーム欄を一括停止",'<fieldset disabled><legend>発送オプション</legend><label><input type="checkbox" name="weekend"> 土日配送を希望</label></fieldset><p>選択した商品は店頭受け取りのみです。</p>',"受付を再開するときに disabled を外します。","無効な部品の値は送信されません。無効である理由も表示します。","Elements/fieldset"],
  ["form-attribute","form 属性","フォーム外に送信ボタンを置く","form属性を使って離れた位置にある入力部品やボタンをフォームに関連付けます。","フォームの外の送信|離れたボタンから送信|固定フッターにsubmit|form要素とボタンをつなぐ",'<form id="visit-form" ><label>相談内容 <input name="topic" required></label></form><button type="submit" form="visit-form">内容を確認する</button>',"formの値とフォームのidを一致させます。","サンプルでは送信を隔離しています。導入時は安全な送信先と処理を設定します。","Elements/button#form"],
];
const textExamples: Example[] = [
  ["abbr","<abbr>","略称に正式名称を添える","略語に意味を与え、必要に応じて正式名称を補足します。","省略語タグ|英字略称に説明|正式名称を添える|略語のアクセシビリティ",'<p>よくある質問（<abbr title="Frequently Asked Questions">FAQ</abbr>）を確認できます。</p>',"titleに正式名称を設定します。","重要な説明はtitleだけに置くとタッチ画面で読みにくいため、本文にも書きます。","Elements/abbr"],
  ["address","<address>","ページの連絡先を示す","最も近い記事やページを管理する連絡先を表します。","連絡先のHTML|編集部問い合わせ先|住所のaddressの意味|執筆者の連絡先",'<article><h2>営業時間のご案内</h2><address>掲載内容のお問い合わせ：受付窓口（平日9時〜17時）</address></article>',"記事やページに対応する窓口の情報へ更新します。","すべての住所に使うタグではなく、文書や記事の連絡先に使います。","Elements/address"],
  ["blockquote","<blockquote>","まとまった引用の範囲を示す","別の情報源からまとまった文章を引用する範囲を表します。","引用文を囲む|段落ごと引用|紹介文の出典|文章の抜粋タグ",'<figure><blockquote><p>受付時間内に順次確認します。</p></blockquote><figcaption>例示用の受付案内より</figcaption></figure>',"引用本文と出典を、許諾や引用要件を確認して差し替えます。","引用元が読者に分かるよう、キャプションなど目に見える出典も付けます。","Elements/blockquote"],
  ["wbr","<wbr>","長い文言の折り返し候補を指定する","幅が足りない場合に折り返してよい位置を示します。","長い語の途中で改行|URLの改行位置|好きな位置で折り返し|狭い画面で識別子がはみ出る",'<p style="width:14ch">booking/<wbr>notifications/<wbr>reminder-settings</p>',"区切り記号の直後など折り返してよい場所に追加します。","常に改行するbrとは異なり、空間があるときは同じ行に表示されます。","Elements/wbr"],
  ["ruby","<ruby> / <rt>","読み仮名を文字の上に表示する","難読語に読みを関連付けて表示します。","漢字にルビ|ふりがなを上につける|地名に読み仮名|小さな読みを表示",'<p><ruby>御厨<rp>（</rp><rt>みくりや</rt><rp>）</rp></ruby>駅でお降りください。</p>',"漢字とrt内の読みを対にして置き換えます。","長い語は読みのまとまりを考えて分けると狭い画面で折り返しやすくなります。","Elements/ruby"],
  ["mark","<mark>","文中の検索一致箇所をハイライトする","参照中の部分など文脈上関連性の高い範囲を示します。","一致した文字に蛍光色|検索語をハイライト|一部だけ黄色|注目箇所のマーク",'<p>担当店舗は <mark>横浜</mark> 駅前店です。</p>',"利用者が探している文字に合わせてmarkで囲む範囲を変更します。","検索結果の強調などに使い、強い重要性の意味を表すstrongと使い分けます。","Elements/mark"],
];

function makeEntries(rows: Example[], topic: Topic): Entry[] {
  return rows.map(([id, name, nameJa, description, phrases, html, change, caution, path]) => ({
    slug: "html-" + id, name, nameJa, description, aliases: aliases(phrases), kind: "sample",
    topics: topic === "HTML" ? ["HTML"] : ["HTML", topic], level: "初級",
    example: nameJa + "ときのHTMLを確認できます。", change, caution,
    code: { html }, expected: description, reference: htmlRef + path,
  }));
}
export const practiceHtml = [...makeEntries(formExamples, "フォーム"), ...makeEntries(textExamples, "HTML")];
