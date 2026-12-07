import { normalize } from "./search-query.ts";

type Capability = {
  slug: string;
  label: string;
  cues: readonly RegExp[];
  excludes?: RegExp;
};

const visualHover = /^(?!.*(?:いべんと|たいみんぐ|検知|実行|通知|関数|ろぐ)).*(?:強調|色|矢印|見た目|拡大|影)/u;

const capabilities: readonly Capability[] = [
  { slug: "js-event-dom-ready", label: "DOMの組み立て後に初期化", cues: [/dom|html|たぐ|要素|画面の部品/u, /構築|揃[うっ]|そろ[うっ]|組み立|並んだ|解析/u, /初期|登録|処理|待たず|後|時点/u] },
  { slug: "js-event-page-load", label: "ページと画像の読み込みを待つ", cues: [/画像|写真|ふぁいる|りそーす/u, /すべて|全部|全画像|一式|読み込み(?:後|完)|読み込め/u, /読[み込]|取得|読了/u], excludes: /画像.{0,6}待たず/u },
  { slug: "js-element-get-rect", label: "要素の位置と寸法を取得", cues: [/寸法|大きさ|幅|高さ|座標|距離|最も近|一番近/u, /測[るっ]|取得|読む|判定|最も近|一番近/u] },
  { slug: "js-promise-all", label: "複数の読み込み完了を待つ", cues: [/画像|写真|通信|ふぁいる/u, /複数|何枚|すべて|全部|一式/u, /完了|読み込み後|揃[うっ]|待[つっ]|読み込め/u] },
  { slug: "js-event-focus", label: "入力欄にフォーカスしたときを受け取る", cues: [/入力欄|記入欄|項目|欄|ふぉーかす/u, /入[っる]|押した|当た|選んだ|置[くい]/u, /補足|説明|ふぉーかす|時点/u] },
  { slug: "js-event-blur", label: "入力欄からフォーカスが離れたときを受け取る", cues: [/入力欄|記入欄|ふぉーかす|欄から/u, /出[たる]|失[うっ]|離れ|外[れし]|別の欄へ/u] },
  { slug: "js-event-submit", label: "フォームを送信する時点で処理", cues: [/ふぉーむ|入力|欄|申し?込|送信/u, /送信時|送信前|送信する|送信した|送る前|送信の操作/u] },
  { slug: "js-event-input", label: "入力のたびに最新の値を読む", cues: [/入力|文字|欄|たいぴんぐ/u, /たび|入力中|途中|一文字|書くたび|打つ間|直ちに/u] },
  { slug: "js-event-change", label: "入力や選択が確定したときを受け取る", cues: [/選[ぶびん]|選択|値|せれくと|ぷるだうん|ちぇっく/u, /決ま|確定|選ぶと|選んだら|変わった|補足が出/u] },
  { slug: "js-form-data", label: "フォームの値をまとめて扱う", cues: [/ふぉーむ|送信|入力|記入欄|選択肢/u, /値|入力内容|番号|おんらいん|選んだ|読み出/u, /集め|送信に含|まとめ|値を取り|ふぉーむで扱/u] },
  { slug: "html-maxlength", label: "入力できる文字数を指定", cues: [/文字数|文字入力|何文字/u, /上限|制限|超えない|まで|以内/u] },
  { slug: "js-platform-form-validity-state", label: "入力が成立しているか検証", cues: [/入力|記入|欄|ふぉーむ/u, /検査|検証|入力し忘|不正な|不備|形式|えらー|正しいか/u] },
  { slug: "js-element-focus", label: "指定した欄や項目へフォーカスを戻す", cues: [/欄|項目|かーど|ふぉーかす|きーぼーどの位置/u, /不正|えらー|矢印|隣|ふぉーかす|押した|きー操作/u, /戻[るすっ]|移[すりるっ]|合わせ/u] },
  { slug: "js-event-click", label: "一度のクリックで起動", cues: [/くりっく|押[すし]|たっぷ/u, /一度|1度|一回|1回|単発|一回だけ/u] },
  { slug: "js-event-double-click", label: "続けて二回クリックしたときを処理", cues: [/押[すし]|くりっく|かーど|あいこん|表/u, /二度|二回|2度|2回|だぶる/u] },
  { slug: "js-window-set-timeout", label: "短時間待って一度だけ処理", cues: [/一度|一回|先に.{0,10}進ませたくない|短時間|しばらく|時間差/u, /遅延|待[たちつっ]|時間|判定|だぶる|くりっく/u] },
  { slug: "js-event-current-target", label: "リスナーを付けた行やボタンを取得", cues: [/親|行|外側|あいこん|入れ子/u, /押[すし]|くりっく|たっぷ|りすなー/u, /子|同じ行|行全体|あいこん|親/u] },
  { slug: "css-selector-hover", label: "ポインターを置いた間にCSSで強調", cues: [/まうす|かーそる|ぽいんたー|ほばー/u, /乗[せるっ]|置[くい]|重ね|かざ|ほばー/u, /強調|色|影|見た目|拡大|矢印/u], excludes: /効かない|たっち端末|たっぷ|すまほ|残る|画像.{0,6}拡大|拡大.{0,6}画像/u },
  { slug: "css-transition-duration", label: "ボタンの装飾が変化する時間を調整", cues: [/まうす|ほばー|ぽいんたー/u, /矢印|背景色|はいらいと/u, /動[くか]|移動|滑らか|ゆっくり|なめらか/u] },
  { slug: "js-event-mouse-enter", label: "マウスが領域に入るときを処理", cues: [/まうす|かーそる|ぽいんたー/u, /入[るっ]|乗[るっせ]|載せ|境目|重ね/u], excludes: /たっち|ぺん/u },
  { slug: "js-event-mouse-leave", label: "マウスが領域から出るときを処理", cues: [/まうす|かーそる/u, /外[れす]|離[すれ]|領域を出|範囲から出/u] },
  { slug: "js-event-mouse-over", label: "子要素へのマウス移動を親で受け取る", cues: [/まうす|かーそる/u, /親|子|あいこん|委譲|入れ子/u, /入[るっ]|出入り|出た|乗[るっせ]|載せ|横切/u] },
  { slug: "js-node-contains", label: "部品の内部だけの移動を除外", cues: [/子|親|内部|内側|あいこん/u, /横切|配下|含[むま]|内外|外側/u, /出入り|移動|対象|判定|確認|扱/u] },
  { slug: "js-event-delegation", label: "親のリスナーで複数の項目を扱う", cues: [/親|一覧|追加した子/u, /親一つ|親だけ|まとめ|共通|委譲|ばぶりんぐ/u, /まうす|動作|押し|いべんと|くりっく|出入り/u] },
  { slug: "js-event-pointer-enter", label: "マウスやペンの進入を受け取る", cues: [/まうす|ぺん|ぽいんたー/u, /載せ|乗[るっせ]|かざ|領域に入|境目に入/u] },
  { slug: "js-event-pointer-down", label: "指やポインターを押した瞬間を受け取る", cues: [/指|たっち|ぽいんたー|どらっぐ/u, /触[れっ]|押[すし]|始|触れた瞬間/u] },
  { slug: "js-event-pointer-up", label: "指やポインターを離した瞬間を受け取る", cues: [/指|たっち|ぽいんたー|どらっぐ/u, /離[すしれ]|放[すし]|浮か|解放|終了/u] },
  { slug: "js-event-key-down", label: "キーを押した時点を受け取る", cues: [/きー|矢印|space|すぺーす/u, /押[すし]|押下|押し込|長押|押したまま/u] },
  { slug: "js-event-key-up", label: "キーを離した時点を受け取る", cues: [/きー|矢印|space|すぺーす/u, /離[すしれ]|放[すし]|解放|戻[すっ]/u] },
  { slug: "js-keyboard-event-key", label: "押されたキーの種類を判別", cues: [/きー|矢印|space|enter|escape|ほーむ/u, /種[類別]|何|どの|押したきー|のみ|だけ|矢印を押|spaceを押/u] },
  { slug: "js-event-listener-once", label: "イベントを一度だけ処理", cues: [/終了|再生|登録|処理|外す|いべんと|確定/u, /(?:一|1)度だけ|(?:一|1)回だけ|重ならない|最初の一回/u] },
  { slug: "js-element-class-remove", label: "不要なクラスを取り除く", cues: [/くらす|is-active/u, /外[すし]|取り除|削除|消[すし]/u] },
  { slug: "js-event-animation-start", label: "CSSアニメーションが始まるときを受け取る", cues: [/あにめーしょん|動[きい]|再生|css.{0,4}開始/u, /開始|始[まめ]|最初に動/u] },
  { slug: "js-event-animation-end", label: "CSSアニメーションが終わるときを受け取る", cues: [/あにめーしょん|再生|最後のこま|きーふれーむ/u, /終[わえ]|最後|完了|到達/u] },
  { slug: "js-event-transition-end", label: "CSSの状態変化が終わってから処理", cues: [/配色|色|透明|フェード|ふぇーど|薄く|css|transition/u, /し終|終わ|消してから|変わった後|消えた後|変化が完了/u] },
  { slug: "css-transition-duration", label: "配色や位置が変わる時間を調整", cues: [/配色|色|透明|変化|背景|動き/u, /ゆっくり|少しずつ|緩やか|なめらか|時間|速度/u] },
  { slug: "css-opacity", label: "透明度を使って要素を薄くする", cues: [/薄く|透明|濃さ|透け/u, /消[すしえ]|調整|変え|表示|しだい/u] },
  { slug: "css-media-reduced-motion", label: "動きを減らす端末設定に対応", cues: [/低減|軽減|減ら|控え|止め|無効/u, /動き|揺れ|あにめーしょん|もーしょん/u, /端末|設定|利用者|苦手/u] },
  { slug: "js-remove", label: "対象の行や項目をDOMから取り除く", cues: [/一覧|行|項目|要素|通知/u, /取り除|削除|行を消|要素を消|残らない/u] },
  { slug: "js-event-scroll-end", label: "スクロールの停止後に処理", cues: [/すくろーる|すなっぷ|慣性|横に流/u, /止ま|終わ|落ち着|完了|停止/u] },
  { slug: "css-scroll-snap", label: "項目ごとのスクロール停止位置を合わせる", cues: [/すなっぷ|ぴたり|寄せ/u, /すくろーる|画像|写真|項目|横に流|かーど/u] },
  { slug: "js-node-text-content", label: "要素の表示文言を書き換える", cues: [/文言|文字|説明|てきすと|らべる/u, /画面へ反映|書き換|表示を変|更新|差し替|変更/u] },
  { slug: "js-event-resize", label: "ブラウザ全体の大きさの変化を受け取る", cues: [/ぶらうざ|うぃんどう|窓|画面幅/u, /りさいず|狭く|幅が変|変化|切り替|幅の変更/u] },
  { slug: "js-resize-observer", label: "ページ内の要素自体の寸法を監視", cues: [/一部|特定|ぱねる|横板|子|部品|要素/u, /狭く|寸法|幅|大きさ|りさいず/u, /変[わ化更]|監視|検出|検知|狭くし/u] },
  { slug: "resizable-split-pane", label: "境界を動かして隣り合う領域の幅を調整", cues: [/横板|ぱねる|仕切り|境界|同じ画面内/u, /狭く|広く|移動|大き|動か/u, /表示|別々|横|どらっぐ/u] },
  { slug: "js-platform-replace-children", label: "子の一覧を組み直して入れ替える", cues: [/記事|一覧|かーど|行|項目/u, /表示個数|個数を調整|子を入れ替|中身を入れ替|一覧を組み直/u] },
  { slug: "js-practice-tab", label: "タブと対応するパネルを切り替える", cues: [/たぶ|切替|切り替|上の設定|ぱねる/u, /選[ぶ択ん]|矢印|隣|きー|表示|同期/u] },
  { slug: "html-detail-aria-selected", label: "何が選択中か支援技術に伝える", cues: [/たぶ|選択中|選ばれ|選んだ/u, /音声|読み上げ|支援技術|aria-selected/u] },
  { slug: "js-practice-data", label: "data属性で操作対象や状態を指定", cues: [/data|でーた属性|独自属性|html|開くか番号/u, /状態|有効|無効|番号|操作対象|対応する欄|値を持|false/u] },
  { slug: "js-dataset", label: "JavaScriptから独自属性の値を取得", cues: [/data|でーた属性|独自属性|html/u, /値を読|取得|ふらぐ|有効|無効|false|true|属性の値/u] },
  { slug: "fix-dataset-string", label: "data属性でfalseと未設定を区別", cues: [/data|でーた属性|独自属性|false/u, /false|true|未設定|書いてない|真偽|真になる/u] },
  { slug: "html-aria-pressed", label: "ボタンが押し込まれた状態を伝える", cues: [/ぼたん|とぐる/u, /押し込み|押された状態|押した状態|押しっぱなし|aria-pressed/u] },
  { slug: "js-practice-cta", label: "表示条件に応じて案内ボタンを切り替える", cues: [/cta|固定ぼたん|相談の入口|相談ぼたん|申し?込.{0,4}ぼたん/u, /条件|残[すし]|固定|追従|表示|切り替/u] },
  { slug: "js-practice-cta", label: "追従ボタンが本文や操作位置を覆わないようにする", cues: [/固定ぼたん|cta|追従|下.{0,8}ぼたん/u, /被[るせ]|隠[れすさ]|覆[うい]|重[なね]|せーふえりあ/u] },
  { slug: "fix-hidden-cta", label: "追従ボタンのちらつきの原因を調べる", cues: [/固定ぼたん|cta|追従/u, /ちらつ|点滅|明滅|出たり消えたり/u] },
  { slug: "css-value-env", label: "端末のセーフエリアを避けて配置", cues: [/せーふえりあ|いんじけーたー|のっち|画面の端/u, /余白|被[るせ]|隠|避け|底|下|はみだ/u] },
  { slug: "css-media-width-range", label: "画面の幅ごとに条件を切り替える", cues: [/すまほ|もばいる|画面幅|広い画面|狭い画面/u, /広[いく]|狭[いく]|幅/u, /とき|場合|だけ|条件|切り替|解除|使い分/u] },
  { slug: "js-url-params", label: "URLのクエリから値を読む", cues: [/url|あどれす|検索ぱらめーた/u, /読む|取得|読み込|値|復元|更新したとき/u] },
  { slug: "js-url-params-update", label: "URLのクエリに選択や条件を反映", cues: [/url|あどれす|検索ぱらめーた/u, /覚え|変[えわ]|書[くき]|追加|更新|反映|保存/u] },
  { slug: "js-history-replace-state", label: "戻る履歴を増やさずURLを更新", cues: [/履歴|戻る|replaceState/iu, /増[やえ]|残さ|上書|同じ履歴/u] },
  { slug: "js-practice-state", label: "現在の選択と表示状態を保存して反映", cues: [/選択|かーど|選んだ|押しっぱなし|訪問者/u, /状態|覚え|保存|選び直|復元|重ならない/u] },
  { slug: "js-practice-accordion", label: "注意事項やFAQの開閉を切り替える", cues: [/faq|注意事項|開閉|あこーでぃおん/u, /開[くきい]|閉[じ]|展開|折り畳|切り替/u] },
  { slug: "html-detail-details-name-group", label: "複数のdetailsから一つだけ開く", cues: [/faq|注意事項|あこーでぃおん|details/u, /一件だけ|一つだけ|一個だけ|1件だけ|同時に一|どれか一|他を閉/u] },
  { slug: "css-attribute-selector", label: "属性の値に応じて見た目を切り替える", cues: [/状態|開閉|属性|注意事項/u, /色|記号|あいこん|見た目/u, /開[くい閉]|切り替|属性|変[えわ]/u] },
  { slug: "html-aria-expanded", label: "開いている状態を支援技術に伝える", cues: [/開閉|開いたか|開いている|閉じている|展開/u, /知らせ|把握|伝え|読み上げ|きーぼーど|aria-expanded/u] },
  { slug: "html-picture", label: "画面や環境に合わせて画像の構図を変える", cues: [/画像|写真/u, /別の構図|構図を変|縦.{0,5}切|縦長.{0,5}版|狭い.{0,8}縦|横長.{0,8}縦/u] },
  { slug: "html-img-srcset", label: "画面の密度に合わせて高解像度の素材を選ぶ", cues: [/画像|写真|端末/u, /高精細|解像度|画素|れちな|密度|鮮明/u] },
  { slug: "html-image-intrinsic-size", label: "画像到着前から表示する場所を予約", cues: [/画像|写真|ふぁいる/u, /到着まで|届くまで|読み[込こ].{0,8}前|先に|読み込み中/u, /跳ね|動かない|がた|かく|ずれ|場所|領域|余白/u] },
  { slug: "css-media-print", label: "印刷時の表示を指定", cues: [/印刷|紙出力|紙に|用紙/u, /とき|時に|場合|整[えう]|出力|印刷/u] },
  { slug: "css-value-print-color-adjust", label: "印刷で配色を維持するよう指定", cues: [/印刷|紙出力|紙に/u, /色|配色|背景/u, /保[つち]|維持|残[すし]|出[すし]|消え/u] },
  { slug: "css-value-break-inside-avoid", label: "印刷や段組みでまとまりの途中の分割を避ける", cues: [/印刷|紙|ぺーじ|段組/u, /切ら|分割|改ぺーじ|切れ|またぎ/u, /途中|まとま|項目|表|段落/u] },
  { slug: "css-value-font-display", label: "フォント到着前から文字を表示", cues: [/ふぉんと|書体/u, /先に|最初|あとで|後で|読め|届く|到着/u, /表示|読め|寄せ|置き換|切り替/u] },
  { slug: "js-input-value-as-number", label: "入力欄の値を数値として取得", cues: [/数字欄|数値|人数|金額|数量|number/u, /計算|合計|数値として|入力欄|選んだ|数字欄/u] },
  { slug: "html-output", label: "計算結果をフォーム内に表示", cues: [/合計|結果|料金/u, /計算/u, /入力|人[数]|数値|数量|ふぉーむ|反映|表示/u] },
  { slug: "html-readonly", label: "編集できる範囲とコピーできる範囲を分ける", cues: [/編集|書き換|入力できない|読み取り/u, /こぴー|変更できない|送信|編集できない/u, /欄|番号|入力|ふぉーむ/u] },
  { slug: "sortable-table", label: "見出しを押して表を並べ替える", cues: [/見出し|表|明細|列/u, /順|そーと|並べ替/u, /押|変更|切り替|どっち向き|整列/u] },
  { slug: "html-detail-aria-sort", label: "表の並び順を支援技術に伝える", cues: [/表|列|見出し|金額|明細/u, /順|並べ替|そーと|どっち向き/u, /読み上げ|支援技術|aria-sort/u] },
  { slug: "js-intl-number", label: "通貨や数値の表記を整える", cues: [/金額|料金|数字|通貨|円の表記/u, /表記|桁区切|円|かんま|整え|表示/u] },
  { slug: "js-array-to-sorted", label: "元データを残して並び替える", cues: [/配列|表|見出し|明細/u, /順を変|並[べび]|そーと/u, /元.{0,7}(?:保|残|変えな|変えず|変更せ|破壊せ)|非破壊|別の配列|どっち向き|押して金額/u] },
  { slug: "css-media-color-scheme", label: "端末の配色設定を読み取る", cues: [/配色|だーく|らいと|てーま/u, /端末|しすてむ|os|利用者の設定/u] },
  { slug: "css-variables", label: "共通の色や寸法をCSS変数で管理", cues: [/配色|色|余白|寸法|てーま/u, /画面全体へ|全体に反映|まとめて|同じ値|共通|設定を共有|css変数/u] },
  { slug: "js-practice-theme", label: "選んだ状態をページの配色に反映", cues: [/配色|背景|てーま/u, /選[ん択]|利用者|訪問者|現在位置|共通状態/u, /反映|変更|変え|切り替|揃え/u] },
  { slug: "html-blockquote", label: "ひとまとまりの引用文を記述", cues: [/引用/u, /まとまり|長い|段落|発言|本文|印刷/u] },
  { slug: "html-bdi", label: "右書きと左書きの文字の混在を分離", cues: [/右書き|右から|あらびあ|へぶらい|文字方向/u, /混ざ|名前|順を乱|独立|周囲|前後/u] },
];

