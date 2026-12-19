import type { CatalogPart } from "./catalog.ts";
import type { Topic } from "./schema.ts";

export const SITE_ORIGIN = "https://aoi-web-parts-zukan.aoiroymgc.workers.dev";
export const SITE_URL = `${SITE_ORIGIN}/`;
export const SITE_NAME = "Webパーツ図鑑";
export const DEFAULT_PAGE_TITLE = "Webパーツ図鑑｜Web制作の逆引き辞典";
export const DEFAULT_PAGE_DESCRIPTION =
  "作りたい見た目や動き、困っている症状から、HTML・CSS・JavaScriptと実装例を探すWeb制作の逆引き辞典。";

export type SeoCategory = {
  slug: string;
  topic: Topic;
  title: string;
  heading: string;
  description: string;
  intro: string;
  shortNote: string;
  starterSlugs: readonly string[];
};

export const seoCategories: readonly SeoCategory[] = [
  {
    slug: "ui-parts",
    topic: "UI・Webパーツ",
    title: "UI・Webパーツ一覧｜名前・役割・HTML/CSS/JSコード例｜Webパーツ図鑑",
    heading: "UI・Webパーツ一覧",
    description:
      "アコーディオン・モーダル・タブ・ボタン・ヘッダーなど定番Webパーツの名前と役割、動く見本とHTML・CSS・JavaScriptコード例を初心者〜実務向けにまとめています。",
    intro:
      "「画面のあの部品、何という名前？」というIT初心者の方から、アクセシビリティやキーボード操作まで押さえて実装したい中級者の方まで使えるWebパーツ一覧です。",
    shortNote: "アコーディオン・モーダル・タブなど定番UIの動く見本とコード",
    starterSlugs: ["button", "accordion", "tabs", "modal", "drawer", "breadcrumb"],
  },
  {
    slug: "javascript",
    topic: "JavaScript",
    title: "JavaScript基礎・DOM・イベント一覧｜初心者〜実務の逆引き辞典｜Webパーツ図鑑",
    heading: "JavaScript 逆引き一覧",
    description:
      "「JavaScriptがわからない」初心者から実務で使う中級者まで。変数・配列・DOM操作・イベント処理・非同期処理を短いコード例と実行結果で逆引きできます。",
    intro:
      "JavaScriptの基本文法からブラウザのDOM操作・イベント・Web APIまでを、目的別に探せる逆引き一覧です。つまずきやすいエラーやデバッグ方法もあわせて確認できます。",
    shortNote: "基本文法・DOM操作・イベント・APIを結果つきコードで逆引き",
    starterSlugs: ["js-const", "js-function", "js-map", "js-event-click", "js-event-dom-ready", "fix-null"],
  },
  {
    slug: "javascript-patterns",
    topic: "JavaScript実務パターン",
    title: "JavaScript実務パターン一覧｜現場でよく使うイベント・状態管理コード｜Webパーツ図鑑",
    heading: "JavaScript実務パターン一覧",
    description:
      "クリック・入力・スクロール・モーダル・フォーム制御など、Web制作の現場でよく使うJavaScript実装パターンを処理フローと動くサンプルで解説します。",
    intro:
      "基礎文法を一通り学んだあと「実務の画面でどう組み立てるか」で迷う方向けに、イベント設計・状態更新・二重実行防止などの実践パターンを整理しています。",
    shortNote: "現場で頻出のイベント設計・状態管理・入力制御パターン",
    starterSlugs: ["js-event-dom-ready", "js-event-click", "js-event-double-click", "beginner-js-class-toggle-state"],
  },
  {
    slug: "html",
    topic: "HTML",
    title: "HTML要素・属性・セマンティクス一覧｜初心者〜実務の逆引き辞典｜Webパーツ図鑑",
    heading: "HTML 要素・属性一覧",
    description:
      "HTMLタグの意味、使い分け、フォーム・見出し・画像・details要素など、JS不要で動く標準HTML機能とアクセシブルなマークアップ例を逆引きできます。",
    intro:
      "正しいHTML要素と属性を選ぶと、JavaScriptを減らしながら検索エンジンにも読み上げソフトにも伝わりやすいページになります。基礎から実務の使い分けまで収録しています。",
    shortNote: "意味のあるタグ選び・属性・JS不要の標準HTML機能",
    starterSlugs: ["html-details", "html-dialog", "html-picture", "beginner-details-faq", "beginner-form-button-type"],
  },
  {
    slug: "css",
    topic: "CSS",
    title: "CSSプロパティ・レイアウト・デザイン一覧｜逆引きコード集｜Webパーツ図鑑",
    heading: "CSS レイアウト・スタイル一覧",
    description:
      "Flexbox・Grid・中央揃え・画像に文字を重ねる方法・余白・装飾など、作りたい見た目から探せるCSS逆引きコード集です。",
    intro:
      "「中央に寄せたい」「画像の上に文字を置きたい」「余白が崩れる」といった見た目の目的や悩みから、すぐ試せるCSSの書き方と注意点を調べられます。",
    shortNote: "Flexbox・Grid・中央揃え・重ね合わせなど見た目別CSS",
    starterSlugs: ["css-center", "css-flex-center", "css-grid-columns", "css-image-overlay", "css-clamp"],
  },
  {
    slug: "troubleshooting",
    topic: "エラー・トラブル解決",
    title: "HTML・CSS・JavaScriptエラー・トラブル解決一覧｜原因と直し方｜Webパーツ図鑑",
    heading: "エラー・トラブル解決一覧",
    description:
      "横スクロールが出る・CSSが効かない・z-indexが効かない・ボタンを押しても動かない・Cannot read properties of nullなど、よくある不具合の原因と修正コード集。",
    intro:
      "実務や学習中に「なぜか動かない」「レイアウトが崩れた」と詰まったときに、症状やエラーメッセージから原因の確認手順と修正前・修正後コードを確認できます。",
    shortNote: "崩れ・効かない・JSエラーの原因確認とBefore/After修正例",
    starterSlugs: ["fix-horizontal-overflow", "fix-click", "fix-null", "fix-specificity", "fix-stacking", "fix-double-event"],
  },
  {
    slug: "recipes",
    topic: "実務向けレシピ",
    title: "Web制作の実務向けレシピ一覧｜コピペで試せる完成UIコード集｜Webパーツ図鑑",
    heading: "実務向けレシピ一覧",
    description:
      "LP・コーポレートサイト・管理画面でよく使うUIとレイアウトを、HTML・CSS・JavaScriptの完成コードとカスタマイズ手順つきでまとめました。",
    intro:
      "単体のタグやプロパティを組み合わせた「現場でそのままベースにできる構成例」です。コピー用下書きで調整してから手元の制作へ持ち帰れます。",
    shortNote: "コピペして調整できる完成UI・レイアウトの実践レシピ",
    starterSlugs: ["accordion", "tabs", "modal", "sticky-cta-bar", "css-grid-columns", "css-image-overlay"],
  },
  {
    slug: "responsive",
    topic: "レスポンシブ",
    title: "レスポンシブデザイン・スマホ対応コード一覧｜HTML/CSS実務逆引き｜Webパーツ図鑑",
    heading: "レスポンシブ・スマホ対応一覧",
    description:
      "スマホ・タブレット・PCで崩れないレスポンシブ表、ドロワーメニュー、可変グリッド、画像出し分け、文字サイズ調整のHTML・CSS実装例を解説。",
    intro:
      "画面幅が変わったときの折り返し・横はみ出し・操作しやすさなど、スマホ対応でつまずきやすいポイントを実務基準のコードでまとめています。",
    shortNote: "スマホ幅で崩れないレイアウト・画像・表・メニュー対応",
    starterSlugs: ["sticky-cta-bar", "hamburger", "drawer", "css-grid-columns", "css-clamp", "html-picture"],
  },
  {
    slug: "forms",
    topic: "フォーム",
    title: "HTMLフォーム・入力UI・バリデーション一覧｜実装コード集｜Webパーツ図鑑",
    heading: "フォーム・入力UI一覧",
    description:
      "テキスト入力・チェックボックス・ラジオボタン・セレクト・バリデーション・送信防止など、使いやすく安全なWebフォームの実装例を逆引きできます。",
    intro:
      "問い合わせフォームや登録画面で頻出する入力部品と、誤送信防止・入力チェック・スマホでの拡大防止などの実務ポイントを整理しています。",
    shortNote: "入力部品・バリデーション・ボタンのtype・誤送信対策",
    starterSlugs: ["text-input", "checkbox", "radio", "select", "validation", "beginner-form-button-type"],
  },
  {
    slug: "animation",
    topic: "アニメーション",
    title: "CSS・JavaScriptアニメーション一覧｜動きの見本とコード例｜Webパーツ図鑑",
    heading: "アニメーション・動き一覧",
    description:
      "フェードイン・スクロール連動・ホバー拡大・ローディング・スケルトンUIなど、Webサイトに自然な動きを付けるCSS/JS実装例と負荷・配慮の注意点。",
    intro:
      "「動きを減らす」環境設定への配慮やパフォーマンスも含めて、過度にならない実用的なアニメーションの作り方をまとめています。",
    shortNote: "フェード・スクロール表示・ホバー・読み込み表示の実装例",
    starterSlugs: ["css-fade-in", "scroll-reveal", "css-hover-scale", "skeleton", "spinner", "progress"],
  },
  {
    slug: "terms",
    topic: "技術用語",
    title: "Web制作・JavaScript技術用語一覧｜IT初心者向け解説・コード例｜Webパーツ図鑑",
    heading: "Web制作・IT技術用語一覧",
    description:
      "DOM・API・CDN・セレクター・コールバックなど、Web制作やJavaScript学習でよく出会う専門用語を初心者向けに短いコード例とセットで解説します。",
    intro:
      "ドキュメントや現場の会話に出てくるけれど意味があいまいになりやすい用語を、「何の場面で使うか」と具体的なコード断片つきで解説しています。",
    shortNote: "DOM・API・セレクター・コールバックなど重要用語を図解的に整理",
    starterSlugs: ["term-dom", "term-api", "term-selector", "term-callback", "term-cdn"],
  },
  {
    slug: "jquery",
    topic: "jQuery",
    title: "jQueryの使い方・Vanilla JS比較一覧｜保守・実務向け逆引き｜Webパーツ図鑑",
    heading: "jQuery 保守・逆引き一覧",
    description:
      "既存サイト保守で出会うjQueryの読み方、開閉・イベント・DOM操作の意味と、標準JavaScriptとの違いを分かりやすく確認できます。",
    intro:
      "実務の保守案件でjQueryのコードを読む・直す必要がある方向けに、代表的な書き方と現代の標準JavaScriptとの対応関係をまとめています。",
    shortNote: "既存サイト保守で役立つjQueryの読み方と標準JSとの比較",
    starterSlugs: ["term-jquery-slide"],
  },
  {
    slug: "sass",
    topic: "Sass・SCSS",
    title: "Sass・SCSSの書き方・実務テクニック一覧｜逆引き辞典｜Webパーツ図鑑",
    heading: "Sass・SCSS 逆引き一覧",
    description:
      "mixin・変数・ネスト・分割設計など、Web制作の現場で使われるSass・SCSSの基本構文と保守しやすい書き方をコード例で解説。",
    intro:
      "既存の制作案件やチーム開発でよく使われるSCSSの構文と、CSSカスタムプロパティとの使い分けを整理しています。",
    shortNote: "mixin・変数・分割管理など現場で使うSCSSの書き方",
    starterSlugs: ["term-scss-mixin"],
  },
] as const;

