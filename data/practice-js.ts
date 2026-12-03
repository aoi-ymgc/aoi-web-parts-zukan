import { aliases, apiRef, jsRef, type Entry } from "./schema.ts";

type Example = [id: string, method: string, label: string, explanation: string, phrases: string, snippet: string, result: string, caution: string, path: string];

const examples: Example[] = [
  ["array-some","Array.some()","条件に合う項目が1つでもあるか","配列に少なくとも1つ条件を満たす値があるかを真偽値で返します。","一つでも該当|配列に対象があるか|在庫がある商品がある|どれか一件当てはまる","[0, 2, 0].some((stock) => stock > 0)","true","最初に一致した位置や値が必要なら findIndex() または find() を使います。","Global_Objects/Array/some"],
  ["array-every","Array.every()","すべての入力が条件を満たすか","配列の各要素を確認し、すべてが条件を満たせば true を返します。","全部合格|全項目チェック済み|配列が全て条件を満たす|全部入力したか","['氏名', 'メール'].every((value) => value.trim() !== '')","true","空配列でも true なので、必要に応じて件数を先に確認します。","Global_Objects/Array/every"],
  ["array-find-index","Array.findIndex()","条件に合う項目の位置を知る","一致する最初の要素が配列の何番目にあるかを調べます。","一致する位置|配列の何番目|条件で添字|配列からインデックス取得","[1000, 3500, 1200].findIndex((price) => price >= 3000)","1","添字は0から始まり、一致しないと -1 です。","Global_Objects/Array/findIndex"],
  ["array-includes","Array.includes()","許可リストに値があるか","配列の中に指定値があるかを、型も含めて確認します。","配列に含まれるか|許可された値|対応形式を確認|一覧にあるか","['png', 'webp'].includes('webp')","true","大文字小文字の区別を不要にする場合は比較前に表記をそろえます。","Global_Objects/Array/includes"],
  ["array-flat","Array.flat()","入れ子の配列を平らにする","指定した深さまで配列の入れ子をほどき、新しい配列を作ります。","入れ子を平らに|二次元配列を一次元に|配列の中の配列を展開|ネストを解除","[['東京'], ['大阪', '京都']].flat()","[\"東京\",\"大阪\",\"京都\"]","既定では1階層だけ展開します。","Global_Objects/Array/flat"],
  ["array-flat-map","Array.flatMap()","各データから複数の項目を作る","各要素を変換し、その結果に含まれる配列を1階層平らにします。","一件から複数項目|変換後に配列を展開|mapのあとflat|改行リストを一列に","['東京 大阪', '京都'].flatMap((row) => row.split(' '))","[\"東京\",\"大阪\",\"京都\"]","1階層の展開だけが行われます。","Global_Objects/Array/flatMap"],
  ["array-at","Array.at()","配列の後ろから項目を取る","負の添字を渡すと、末尾から数えて項目を取り出せます。","配列の最後|後ろから二件目|マイナスの添字|末尾の要素を取得","['確定', '発送', '配達'].at(-1)","配達","範囲を外れた場合の戻り値は undefined です。","Global_Objects/Array/at"],
  ["array-slice","Array.slice()","指定範囲だけコピーする","元の配列を変更せず、始点から終点の直前までを抜き出します。","配列の先頭だけ|配列を一部取り出す|ページぶんだけ取り出す|元を残して配列を切る","['受付', '確認', '確定'].slice(0, 2)","[\"受付\",\"確認\"]","終点の添字は結果に含まれません。要素がオブジェクトなら参照は共有されます。","Global_Objects/Array/slice"],
  ["array-splice","Array.splice()","元の配列の項目を差し替える","指定位置から項目を取り除き、同じ場所に新しい値を入れられます。","配列途中の項目を入れ替え|途中の項目を削除|元の配列を書き換え|項目を指定位置に追加","(() => { const steps = ['入力', '旧確認', '完了']; steps.splice(1, 1, '確認'); return steps; })()","[\"入力\",\"確認\",\"完了\"]","戻り値は変更後の配列ではなく、取り除いた項目の配列です。","Global_Objects/Array/splice"],
  ["array-to-sorted","Array.toSorted()","元データを保ったまま並べ替える","比較関数を使って並べ替えた新しい配列を返します。","元を変えずにソート|コピーして料金順|並べ替えで原本を残す|昇順のコピー","[3200, 700, 1200].toSorted((a, b) => a - b)","[700,1200,3200]","導入対象で未対応の場合は [...values].sort(compare) を使えます。","Global_Objects/Array/toSorted"],
  ["array-from","Array.from()","反復できる値を配列に変える","文字列や NodeList などを配列へ変換し、配列用の処理を使えるようにします。","ノードリストを配列に|配列風を変換|文字を一個ずつ配列化|NodeListにmapしたい","Array.from('受付')","[\"受\",\"付\"]","文字列の結合文字は見た目の1文字と配列要素が一致しない場合があります。","Global_Objects/Array/from"],
  ["object-entries","Object.entries()","項目名と値を一緒に取り出す","オブジェクト自身の列挙可能な文字列キーと値を、ペアにして返します。","オブジェクトを表にする|項目名と値をペアに|プロパティをループ|設定を行に並べる","Object.entries({ plan: '基本', capacity: 3 })","[[\"plan\",\"基本\"],[\"capacity\",3]]","継承したプロパティや Symbol キーは列挙しません。","Global_Objects/Object/entries"],
  ["object-from-entries","Object.fromEntries()","項目名と値のペアをオブジェクトに戻す","キーと値が並んだペアを、プロパティを持つオブジェクトに変えます。","ペアからオブジェクト|設定一覧をオブジェクトに|二次元配列を連想配列に|entriesの逆","Object.fromEntries([['city', '横浜'], ['capacity', 12]])","{\"city\":\"横浜\",\"capacity\":12}","同じキーが複数あれば後から来た値が採用されます。","Global_Objects/Object/fromEntries"],
  ["object-has-own","Object.hasOwn()","オブジェクト自身が項目を持つか","継承元を除き、オブジェクト自身がキーを持つか調べます。","自分のプロパティだけ確認|キーの存在判定|値が未定義でもキーを見る|継承の項目を除外","Object.hasOwn({ discount: undefined }, 'discount')","true","キーの存在と、値が undefined かどうかは別々に判定できます。","Global_Objects/Object/hasOwn"],
  ["string-trim","String.trim()","入力の前後の空白を除く","文字列の先頭と末尾にある空白文字を取り除きます。","前後スペースを削除|入力欄で空白だけ|名前の余分な空白|末尾の改行を消す","'　横浜  '.trim()","横浜","名前の途中にある空白は維持されます。","Global_Objects/String/trim"],
  ["string-replace-all","String.replaceAll()","同じ文字をすべて置き換える","文字列内の指定した並びをすべて置き換えます。","すべて置換|同じ文字を全部変える|区切り文字を差し替え|二回目も置換","'東京／大阪／京都'.replaceAll('／', '・')","東京・大阪・京都","正規表現を渡す場合は g フラグが必要です。","Global_Objects/String/replaceAll"],
  ["string-pad-start","String.padStart()","番号の先頭をゼロでそろえる","指定した長さになるまで、文字列の先頭を埋めます。","ゼロ埋め|伝票番号を桁揃え|番号を5桁にする|先頭に0を足す","String(27).padStart(5, '0')","00027","長さが既に指定値以上なら、その文字列をそのまま返します。","Global_Objects/String/padStart"],
  ["string-starts-with","String.startsWith()","文字列の先頭を判定する","指定した文字列が先頭にあれば true を返します。","先頭一致|冒頭が特定の文字|仮番号の接頭辞|URLが同じ文字から始まる","'TEMP-0315'.startsWith('TEMP-')","true","大文字と小文字の区別があります。","Global_Objects/String/startsWith"],
  ["string-split","String.split()","区切り文字で文字列を分ける","区切り文字の位置で分けて、各部分を配列にします。","カンマ区切りを配列|区切り文字で分解|入力したタグを分けたい|文字列から項目一覧","'東京,大阪,京都'.split(',')","[\"東京\",\"大阪\",\"京都\"]","CSVの引用符や改行を扱うときはCSV対応の解析処理を使います。","Global_Objects/String/split"],
  ["array-join","Array.join()","配列の項目を区切って表示する","配列の各項目を区切り文字でつないで1つの文字列にします。","配列を文字列に戻す|項目を読点でつなぐ|カンマ付き表示|リストを一行にする","['東京', '大阪', '京都'].join('、')","東京、大阪、京都","null と undefined は空の文字列として扱われます。","Global_Objects/Array/join"],
  ["set","Set","同じ値を一件にまとめる","Setは個別の値を重複せずに保持します。","配列の重複削除|ダブりを消す|タグが同じなら一件|ユニークな一覧","[...new Set(['資料', '申込', '資料'])]","[\"資料\",\"申込\"]","内容が同じでも別々に作ったオブジェクトは別の値として扱います。","Global_Objects/Set"],
  ["map-object","Map","キーと値を組にして登録する","Mapは任意の値をキーに持てるコレクションです。","番号から店舗を引く|キーで情報参照|連想マップ|キーの型を残したい","new Map([[101, '中央店'], [102, '駅前店']]).get(102)","駅前店","存在しないキーに対する get() は undefined を返します。確認には has() を使います。","Global_Objects/Map"],
  ["parse-int","Number.parseInt()","整数部分を読み取る","先頭から整数として読める部分を指定した基数で解釈します。","数字と単位から整数|pxから数字を取る|整数部分の変換|文字の先頭の数字","Number.parseInt('32px', 10)","32","文字列全体が整数か検証する用途には使えません。","Global_Objects/Number/parseInt"],
  ["math-round","Math.round()","一番近い整数へ丸める","値を近い整数へ丸めます。同じ距離なら正の無限大側へ丸めます。","小数を四捨五入|表示件数を丸める|割合の小数を消す|一番近い整数","Math.round(2842 / 3100 * 100)","92","金額計算では丸める単位とタイミングを業務ルールに合わせます。","Global_Objects/Math/round"],
  ["math-min","Math.min()","複数の数値から最小値を選ぶ","引数の数値のうち最も小さい値を返します。","最低料金を求める|一番小さい値|複数の数字の最小|最大幅を超えないようにする","Math.min(...[4800, 3200, 6100])","3200","空配列を展開すると Infinity です。大量の配列は引数展開を避けます。","Global_Objects/Math/min"],
  ["math-max","Math.max()","複数の数値から最大値を選ぶ","引数の数値のうち最も大きい値を返します。","一番大きい数字|最大人数を出す|複数の数字の最大|下限を設ける","Math.max(0, 12 - 15)","0","空引数は -Infinity です。引数に NaN があれば結果も NaN になります。","Global_Objects/Math/max"],
  ["intl-number","Intl.NumberFormat","金額や割合を地域に合わせて表示する","地域と書式を指定し、桁区切りや通貨を含んだ表示文字列に変換します。","金額にカンマと円|数字に桁区切り|パーセント表記|通貨記号付き表示","new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(12300)","￥12,300","出力文字列は表示用です。計算には元の数値を使います。","Global_Objects/Intl/NumberFormat"],
  ["intl-list","Intl.ListFormat","複数の項目を自然な文章に並べる","地域ごとの区切りと接続表現を使い、項目を1つの文字列にします。","一覧を自然につなぐ|言語別にリスト表記|最後だけand|文章用の項目列挙","new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(['PDF', 'CSV', 'JSON'])","PDF, CSV, and JSON","出力はロケールと実行環境の言語データに依存します。","Global_Objects/Intl/ListFormat"],
  ["structured-clone","structuredClone()","入れ子を含むデータを複製する","対応する値を深く複製し、入れ子を独立して変更できます。","ディープコピー|入れ子も複製|元データを壊さず編集|参照を共有しないコピー","(() => { const source = { options: ['入門'] }; const copy = structuredClone(source); copy.options.push('応用'); return source.options; })()","[\"入門\"]","関数やDOMノードなど、複製対象外の値があります。","https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone"],
  ["promise-all","Promise.all()","すべての非同期処理の成功を待つ","すべて成功すれば入力順の結果が得られ、どれかの失敗で結果全体も失敗します。","複数の非同期を待つ|全部揃ったら表示|並行処理の完了待ち|まとめてawait","await Promise.all([Promise.resolve('店舗'), Promise.resolve('営業時間')])","[\"店舗\",\"営業時間\"]","一件の失敗でほかの処理が自動中止されるわけではありません。","Global_Objects/Promise/all"],
  ["promise-all-settled","Promise.allSettled()","成功失敗を含めて全処理の結果を読む","各処理に対して成功または失敗の状態を受け取ります。","失敗しても他の結果を使う|非同期の成否を全件確認|部分成功を表示|Promiseが全部終わるまで待つ","(await Promise.allSettled([Promise.resolve('店舗'), Promise.reject(new Error('休止中'))])).map((item) => item.status)","[\"fulfilled\",\"rejected\"]","どちらの状態かを確認してから value または reason を扱います。","Global_Objects/Promise/allSettled"],
];

