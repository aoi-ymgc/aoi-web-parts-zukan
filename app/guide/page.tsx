import type { Metadata } from "next";
import Link from "next/link";
import { catalogBySlug, categoryCounts, partCatalog, type CatalogPart } from "../../data/catalog";
import {
  absoluteUrl,
  buildGuideJsonLd,
  categoryPath,
  partPath,
  seoCategories,
} from "../../data/seo";
import { JsonLd, SubpageShell } from "../../components/subpage-shell";

const guideTitle = "初心者向けWebパーツ・JavaScript逆引きガイド｜名前がわからない・動かないを解決｜Webパーツ図鑑";
const guideDescription =
  "「Webパーツの名前がわからない」「JavaScriptがわからない・動かない」IT初心者〜中級者のための無料学習＆実務ガイド。見た目別の早見表、JS基礎とつまずき解決、コピペ実例をまとめています。";

export const metadata: Metadata = {
  title: guideTitle,
  description: guideDescription,
  alternates: { canonical: "/guide" },
  openGraph: {
    title: guideTitle,
    description: guideDescription,
    type: "article",
    url: absoluteUrl("/guide"),
    locale: "ja_JP",
    images: [
      {
        url: "/ogp.png",
        width: 1200,
        height: 630,
        alt: "初心者向けWebパーツ・JavaScript逆引きガイド｜Webパーツ図鑑",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: guideTitle,
    description: guideDescription,
    images: ["/ogp.png"],
  },
};

const partLookupGroups = [
  {
    title: "押したら開く・閉じるパーツ",
    hint: "FAQ・注意書き・ポップアップ・スマホメニューなど",
    slugs: ["accordion", "html-details", "modal", "drawer"],
  },
  {
    title: "切り替える・選ぶパーツ",
    hint: "画面内の表示切替・オンオフ設定・メニュー選択",
    slugs: ["tabs", "toggle", "dropdown", "select"],
  },
  {
    title: "伝える・並べる・案内するパーツ",
    hint: "一覧カード・表・完了通知・補足・現在地表示",
    slugs: ["card", "table", "toast", "tooltip", "breadcrumb"],
  },
  {
    title: "ページの骨格・入力パーツ",
    hint: "ヘッダー・ヒーロー・ボタン・フォーム入力・バリデーション",
    slugs: ["header", "hero", "button", "text-input", "checkbox", "validation", "footer"],
  },
] as const;

const jsGuideGroups = [
  {
    title: "1. まず押さえるJavaScript基本文法",
    hint: "変数・条件分岐・関数・配列操作を短い例と結果で確認",
    slugs: ["js-const", "js-let", "js-if", "js-function", "js-arrow", "js-array", "js-object", "js-map", "js-filter"],
  },
  {
    title: "2. 画面（HTML）を動かすDOMとイベント",
    hint: "ボタンを押した・読み込み終わったなどのきっかけで画面を変える",
    slugs: ["term-dom", "js-event-dom-ready", "js-event-click", "beginner-js-class-toggle-state"],
  },
  {
    title: "3. JavaScriptが動かない・エラーが出たとき",
    hint: "実務や学習で最もよく出会うエラーの原因と修正コード",
    slugs: ["fix-null", "fix-click", "fix-double-event", "fix-reference-error", "fix-syntax-error", "fix-number-string"],
  },
] as const;

const cssTroubleSlugs = [
  "fix-horizontal-overflow",
  "fix-specificity",
  "fix-stacking",
  "fix-sticky",
  "fix-image-gap",
  "fix-flex-min-width",
  "css-center",
  "css-image-overlay",
  "css-grid-columns",
  "css-clamp",
] as const;

const practiceRecipeSlugs = [
  "beginner-details-faq",
  "beginner-form-button-type",
  "beginner-css-state-class",
  "sticky-cta-bar",
  "git-status-short",
  "git-diff-working-tree",
] as const;

const guideFaqs = [
  {
    question: "Webパーツ図鑑は無料で学習や実務に使えますか？",
    answer:
      "はい、会員登録や課金なしで全記事と動くサンプルを無料で閲覧・コピーできます。実務に組み込む際は、対象ブラウザでの動作確認と勤務先・案件の規定確認を行ってください。",
  },
  {
    question: "Webパーツの正式名称がわからなくても探せますか？",
    answer:
      "探せます。トップページの検索欄に「押したら開く」「画像の上に文字を重ねる」「なんか横にはみ出る」のような見た目や症状の日本語をそのまま入力すると、該当するWebパーツやCSS・JavaScript記事を逆引きできます。",
  },
  {
    question: "JavaScriptがわからない初心者でも使えますか？",
    answer:
      "使えます。HTMLとCSSだけで動く「JS不要」のパーツに絞って探せるほか、JavaScriptの基本文法・DOM操作・よくあるエラーの直し方・Chrome開発者ツールで原因を追うデバッグ練習まで段階的に学べます。",
  },
  {
    question: "サンプルコードを編集してからコピーできますか？",
    answer:
      "はい。各記事の詳細画面にある「コピー用下書きを編集」から文言やクラス名を調整してコピーできます。プレビュー見本は元のサンプルのまま隔離実行されるため、安心して確認できます。",
  },
] as const;

function resolveSlugs(slugs: readonly string[]): CatalogPart[] {
  return slugs
    .map((slug) => catalogBySlug.get(slug))
    .filter((item): item is CatalogPart => Boolean(item));
}

export default function GuidePage() {
  return (
    <SubpageShell active="guide" mainClassName="container seo-directory-page">
      <JsonLd data={buildGuideJsonLd(guideFaqs)} />

      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <ol>
          <li><Link href="/" prefetch={false}>Webパーツ図鑑</Link></li>
          <li aria-current="page">初心者・実務ガイド</li>
        </ol>
      </nav>

      <header className="seo-hero">
        <p className="seo-eyebrow">IT初心者・中級者のための無料リファレンス · 全 {partCatalog.length.toLocaleString("ja-JP")} 記事</p>
        <h1>Webパーツ・JavaScript逆引きガイド</h1>
        <p className="seo-lead">
          「このWebパーツの名前がわからない」「JavaScriptがわからない・動かない」「CSSでレイアウトが崩れた」ときに、見た目や悩みから最短で答えと動くコードへたどり着くための案内ページです。
        </p>
        <div className="seo-jump-bar" aria-label="ガイド内メニュー">
          <a href="#unknown-parts">名前がわからないパーツ</a>
          <a href="#learn-javascript">JavaScriptがわからないとき</a>
          <a href="#css-trouble">CSS崩れ・レイアウト</a>
          <a href="#practice-recipes">実務の基本レシピ</a>
          <a href="#all-categories">全13カテゴリ</a>
          <a href="#guide-faq">よくある質問</a>
        </div>
      </header>

      <section id="unknown-parts" className="seo-section" aria-labelledby="unknown-parts-title">
        <div className="section-heading">
          <h2 id="unknown-parts-title">1.「名前がわからない」Webパーツ 見た目・動き別早見表</h2>
          <Link href={categoryPath("ui-parts")} prefetch={false} className="seo-inline-more">UI・Webパーツ全件を見る →</Link>
        </div>
        <p className="seo-section-note">
          デザインカンプや既存サイトで見かける部品を「どんな動きをするか」から引けます。各ページで動く見本とHTML・CSS・JavaScriptコードを確認できます。
        </p>
        <div className="seo-guide-stack">
          {partLookupGroups.map((group) => (
            <div key={group.title} className="seo-guide-group">
              <h3>{group.title}</h3>
              <p className="seo-group-hint">{group.hint}</p>
              <ul className="seo-peer-grid">
                {resolveSlugs(group.slugs).map((part) => (
                  <li key={part.slug}>
                    <Link href={partPath(part.slug)} prefetch={false}>
                      <span className="seo-card-top">
                        <span className={`level level-${part.level}`}>{part.level}</span>
                        <small>{part.javascriptRequired ? "JS使用" : "JS不要"}</small>
                      </span>
                      <strong>{part.nameJa}</strong>
                      {part.nameJa !== part.name && <small className="seo-en-name">{part.name}</small>}
                      <span>{part.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="learn-javascript" className="seo-section" aria-labelledby="learn-js-title">
        <div className="section-heading">
          <h2 id="learn-js-title">2.「JavaScriptがわからない」ときのつまずき別ガイド</h2>
          <Link href={categoryPath("javascript")} prefetch={false} className="seo-inline-more">JavaScript全件を見る →</Link>
        </div>
        <p className="seo-section-note">
          JavaScriptは「値の扱い（文法）」「画面の操作（DOM・イベント）」「原因の追い方（エラー対処・デバッグ）」の3つに分けて調べると実務で迷いにくくなります。
        </p>
        <div className="seo-guide-stack">
          {jsGuideGroups.map((group) => (
            <div key={group.title} className="seo-guide-group">
              <h3>{group.title}</h3>
              <p className="seo-group-hint">{group.hint}</p>
              <ul className="seo-peer-grid">
                {resolveSlugs(group.slugs).map((part) => (
                  <li key={part.slug}>
                    <Link href={partPath(part.slug)} prefetch={false}>
                      <span className="seo-card-top">
                        <span className={`level level-${part.level}`}>{part.level}</span>
                        <small>{part.category}</small>
                      </span>
                      <strong>{part.nameJa}</strong>
                      {part.nameJa !== part.name && <small className="seo-en-name">{part.name}</small>}
                      <span>{part.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <aside className="seo-next-banner" aria-label="デバッグ練習への案内">
          <div>
            <h3>ブラウザの開発者ツールで原因を追う練習をする</h3>
            <p>「クリックしても動かない」「1回押すと2回実行される」といった実務の不具合を、Chrome・EdgeのDevToolsで調べながら学べます。</p>
          </div>
          <div className="seo-next-actions">
            <Link href="/debug" prefetch={false} className="seo-action-primary">実務デバッグ練習を開く →</Link>
            <Link href={categoryPath("javascript-patterns")} prefetch={false} className="seo-action-secondary">JS実務パターンを見る</Link>
          </div>
        </aside>
      </section>

      <section id="css-trouble" className="seo-section" aria-labelledby="css-trouble-title">
        <div className="section-heading">
          <h2 id="css-trouble-title">3. HTML・CSSのレイアウト崩れ＆よくある悩み解決</h2>
          <Link href={categoryPath("troubleshooting")} prefetch={false} className="seo-inline-more">トラブル解決全件を見る →</Link>
        </div>
        <ul className="seo-peer-grid">
          {resolveSlugs(cssTroubleSlugs).map((part) => (
            <li key={part.slug}>
              <Link href={partPath(part.slug)} prefetch={false}>
                <span className="seo-card-top">
                  <span className={`level level-${part.level}`}>{part.level}</span>
                  <small>{part.category}</small>
                </span>
                <strong>{part.nameJa}</strong>
                {part.nameJa !== part.name && <small className="seo-en-name">{part.name}</small>}
                <span>{part.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="practice-recipes" className="seo-section" aria-labelledby="practice-recipes-title">
        <div className="section-heading">
          <h2 id="practice-recipes-title">4. 実務でそのまま試せる基本レシピ＆確認コマンド</h2>
          <Link href={categoryPath("recipes")} prefetch={false} className="seo-inline-more">実務向けレシピ全件を見る →</Link>
        </div>
        <ul className="seo-peer-grid">
          {resolveSlugs(practiceRecipeSlugs).map((part) => (
            <li key={part.slug}>
              <Link href={partPath(part.slug)} prefetch={false}>
                <span className="seo-card-top">
                  <span className={`level level-${part.level}`}>{part.level}</span>
                  <small>{part.category}</small>
                </span>
                <strong>{part.nameJa}</strong>
                {part.nameJa !== part.name && <small className="seo-en-name">{part.name}</small>}
                <span>{part.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="all-categories" className="seo-section" aria-labelledby="all-categories-title">
        <div className="section-heading">
          <h2 id="all-categories-title">5. 全13カテゴリから記事を探す</h2>
          <Link href="/#parts" prefetch={false} className="seo-inline-more">トップの検索画面へ →</Link>
        </div>
        <ul className="seo-category-grid">
          {seoCategories.map((item) => (
            <li key={item.slug}>
              <Link href={categoryPath(item.slug)} prefetch={false}>
                <strong>{item.topic}</strong>
                <small>{(categoryCounts[item.topic] ?? 0).toLocaleString("ja-JP")} 件</small>
                <span>{item.shortNote}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="guide-faq" className="seo-section" aria-labelledby="guide-faq-title">
        <div className="section-heading">
          <h2 id="guide-faq-title">6. よくある質問（FAQ）</h2>
        </div>
        <dl className="seo-faq-list">
          {guideFaqs.map(({ question, answer }) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </SubpageShell>
  );
}
