
import type { Variant } from "./variants.ts";

export const v22Variants: Readonly<Record<string, readonly Variant[]>> = {
  card: [
    { label: "最小構成・見出しと案内", code: {
      html: "<article><h2>サポート窓口</h2><p>初めての方は受付方法をご確認ください。</p></article>",
    } },
    { label: "実務版・メディアの記事一覧", code: {
      html: `<section class="desk-journal" aria-label="制作ノート">
  <article><time datetime="2026-10-15">10月15日</time><div><h2><a href="#desk-journal-spacing">余白を揃える前に決めること</a></h2><p>見出しと本文の距離を、情報のまとまりから決めます。</p></div></article>
  <article><time datetime="2026-10-08">10月8日</time><div><h2><a href="#desk-journal-links">リンクの文言を点検する</a></h2><p>移動先が分かるページ名を使うと、一覧から選びやすくなります。</p></div></article>
  <section id="desk-journal-spacing"><h3>余白の考え方</h3><p>見出しと本文の間隔は、別の節との間隔より小さく取ります。</p></section>
  <section id="desk-journal-links"><h3>リンクの文言</h3><p>操作の結果が伝わる名詞と動詞を選びます。</p></section>
</section>`,
      css: `.desk-journal { color:#263644; max-inline-size:43rem; }
.desk-journal article { display:grid; grid-template-columns:5rem 1fr; gap:8px; padding:12px 0; border-block-start:1px solid #a8b5be; }
.desk-journal time { font-variant-numeric:tabular-nums; color:#405963; }
.desk-journal article h2 { margin:0; font-size:1.05rem; }
.desk-journal p { margin:2px 0 0; }
.desk-journal article a { color:#173f50; text-decoration-color:#71969d; }
.desk-journal article a:hover { text-decoration-thickness:2px; }
.desk-journal section { border-block-start:1px solid #a8b5be; padding-block:10px; }
.desk-journal section h3 { margin:0; }
.desk-journal section:target { background:#eaf3f1; }
@media(max-width:25rem) { .desk-journal article { grid-template-columns:1fr; gap:3px; } }`,
    } },
    { label: "実務版・ECの商品比較", code: {
      html: `<article class="shop-item">
  <div><p class="shop-item-spec">A5 · 方眼</p><h2>持ち歩き用ノート</h2><p>打ち合わせのメモや、資料の下書きに使える薄型タイプ。</p></div>
  <p class="shop-item-price"><span>表示例</span><b>¥480</b><small>税込</small></p>
  <details><summary>仕様を見る</summary><dl><dt>ページ数</dt><dd>48ページ</dd><dt>用紙</dt><dd>クリーム色</dd></dl></details>
</article>`,
      css: `.shop-item { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:12px; max-inline-size:33rem; padding:16px; color:#3b2823; background:#f4ede4; }
.shop-item :is(p,h2,dl) { margin:0; }
.shop-item h2 { font-size:1.15rem; }
.shop-item .shop-item-spec { font-size:.9rem; color:#6b483d; }
.shop-item .shop-item-price { display:grid; align-content:end; text-align:end; }
.shop-item-price b { font-size:1.2rem; font-variant-numeric:tabular-nums; }
.shop-item details { grid-column:1/-1; border-block-start:1px solid #c2a497; }
.shop-item summary { cursor:pointer; min-block-size:44px; padding:10px 0; }
.shop-item dl { display:grid; grid-template-columns:auto 1fr; gap:4px 12px; }
.shop-item dd { margin:0; }
@media(max-width:22rem) { .shop-item { grid-template-columns:1fr; } .shop-item .shop-item-price { display:flex; align-items:baseline; gap:6px; } }`,
    } },
  ],
  "sticky-cta-bar": [
    { label: "最小構成・画面の下に固定", code: {
      html: "<p id='demo-help'>来店予約の案内</p><a class='demo-fixed' href='#demo-help'>予約方法を見る</a>",
      css: ".demo-fixed { position: fixed; inset-block-end: 0; inset-inline: 0; padding: 12px; background: white; }",
    } },
    { label: "実務版・資料請求を支えるスマホ導線", code: {
      html: `<section class="lead-summary"><h2>法人向けの資料請求</h2><p>お申し込みの前に、提供内容とサポート範囲をご確認ください。</p>
  <p id="lead-summary-info">窓口で提供内容をご案内します。これは表示方法の見本です。</p>
  <div class="lead-summary-bar"><span>資料の内容を確認</span><a href="#lead-summary-info">受け取り方法へ</a></div>
</section>`,
      css: `.lead-summary { color:#25395a; }
.lead-summary h2 { margin:0; font-size:1.35rem; }
.lead-summary-bar { display:none; }
@media (max-width:37rem) {
  .lead-summary { padding-block-end:calc(6rem + env(safe-area-inset-bottom,0px)); }
  .lead-summary-bar { position:fixed; inset:auto 0 0; background:#ecf0f6; border-top:1px solid #9fadc1; padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px)); display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; }
  .lead-summary-bar a { min-block-size:44px; display:inline-flex; align-items:center; background:#243d64; color:white; padding:6px 11px; text-decoration:none; }
  .lead-summary-bar a:focus-visible { outline:2px solid #243d64; outline-offset:3px; }
}
.lead-summary :target { outline:2px solid #284c70; scroll-margin-block:1rem 7rem; }`,
    } },
  ],
  alert: [
    { label: "最小構成・重要な案内", code: {
      html: "<p><strong>お知らせ</strong>　点検時間中は受付を停止します。</p>",
    } },
    { label: "実務版・業務システムの点検案内", code: {
      html: `<aside class="service-window" aria-label="点検のお知らせ">
  <h2>夜間の定期点検について</h2>
  <dl><dt>受付を停止する時間</dt><dd><time datetime="22:00">22:00</time>〜翌<time datetime="06:00">06:00</time></dd></dl>
  <p>入力中の内容は点検開始前に保存してください。時間は画面表示例です。</p>
</aside>`,
      css: `.service-window { max-inline-size:40rem; color:#41351e; background:#f5f0e3; border-block:1px solid #b5a269; padding:12px 16px; }
.service-window h2 { font-size:1.1rem; margin:0 0 6px; }
.service-window dl { display:flex; flex-wrap:wrap; gap:4px 14px; margin:0; }
.service-window dt { font-size:.95rem; }
.service-window dd { margin:0; font-weight:650; font-variant-numeric:tabular-nums; }
.service-window p { margin:6px 0 0; }`,
    } },
  ],
  footer: [
    { label: "最小構成・窓口の表記", code: {
      html: "<footer><p>制作相談窓口</p><small>© 制作相談窓口</small></footer>",
    } },
    { label: "実務版・企業サイトの問い合わせ先", code: {
      html: `<footer class="office-footer">
  <div><p class="office-name">青葉制作室</p><p>制作と更新に関するご相談窓口</p></div>
  <section><h2>問い合わせ</h2><address>平日 10:00〜17:00</address><p>ご連絡時に希望される作業内容をお知らせください。</p></section>
  <small>青葉制作室はサンプル用の架空名称です。</small>
</footer>`,
      css: `.office-footer { display:grid; gap:14px 22px; padding:16px; color:#ecf2ed; background:#243b32; }
.office-footer :is(p,h2,address) { margin:0; }
.office-footer .office-name { font-weight:700; font-size:1.2rem; }
.office-footer h2 { font-size:1rem; }
.office-footer address { font-style:normal; }
.office-footer small { grid-column:1/-1; border-block-start:1px solid #788c82; padding-block-start:8px; }
@media(min-width:32rem) { .office-footer { grid-template-columns: 1fr 1fr; } }`,
    } },
  ],
};