const html = '<p>実行結果 <output id="example-result" aria-live="polite"></output></p>';
export const practiceJs: Entry[] = examples.map(([id, name, nameJa, description, phrases, expression, expected, caution, path]) => ({
  slug: "js-" + id, name, nameJa, description, aliases: aliases(phrases), topics: ["JavaScript"], level: "初級",
  kind: "sample", expected, example: nameJa + "処理を、固定した入力値を使って試せます。",
  change: "JavaScriptの例にある入力値を自分のデータに置き換えます。文字列と数値の型を維持してください。",
  caution, reference: path.startsWith("https:") ? path : jsRef + path,
  code: {
    html,
    javascript: 'async function renderResult() {\n  const result = ' + expression + ';\n  document.querySelector("#example-result").textContent =\n    typeof result === "object" ? JSON.stringify(result) : String(result);\n}\nrenderResult();',
  },
}));

practiceJs.push({
  slug: "js-get-element-by-id", name: "getElementById()", nameJa: "IDで要素を一つ探す",
  description: "ページ内のIDに一致する要素を取得します。", aliases: aliases("id指定で要素を取る|IDが同じ要素を探す|ハッシュ記号なしで要素取得|document.getElementById"),
  topics: ["JavaScript", "HTML"], level: "初級", kind: "sample",
  example: "特定の申込ボタンのラベルを読み取ります。", change: "括弧の中を対象要素のidに変えます。先頭に # は不要です。",
  caution: "同じIDを繰り返し使わず、見つからない場合のnullを扱います。", reference: apiRef + "Document/getElementById",
  code: { html: '<button type="button" id="signup">予約に進む</button> <output id="example-result"></output>',
    javascript: 'const button = document.getElementById("signup");\ndocument.getElementById("example-result").textContent = button?.textContent ?? "対象なし";' },
  expected: "予約に進む", related: ["js-query-selector", "fix-null"],
});