export const seoCategoryBySlug = new Map<string, SeoCategory>(
  seoCategories.map((item) => [item.slug, item]),
);

export const seoCategoryByTopic = new Map<Topic, SeoCategory>(
  seoCategories.map((item) => [item.topic, item]),
);

export function absoluteUrl(path: string) {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export function partPath(slug: string) {
  return `/parts/${slug}`;
}

export function categoryPath(slug: string) {
  return `/category/${slug}`;
}

export function primaryCategoryForPart(part: Pick<CatalogPart, "category" | "topics">): SeoCategory {
  const fromCategory = seoCategoryByTopic.get(part.category as Topic);
  if (fromCategory) return fromCategory;
  for (const topic of part.topics) {
    const match = seoCategoryByTopic.get(topic);
    if (match) return match;
  }
  return seoCategories[0];
}

function proficiencyLevelOf(level: string) {
  if (level === "初級") return "Beginner";
  if (level === "中級") return "Intermediate";
  return "Expert";
}

function formatNamePair(name: string, nameJa: string) {
  const cleanJa = nameJa.replace(/とは$/u, "");
  return cleanJa === name ? cleanJa : `${cleanJa}（${name}）`;
}

function conceptExampleLabel(language: string) {
  switch (language) {
    case "HTTP / 操作例":
      return "設定・確認例";
    case "構成":
      return "導入構成例";
    case "開発者ツール":
    case "DevTools":
      return "DevTools確認手順";
    case "Git（ターミナル）":
      return "Gitコマンド例";
    case "Text":
      return "記述例";
    default:
      return `${language}コード例`;
  }
}

export function buildPartSeo(part: CatalogPart) {
  const pair = part.slug === "js-string-trim"
    ? "文字列の前後空白を除く（String.trim()・実務例）"
    : formatNamePair(part.name, part.nameJa);
  const primaryCategory = primaryCategoryForPart(part);
  const kind = part.entry?.kind ?? "legacy";
  const jsLabel = part.javascriptRequired ? "HTML・CSS・JavaScript" : "HTML・CSS";

  let title: string;
  let description: string;

  if (kind === "troubleshooting" && part.entry?.kind === "troubleshooting") {
    const isErrorName = /^[A-Za-z][A-Za-z0-9\s._:-]*$/u.test(part.nameJa);
    const subject = isErrorName ? part.nameJa : `${part.nameJa}とき`;
    title = `${subject}の原因と修正方法（${part.entry.language}）｜${SITE_NAME}`;
    description = `${subject}の原因と直し方。${part.description} 確認手順と修正前・修正後（${part.entry.language}）のコード例を初心者〜実務向けに解説します。`;
  } else if (kind === "legacy") {
    title = `${pair}の作り方・${part.javascriptRequired ? "HTML/CSS/JS" : "HTML/CSS"}コード例｜${SITE_NAME}`;
    description = `${pair}とは？${part.description} 動く見本プレビューとコピーして使える${jsLabel}コード、アクセシビリティと注意点を解説します。`;
  } else if (kind === "sample") {
    title = `${pair}の実装例・サンプルコード｜${SITE_NAME}`;
    description = `${pair}の書き方と動くサンプル。${part.description} 使う場面・カスタマイズ方法・注意点まで初心者〜中級者向けに解説します。`;
  } else if (part.entry?.kind === "concept") {
    const exampleLabel = conceptExampleLabel(part.entry.language);
    title = `${pair}とは？使い方と${exampleLabel}｜${SITE_NAME}`;
    description = `${pair}の意味と使い方。${part.description} ${exampleLabel}・実行結果・使う場面と注意点を分かりやすく解説します。`;
  } else {
    title = `${pair}とは？｜${SITE_NAME}`;
    description = `${pair}の解説と実装例。${part.description}`;
  }

  const keywords = [...new Set([
    part.nameJa,
    part.name,
    ...part.topics,
    ...part.aliases.slice(0, 6),
    "Web制作",
    "逆引き",
  ])];

  return {
    title,
    description,
    keywords,
    canonical: partPath(part.slug),
    url: absoluteUrl(partPath(part.slug)),
    primaryCategory,
    proficiencyLevel: proficiencyLevelOf(part.level),
  };
}

export function serializeJsonLd(data: unknown): string {
  return (JSON.stringify(data) ?? "null")
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const publisherEntity = {
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: absoluteUrl("/ogp.png"),
  },
};

export function buildHomeJsonLd(totalCount: number) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}#website`,
        name: SITE_NAME,
        alternateName: ["Webパーツ図鑑｜Web制作の逆引き辞典", "Aoi Web Parts Zukan"],
        url: SITE_URL,
        inLanguage: "ja",
        description: DEFAULT_PAGE_DESCRIPTION,
        publisher: publisherEntity,
      },
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}#webpage`,
        url: SITE_URL,
        name: DEFAULT_PAGE_TITLE,
        description: DEFAULT_PAGE_DESCRIPTION,
        inLanguage: "ja",
        isPartOf: { "@id": `${SITE_URL}#website` },
        about: ["HTML", "CSS", "JavaScript", "Webパーツ", "UIデザイン", "フロントエンド開発"],
        audience: {
          "@type": "EducationalAudience",
          educationalRole: "IT初心者・Web制作初学者・中級フロントエンド実務者",
        },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: totalCount,
        },
      },
    ],
  };
}

