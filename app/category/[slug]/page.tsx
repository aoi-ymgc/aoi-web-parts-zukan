import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalogBySlug, categoryCounts, inCategory, partCatalog, type CatalogPart } from "../../../data/catalog";
import {
  absoluteUrl,
  buildCategoryJsonLd,
  categoryPath,
  partPath,
  seoCategories,
  seoCategoryBySlug,
  type SeoCategory,
} from "../../../data/seo";
import { JsonLd, SubpageShell } from "../../../components/subpage-shell";

type PageProps = {
  params: Promise<{ slug: string }>;
};

function resolveCategory(rawSlug: string): SeoCategory | undefined {
  return seoCategoryBySlug.get(rawSlug.toLowerCase());
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = resolveCategory(slug);
  if (!category) {
    return {
      title: "カテゴリが見つかりませんでした｜Webパーツ図鑑",
      description: "指定されたカテゴリページは見つかりませんでした。",
      alternates: { canonical: null },
      robots: { index: false, follow: true },
    };
  }
  const url = absoluteUrl(categoryPath(category.slug));
  return {
    title: category.title,
    description: category.description,
    alternates: { canonical: categoryPath(category.slug) },
    openGraph: {
      title: category.title,
      description: category.description,
      type: "website",
      url,
      locale: "ja_JP",
      images: [
        {
          url: "/ogp.png",
          width: 1200,
          height: 630,
          alt: `${category.heading}｜Webパーツ図鑑`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: category.title,
      description: category.description,
      images: ["/ogp.png"],
    },
  };
}

const levelGroups = [
  { key: "初級", id: "level-beginner", label: "初級（まず押さえたい基本）" },
  { key: "中級", id: "level-intermediate", label: "中級（実務でよく使う実装）" },
  { key: "上級", id: "level-advanced", label: "上級（設計・応用・詳細仕様）" },
] as const;

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const category = resolveCategory(slug);
  if (!category) notFound();

  const items = partCatalog
    .filter((part) => inCategory(part, category.topic))
    .sort((a, b) => Number(b.category === category.topic) - Number(a.category === category.topic));

  const starterItems = category.starterSlugs
    .map((id) => catalogBySlug.get(id))
    .filter((item): item is CatalogPart => Boolean(item));

  const grouped = levelGroups
    .map((group) => ({
      ...group,
      parts: items.filter((part) => part.level === group.key),
    }))
    .filter((group) => group.parts.length > 0);

  return (
    <SubpageShell active="parts" mainClassName="container seo-directory-page">
      <JsonLd data={buildCategoryJsonLd(category, items)} />

      <nav className="seo-breadcrumb" aria-label="パンくずリスト">
        <ol>
          <li><Link href="/" prefetch={false}>Webパーツ図鑑</Link></li>
          <li aria-current="page">{category.topic}</li>
        </ol>
      </nav>

      <header className="seo-hero">
        <p className="seo-eyebrow">カテゴリ別逆引き辞典 · 全 {items.length.toLocaleString("ja-JP")} 件</p>
        <h1>{category.heading}</h1>
        <p className="seo-lead">{category.intro}</p>
        <div className="seo-jump-bar" aria-label="難易度別メニュー">
          {grouped.map((group) => (
            <a key={group.id} href={`#${group.id}`}>
              {group.key} <span>{group.parts.length}</span>
            </a>
          ))}
          <Link href={`/#parts?category=${encodeURIComponent(category.topic)}`} prefetch={false} className="seo-jump-search">
            このカテゴリ内を絞り込み検索 →
          </Link>
        </div>
      </header>

      {starterItems.length > 0 && (
        <section className="seo-section" aria-labelledby="starter-heading">
          <div className="section-heading">
            <h2 id="starter-heading">まず確認したい代表的な記事</h2>
            <span>初心者・実務でアクセスが多い定番項目</span>
          </div>
          <ul className="seo-peer-grid">
            {starterItems.map((part) => (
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
        </section>
      )}

      {grouped.map((group) => (
        <section key={group.id} id={group.id} className="seo-section" aria-labelledby={`${group.id}-title`}>
          <div className="section-heading">
            <h2 id={`${group.id}-title`}>{group.label}</h2>
            <span>{group.parts.length.toLocaleString("ja-JP")} 件</span>
          </div>
          <ul className="seo-catalog-list">
            {group.parts.map((part) => (
              <li key={part.slug}>
                <Link href={partPath(part.slug)} prefetch={false}>
                  <span className="seo-catalog-head">
                    <strong>{part.nameJa}</strong>
                    {part.nameJa !== part.name && <small>{part.name}</small>}
                  </span>
                  <span className="seo-catalog-desc">{part.description}</span>
                  <span className="seo-catalog-meta">
                    <span className={`level level-${part.level}`}>{part.level}</span>
                    <span>{part.javascriptRequired ? "JS使用" : "HTML/CSSのみ"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="seo-section" aria-labelledby="other-categories-heading">
        <div className="section-heading">
          <h2 id="other-categories-heading">ほかのカテゴリから探す</h2>
          <Link href="/guide" prefetch={false} className="seo-inline-more">初心者・実務ガイドを見る →</Link>
        </div>
        <ul className="seo-category-grid">
          {seoCategories
            .filter((item) => item.slug !== category.slug)
            .map((item) => (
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
    </SubpageShell>
  );
}
