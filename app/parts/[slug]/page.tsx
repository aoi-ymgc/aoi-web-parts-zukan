import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalogBySlug, inCategory, partCatalog, recipesFor, type CatalogPart } from "../../../data/catalog";
import {
  buildPartJsonLd,
  buildPartSeo,
  categoryPath,
  partPath,
  seoCategoryByTopic,
} from "../../../data/seo";
import { getLegacySample } from "../../../samples/legacy";
import { variants } from "../../../samples/variants";
import { splitCode } from "../../../components/code-format";
import { EntryNotes } from "../../../components/entry-notes";
import { MethodComparison } from "../../../components/method-comparison";
import { PartDetailClient } from "../../../components/part-detail-client";
import { JsonLd, SubpageShell } from "../../../components/subpage-shell";

type PageProps = {
  params: Promise<{ slug: string }>;
};

function resolvePart(rawSlug: string): CatalogPart | undefined {
  return catalogBySlug.get(rawSlug.toLowerCase());
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const part = resolvePart(slug);
  if (!part) {
    return {
      title: "ページが見つかりませんでした｜Webパーツ図鑑",
      description: "指定されたWebパーツの記事は見つかりませんでした。",
      alternates: { canonical: null },
      robots: { index: false, follow: true },
    };
  }
  const seo = buildPartSeo(part);
  return {
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    alternates: { canonical: seo.canonical },
    openGraph: {
      title: seo.title,
      description: seo.description,
      type: "article",
      url: seo.url,
      locale: "ja_JP",
      images: [
        {
          url: "/ogp.png",
          width: 1200,
          height: 630,
          alt: `${part.nameJa}｜Webパーツ図鑑`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: ["/ogp.png"],
    },
  };
}

function getInitialCode(part: CatalogPart) {
  if (!part.entry) return splitCode(getLegacySample(part));
  const code = part.entry.kind === "sample" ? part.entry.code : {};
  return {
    html: code.html ?? "",
    css: code.css ?? "",
    javascript: code.javascript ?? "",
  };
}

export default async function PartDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const part = resolvePart(slug);
  if (!part) notFound();

  const seo = buildPartSeo(part);
  const initialCode = getInitialCode(part);
  const relatedParts = part.related
    .map((id) => catalogBySlug.get(id))
    .filter((item): item is CatalogPart => Boolean(item));
  const usingRecipes = recipesFor(part.slug);
  const excludedSlugs = new Set([part.slug, ...part.related, ...usingRecipes.map((item) => item.slug)]);
  const sameCategoryPeers = partCatalog
    .filter((candidate) => !excludedSlugs.has(candidate.slug) && inCategory(candidate, seo.primaryCategory.topic))
    .sort((a, b) => Number(b.level === "初級") - Number(a.level === "初級"))
    .slice(0, 6);

  return (
    <SubpageShell active="parts" mainClassName="section detail-section part-page-main">
      <JsonLd data={buildPartJsonLd(part)} />
      <div className="container">
        <nav className="seo-breadcrumb" aria-label="パンくずリスト">
          <ol>
            <li><Link href="/" prefetch={false}>Webパーツ図鑑</Link></li>
            <li>
              <Link href={categoryPath(seo.primaryCategory.slug)} prefetch={false}>
                {seo.primaryCategory.topic}
              </Link>
            </li>
            <li aria-current="page">{part.nameJa}</li>
          </ol>
        </nav>

        <article className="part-page-article" data-detail-slug={part.slug}>
          <header className="detail-heading part-page-heading">
            <div>
              <h1 id="detail-title">
                {part.nameJa}
                {part.nameJa !== part.name && <span>{part.name}</span>}
              </h1>
              <p>{part.description}</p>
              <div className="part-page-meta">
                <span className="part-meta-chip">{part.javascriptRequired ? "JavaScript使用" : "HTML / CSSのみ（JS不要）"}</span>
                {part.topics.map((topic) => {
                  const category = seoCategoryByTopic.get(topic);
                  return category ? (
                    <Link key={topic} href={categoryPath(category.slug)} prefetch={false} className="part-topic-link">
                      {topic}
                    </Link>
                  ) : null;
                })}
              </div>
            </div>
          </header>

          <PartDetailClient
            slug={part.slug}
            name={part.name}
            level={part.level}
            canonicalUrl={seo.url}
            isLegacy={!part.entry}
            initialCode={initialCode}
            sampleVariants={variants[part.slug]}
            entry={part.entry}
          />

          {part.entry && <EntryNotes entry={part.entry} linkPrefix="/parts/" />}
          <MethodComparison slug={part.slug} />

          <div className="detail-learning-grid">
            {!part.entry && (
              <div>
                <h2>どんなパーツ？</h2>
                <p>{part.description}</p>
                <h2>実装で気を付けること</h2>
                <p>{part.reason}</p>
              </div>
            )}
            {part.accessibility.length > 0 && (
              <div>
                <h2>アクセシビリティ</h2>
                <ul>
                  {part.accessibility.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
                {part.keyboard.length > 0 && (
                  <>
                    <h3>キーボード操作</h3>
                    <dl className="keyboard-notes">
                      {part.keyboard.map((note) => (
                        <div key={note.key}>
                          <dt>{note.key}</dt>
                          <dd>{note.action}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </div>
            )}
            <div>
              <h2>よくある探し方・別名</h2>
              <p>{part.aliases.slice(0, 10).join(" / ")}</p>
              {relatedParts.length > 0 && (
                <>
                  <h2>関連技術</h2>
                  <div className="related-parts">
                    {relatedParts.map((item) => (
                      <Link key={item.slug} href={partPath(item.slug)} prefetch={false} className="related-part-link">
                        {item.name}
                        <small>{item.nameJa}</small>
                      </Link>
                    ))}
                  </div>
                </>
              )}
              {usingRecipes.length > 0 && (
                <>
                  <h2>この技術を使うレシピ</h2>
                  <ul className="using-recipes">
                    {usingRecipes.map((recipe) => (
                      <li key={recipe.slug}>
                        <Link href={partPath(recipe.slug)} prefetch={false}>{recipe.nameJa}</Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>

          {sameCategoryPeers.length > 0 && (
            <section className="seo-peer-section" aria-labelledby="same-category-heading">
              <div className="section-heading">
                <h2 id="same-category-heading">{seo.primaryCategory.topic}のほかの記事</h2>
                <Link href={categoryPath(seo.primaryCategory.slug)} prefetch={false} className="seo-inline-more">
                  {seo.primaryCategory.topic}の一覧を見る →
                </Link>
              </div>
              <ul className="seo-peer-grid">
                {sameCategoryPeers.map((peer) => (
                  <li key={peer.slug}>
                    <Link href={partPath(peer.slug)} prefetch={false}>
                      <strong>{peer.nameJa}</strong>
                      {peer.nameJa !== peer.name && <small>{peer.name}</small>}
                      <span>{peer.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <aside className="seo-next-banner" aria-label="関連ページへの案内">
            <div>
              <h2>ほかのWebパーツや症状も逆引きする</h2>
              <p>「名前がわからない」「画面が崩れる」「JavaScriptが動かない」ときは、トップの逆引き検索や初心者向けガイドから探せます。</p>
            </div>
            <div className="seo-next-actions">
              <Link href="/#parts" prefetch={false} className="seo-action-primary">症状・キーワードで検索</Link>
              <Link href="/guide" prefetch={false} className="seo-action-secondary">初心者・実務ガイド</Link>
            </div>
          </aside>
        </article>
      </div>
    </SubpageShell>
  );
}