const separators = /[。！？、，；;\n]+|(?:して|したら|したとき|し)(?=さらに|その後|次に|同時|一方|入力欄|送信|端末|別)|(?:そのあと|その後|次に|さらに|かつ|一方で|同時に|それから)/u;

export function splitSearchClauses(query: string) {
  return query.split(separators).map((part) => part.trim()).filter((part) => part.length >= 4);
}

export function detectSearchCapabilities(query: string, allowContext = true) {
  const clauses = splitSearchClauses(query);
  const matches = new Map<string, { slug: string; label: string; strength: number; clause: number }>();
  for (const { slug, label, cues, excludes } of capabilities) {
    if (excludes?.test(query)) continue;
    if ((slug === "js-event-mouse-enter" || slug === "js-event-pointer-enter") && visualHover.test(query)) continue;
    const local = clauses.findIndex((clause) => cues.every((cue) => cue.test(clause)));
    if (local >= 0) {
      const strength = cues.length + 2;
      if ((matches.get(slug)?.strength ?? 0) < strength) matches.set(slug, { slug, label, strength, clause: local });
      continue;
    }
    if (allowContext && clauses.length > 1 && cues.every((cue) => cue.test(query))) {
      // Require a local action plus at least one local cue before using context from another clause.
      const context = clauses.findIndex((clause) => cues.at(-1)!.test(clause) && cues.slice(0, -1).some((cue) => cue.test(clause)));
      if (context >= 0 && (matches.get(slug)?.strength ?? 0) < cues.length) {
        matches.set(slug, { slug, label, strength: cues.length, clause: context });
      }
    }
  }
  return { clauses, matches: [...matches.values()] };
}

export function getCapabilitySuggestions(input: string) {
  return detectSearchCapabilities(normalize(input), false).matches.sort((a, b) => b.strength - a.strength);
}