export function buildPartJsonLd(part: CatalogPart) {
  const seo = buildPartSeo(part);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: seo.primaryCategory.topic,
            item: absoluteUrl(categoryPath(seo.primaryCategory.slug)),
          },
          { "@type": "ListItem", position: 3, name: part.nameJa, item: seo.url },
        ],
      },
      {
        "@type": "TechArticle",
        headline: seo.title.replace(`｜${SITE_NAME}`, ""),
        name: formatNamePair(part.name, part.nameJa),
        description: seo.description,
        url: seo.url,
        mainEntityOfPage: seo.url,
        inLanguage: "ja",
        proficiencyLevel: seo.proficiencyLevel,
        articleSection: seo.primaryCategory.topic,
        keywords: seo.keywords.join(", "),
        isAccessibleForFree: true,
        image: absoluteUrl("/ogp.png"),
        author: { "@type": "Person", name: "Aoiro-ymgc" },
        publisher: publisherEntity,
      },
    ],
  };
}

export function buildCategoryJsonLd(
  category: SeoCategory,
  items: readonly Pick<CatalogPart, "slug" | "nameJa" | "name">[],
) {
  const pageUrl = absoluteUrl(categoryPath(category.slug));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: category.topic, item: pageUrl },
        ],
      },
      {
        "@type": "CollectionPage",
        name: category.heading,
        description: category.description,
        url: pageUrl,
        inLanguage: "ja",
        isAccessibleForFree: true,
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: items.length,
          itemListElement: items.slice(0, 30).map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: formatNamePair(item.name, item.nameJa),
            url: absoluteUrl(partPath(item.slug)),
          })),
        },
      },
    ],
  };
}

export function buildGuideJsonLd(faqs: readonly { question: string; answer: string }[]) {
  const pageUrl = absoluteUrl("/guide");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "初心者・実務ガイド", item: pageUrl },
        ],
      },
      {
        "@type": "LearningResource",
        name: "初心者向けWebパーツ・JavaScript逆引きガイド",
        description:
          "Webパーツの名前がわからない・JavaScriptがわからないIT初心者から実務で使う中級者向けの無料学習ガイド。",
        url: pageUrl,
        inLanguage: "ja",
        isAccessibleForFree: true,
        educationalLevel: ["初級", "中級"],
        teaches: ["Webパーツの名称と役割", "HTML・CSSの基本実装", "JavaScriptの基礎とデバッグ"],
        publisher: publisherEntity,
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: {
            "@type": "Answer",
            text: answer,
          },
        })),
      },
    ],
  };
}

export function buildSubpageJsonLd(name: string, path: string, description: string) {
  const pageUrl = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name, item: pageUrl },
        ],
      },
      {
        "@type": "WebPage",
        name,
        description,
        url: pageUrl,
        inLanguage: "ja",
        isAccessibleForFree: true,
      },
    ],
  };
}
