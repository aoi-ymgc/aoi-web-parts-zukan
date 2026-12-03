"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { partCatalog, catalogBySlug, categoryList, categoryCounts, additionalCategories, legacySearchIntents, searchDocuments, inCategory, type CatalogPart } from "../data/catalog";
import { getLegacySample } from "../samples/legacy";
import { createSafePreviewDocument, legacyPreviewCss } from "../samples/preview";
import { createSearch, normalize } from "../data/search";
import { SearchBox } from "../components/search-box";
import { EntryNotes, StaticExample } from "../components/entry-notes";
import type { Code } from "../data/schema";

// 公開前のため外部Portfolioへの導線だけを一時停止しています。
const SHOW_PORTFOLIO_LINK = false;
const FAVORITES_STORAGE_KEY = "web-parts-zukan:favorites";

const splitCode = (source: string) => {
  const css = [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)]
    .map((match) => match[1].trim())
    .join("\n\n");
  const javascript = [...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1].trim())
    .join("\n\n");
  const html = source
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, "")
    .trim();
  return { html, css, javascript };
};
const joinCode = (code: Code, baseCss = "") => {
  const css = [baseCss, code.css].filter(Boolean).join("\n\n").replace(/<\/style/gi, "<\\/style");
  const javascript = code.javascript.replace(/<\/script/gi, "<\\/script");
  return [code.html, css && "<style>\n" + css + "\n</style>",
    javascript && "<script>\n" + javascript + "\n</script>"].filter(Boolean).join("\n\n");
};

let catalogSearch: ReturnType<typeof createSearch> | undefined;
const getSearch = () => catalogSearch ??= createSearch(searchDocuments, legacySearchIntents);
const pageSize = 24;
const getCode = (part: CatalogPart): Code => {
  if (!part.entry) return splitCode(getLegacySample(part));
  const code = part.entry.kind === "sample" ? part.entry.code : {};
  return { html: code.html ?? "", css: code.css ?? "", javascript: code.javascript ?? "" };
};
const codeLanguage = { html: "HTML", css: "CSS", javascript: "JavaScript" };
const starterQueries = ["押したら開く", "画像の上に文字を重ねる", "なんか横にはみ出る", "スクロールしたらふわっと出る"];

function highlighted(code: string) {
  const tokens = /("[^"\n]*"|'[^'\n]*'|<\/?[\w-]+|\b(?:const|let|return|if|else|function|true|false|class|type)\b)/g;
  return code.split(tokens).map((part, index) => {
    if (index % 2 === 0) return part;
    const color = part.startsWith("<") ? "tag" : /^["']/.test(part) ? "string" : "keyword";
    return <span key={index} className={"syntax-" + color}>{part}</span>;
  });
}

function SectionTitle({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="section-heading">
      <p>{eyebrow}</p>
      <h2>{title}</h2>
      {text && <span>{text}</span>}
    </div>
  );
}
const PartPreview = memo(function PartPreview({ part }: { part: CatalogPart }) {
  const [resetVersion, setResetVersion] = useState(0);
  const [nearby, setNearby] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = holder.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearby(true);
        observer.disconnect();
      }
    }, { rootMargin: "120px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="card-preview-content" ref={holder}>
      {nearby && <iframe
        key={resetVersion}
        className="card-playground-frame"
        title={`${part.name} のカードプレビュー`}
        sandbox="allow-scripts"
        loading="lazy"
        referrerPolicy="no-referrer"
        srcDoc={createSafePreviewDocument(getLegacySample(part))}
      />}
      {part.javascriptRequired && (
        <div className="card-preview-controls">
          <button
            type="button"
            aria-label={`${part.name} のプレビューを初期状態に戻す`}
            title="初期状態に戻す"
            onClick={() => setResetVersion((current) => current + 1)}
          >
            ↻
          </button>
        </div>
      )}
    </div>
  );
});

export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("すべて");
  const [levelFilter, setLevelFilter] = useState("すべて");
  const [javascriptFilter, setJavascriptFilter] = useState<
    "すべて" | "使用" | "不要"
  >("すべて");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState("accordion");
  const [activeCodeTab, setActiveCodeTab] = useState<
    "html" | "css" | "javascript"
  >("html");
  const [codeSections, setCodeSections] = useState(() => getCode(catalogBySlug.get("accordion") ?? partCatalog[0]));
  const [previewVersion, setPreviewVersion] = useState(0);
  const [editing, setEditing] = useState(false);
  const [narrowPreview, setNarrowPreview] = useState(false);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [routeReady, setRouteReady] = useState(false);
  const toastTimer = useRef<number>(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const favoritesRestored = useRef(false);
  const codeTabs = ["html", "css", "javascript"] as const;
  const selectedPart = catalogBySlug.get(selectedSlug) ?? partCatalog[0];
  const defaultCodeSections = useMemo(() => getCode(selectedPart), [selectedPart]);
  const activeCode = editing ? codeSections : defaultCodeSections;
  const previewDocument = useMemo(
    () => createSafePreviewDocument(joinCode(activeCode), !selectedPart.entry),
    [activeCode, selectedPart.entry],
  );
  useEffect(() => {
    const updateMetadata = () => {
      const isDetailRoute = /^#parts\/([a-z0-9-]+)$/i.test(
        window.location.hash,
      );
      document.title = isDetailRoute
        ? `${selectedPart.name}（${selectedPart.nameJa}）とは？｜Webパーツ図鑑`
        : "Webパーツ図鑑｜Web制作の逆引き辞典";
    };
    updateMetadata();
    window.addEventListener("hashchange", updateMetadata);
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute(
      "content",
      `${selectedPart.name}（${selectedPart.nameJa}）の意味、使い方、デザイン例、HTML・CSS・JavaScriptコードを初心者向けに紹介します。`,
    );
    return () => window.removeEventListener("hashchange", updateMetadata);
  }, [selectedPart]);
  const favoriteSearch = ["お気に入り", "お気に入りだけ", "保存済み"].includes(normalize(query));
  const scoped = useMemo(() => partCatalog.filter((part) => (
    inCategory(part, category) &&
    (levelFilter === "すべて" || part.level === levelFilter) &&
    (javascriptFilter === "すべて" || (javascriptFilter === "使用") === part.javascriptRequired) &&
    (!favoritesOnly && !favoriteSearch || favorites.includes(part.name))
  )).sort((a, b) => category === "すべて" ? 0 : Number(b.category === category) - Number(a.category === category)), [category, levelFilter, javascriptFilter, favoritesOnly, favorites, favoriteSearch]);
  const scope = useMemo(() => new Set(scoped.map((part) => part.slug)), [scoped]);
  const results = useMemo(() => query.trim() && !favoriteSearch ? getSearch().search(query, scope) : [], [query, scope, favoriteSearch]);
  const matchReasons = useMemo(() => new Map(results.map((result) => [result.slug, result.reason])), [results]);
  const filtered = query.trim() && !favoriteSearch ? results.map((result) => catalogBySlug.get(result.slug)!) : scoped;
  const suggestions = useMemo(() => query.trim() ? getSearch().suggest(query, scope) : [], [query, scope]);
  const alternatives = useMemo(() => results.length || !query.trim() ? [] : getSearch().suggest(query, undefined, 3), [query, results]);
  useEffect(() => {
    const restoreFavorites = () => {
      try {
        const saved = JSON.parse(
          window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]",
        );
        const validNames = new Set(partCatalog.map((part) => part.name));
        if (Array.isArray(saved))
          setFavorites(
            saved.filter(
              (name): name is string =>
                typeof name === "string" && validNames.has(name),
            ),
          );
      } catch {
        setFavorites([]);
      }
      favoritesRestored.current = true;
    };
    const frame = window.requestAnimationFrame(restoreFavorites);
    const syncFavorites = (event: StorageEvent) => {
      if (event.key === FAVORITES_STORAGE_KEY) restoreFavorites();
    };
    window.addEventListener("storage", syncFavorites);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", syncFavorites);
    };
  }, []);
  useEffect(() => {
    if (!favoritesRestored.current) return;
    try {
      if (favorites.length) window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
      else window.localStorage.removeItem(FAVORITES_STORAGE_KEY);
    } catch {
      /* 保存できない環境では現在の画面内でのみ保持します。 */
    }
  }, [favorites]);
  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      const slug = hash.match(/^#parts\/([a-z0-9-]+)$/i)?.[1];
      const part = slug ? catalogBySlug.get(slug.toLowerCase()) : undefined;
      if (part) {
        setSelectedSlug(part.slug);
        setCodeSections(getCode(part));
        setActiveCodeTab("html");
        setEditing(false);
        setPreviewVersion((current) => current + 1);
        window.requestAnimationFrame(() => document.getElementById("preview")?.scrollIntoView({ block: "start" }));
      }
      if (hash === "#parts" || hash.startsWith("#parts?")) {
        const params = new URLSearchParams(hash.split("?")[1]);
        setQuery((params.get("q") ?? "").slice(0, 160));
        const nextCategory = params.get("category") ?? "すべて";
        setCategory([...categoryList, ...additionalCategories].includes(nextCategory) ? nextCategory : "すべて");
        setLevelFilter(["初級", "中級", "上級"].includes(params.get("level") ?? "") ? params.get("level")! : "すべて");
        const nextJs = params.get("js");
        setJavascriptFilter(nextJs === "使用" || nextJs === "不要" ? nextJs : "すべて");
        setFavoritesOnly(params.get("saved") === "1");
      }
      setRouteReady(true);
    };
    const frame = window.requestAnimationFrame(syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);
  const listHash = useMemo(() => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (category !== "すべて") params.set("category", category);
    if (levelFilter !== "すべて") params.set("level", levelFilter);
    if (javascriptFilter !== "すべて") params.set("js", javascriptFilter);
    if (favoritesOnly) params.set("saved", "1");
    const text = params.toString();
    return text ? "#parts?" + text : "#parts";
  }, [query, category, levelFilter, javascriptFilter, favoritesOnly]);

  useEffect(() => {
    if (routeReady && /^#parts(?:\?|$)/.test(window.location.hash) && window.location.hash !== listHash) {
      window.history.replaceState(null, "", listHash);
    }
  }, [listHash, routeReady]);

  const goToResults = () => {
    if (!/^#parts(?:\?|$)/.test(window.location.hash)) window.history.pushState(null, "", listHash);
    const resultsTitle = document.getElementById("parts-title");
    resultsTitle?.scrollIntoView({ block: "start" });
    resultsTitle?.focus({ preventScroll: true });
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    setVisibleCount(pageSize);
  };
  const searchExample = (value: string) => {
    changeQuery(value);
    goToResults();
  };
  const toggleFavorite = (name: string) =>
    setFavorites((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
  const showDetails = (slug: string) => {
    const nextPart = catalogBySlug.get(slug);
    if (!nextPart) return;
    setSelectedSlug(nextPart.slug);
    setCodeSections(getCode(nextPart));
    setEditing(false);
    setActiveCodeTab("html");
    setPreviewVersion((current) => current + 1);
    if (!window.location.hash.startsWith("#parts/")) window.history.replaceState(null, "", listHash);
    window.history.pushState(
      { part: nextPart.slug },
      "",
      `#parts/${nextPart.slug}`,
    );
    window.requestAnimationFrame(() => {
      const title = document.getElementById("detail-title");
      document.getElementById("preview")?.scrollIntoView({ block: "start" });
      title?.focus({ preventScroll: true });
    });
  };
  const clearFilters = () => {
    setQuery("");
    setCategory("すべて");
    setLevelFilter("すべて");
    setJavascriptFilter("すべて");
    setFavoritesOnly(false);
    setVisibleCount(pageSize);
  };
  const copyText = async (text: string, message: string) => {
    window.clearTimeout(toastTimer.current);
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      setToast(message);
    } catch {
      setToast("コピーできませんでした。コードを選択して手動でコピーできます。");
    }
    toastTimer.current = window.setTimeout(() => setToast(""), 2500);
  };
  const learnPartSlugs = [
    "button",
    "header",
    "navigation",
    "hero",
    "card",
    "text-input",
    "checkbox",
    "modal",
    "accordion",
    "tabs",
    "breadcrumb",
    "footer",
  ];
  const activeFilters = [
    {
      label: "検索",
      value: query ? `「${query}」` : "すべて",
      clear: () => setQuery(""),
    },
    { label: "カテゴリ", value: category, clear: () => setCategory("すべて") },
    {
      label: "難易度",
      value: levelFilter,
      clear: () => setLevelFilter("すべて"),
    },
    {
      label: "JavaScript",
      value: javascriptFilter,
      clear: () => setJavascriptFilter("すべて"),
    },
    {
      label: "お気に入り",
      value: favoritesOnly ? "のみ" : "すべて",
      clear: () => setFavoritesOnly(false),
    },
  ].filter((filter) => filter.value !== "すべて");
  return (
    <>
      <a href="#top" className="skip-link">本文へ移動</a>
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" onClick={() => setMobileOpen(false)}>
            WEB PARTS <em>図鑑</em>
          </a>
          <button
            className="menu-button"
            aria-expanded={mobileOpen}
            aria-controls="site-nav"
            aria-label={mobileOpen ? "メニューを閉じる" : "メニューを開く"}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
          <nav id="site-nav" className={mobileOpen ? "open" : ""}>
            <a href={listHash} onClick={(event) => { event.preventDefault(); setMobileOpen(false); goToResults(); }}>
              パーツを探す
            </a>
            <a href="#learn" onClick={() => setMobileOpen(false)}>
              はじめての方へ
            </a>
            <a href="#about" onClick={() => setMobileOpen(false)}>
              この図鑑について
            </a>
          </nav>
        </div>
      </header>
      <main id="top">
        <section className="hero">
          <div className="container hero-inner">
            <p className="hero-series">Web制作の逆引き辞典</p>
            <h1>Webパーツ図鑑</h1>
            <p className="hero-lead">作りたい見た目や動き、困っている症状から探せます。</p>
            <SearchBox query={query} suggestions={suggestions} onQuery={changeQuery} onSearch={goToResults} />
            <div className="name-finder" aria-label="検索例">
              <b>検索例</b>
              {starterQueries.map((label) => (
                <button key={label} type="button" onClick={() => searchExample(label)}>{label}</button>
              ))}
            </div>
          </div>
        </section>
        <section id="parts" className="section soft-section">
          <div className="container">
            <div className="catalog-heading">
              <h2 id="parts-title" tabIndex={-1}>{query ? "検索結果" : "技術を探す"}</h2>
              <p className="result-count" aria-live="polite"><b>{filtered.length.toLocaleString("ja-JP")}</b> 件 <span>／ 全 {partCatalog.length.toLocaleString("ja-JP")} 件</span></p>
            </div>
            <div className="filter-panel">
              <div className="filter-group topic-buttons" aria-label="技術カテゴリ">
                {categoryList.map((item) => (
                  <button key={item} type="button" aria-pressed={category === item}
                    className={category === item ? "active" : ""}
                    onClick={() => { setCategory(item); setVisibleCount(pageSize); }}>
                    {item} <span aria-hidden="true">{categoryCounts[item]}</span>
                  </button>
                ))}
              </div>
              <details className="catalog-refinements">
                <summary>絞り込み</summary>
                <div className="filter-group">
                  <b>パーツの種類</b>
                  {additionalCategories.map((item) => (
                    <button key={item} type="button" aria-pressed={category === item}
                      className={category === item ? "active" : ""}
                      onClick={() => { setCategory(item); setVisibleCount(pageSize); }}>{item}</button>
                  ))}
                </div>
              <div className="filter-group">
                <b>難易度</b>
                {["すべて", "初級", "中級", "上級"].map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={levelFilter === item ? "active" : ""}
                    aria-pressed={levelFilter === item}
                    onClick={() => { setLevelFilter(item); setVisibleCount(pageSize); }}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="filter-group">
                <b>JavaScript</b>
                {(["すべて", "使用", "不要"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={javascriptFilter === item ? "active" : ""}
                    aria-pressed={javascriptFilter === item}
                    onClick={() => { setJavascriptFilter(item); setVisibleCount(pageSize); }}
                  >
                    {item}
                  </button>
                ))}
                <button
                  className={favoritesOnly ? "active" : ""}
                  type="button"
                  aria-pressed={favoritesOnly}
                  onClick={() => setFavoritesOnly((current) => !current)}
                >
                  ★ お気に入りのみ
                </button>
              </div>
              </details>
            </div>
            {activeFilters.length > 0 && (
              <div className="active-filters" aria-label="適用中のフィルター">
                {activeFilters.map((filter) => (
                  <button
                    key={filter.label}
                    type="button"
                    aria-label={`${filter.label}：${filter.value} を解除`}
                    onClick={filter.clear}
                  >
                    {filter.label}：{filter.value} ×
                  </button>
                ))}
                <button
                  type="button"
                  className="clear-filters"
                  onClick={clearFilters}
                >
                  すべてクリア
                </button>
              </div>
            )}
            <div className={query ? "parts-grid has-query" : "parts-grid"} data-app-ready={routeReady} data-parts-total={partCatalog.length}>
              {filtered.slice(0, visibleCount).map((part) => (
                <article
                  className="part-card"
                  data-part-slug={part.slug}
                  key={part.slug}
                >
                  <div className="card-top">
                    <span className="part-icon">{part.icon}</span>
                    <button
                      className="favorite"
                      aria-label={
                        favorites.includes(part.name)
                          ? `${part.name}をお気に入りから外す`
                          : `${part.name}をお気に入りに追加`
                      }
                      aria-pressed={favorites.includes(part.name)}
                      onClick={() => toggleFavorite(part.name)}
                    >
                      {favorites.includes(part.name) ? "★" : "☆"}
                    </button>
                  </div>
                  <div className="card-copy">
                    <p>{part.category}</p>
                    <h3>{part.name}</h3>
                    <strong className="part-ja-name">{part.nameJa}</strong>
                    <span>{part.description}</span>
                    {matchReasons.has(part.slug) && <span className="match-reason">{matchReasons.get(part.slug)}</span>}
                  </div>
                  {!query && !part.entry && <div className="card-preview"><PartPreview part={part} /></div>}
                  <div className="card-footer">
                    <span className={`level level-${part.level}`}>
                      {part.level}
                    </span>
                    <button
                      className="code-link"
                      onClick={() => showDetails(part.slug)}
                    >
                      詳細を見る <b>→</b>
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {visibleCount < filtered.length && <button type="button" className="load-more" onClick={() => setVisibleCount((count) => count + pageSize)}>さらに表示 <span>（残り {filtered.length - visibleCount} 件）</span></button>}
            {filtered.length === 0 && (
              <div className="empty-result">
                <p>
                  {favoritesOnly || favoriteSearch
                    ? "お気に入りに登録したパーツはまだありません。☆を押して登録できます。"
                    : `「${query}」に一致するパーツは見つかりませんでした。`}
                </p>
                {!favoritesOnly && <div className="suggestion-links">
                  {alternatives.map((option) => (
                    <button key={option.slug + option.label} onClick={() => showDetails(option.slug)}>{option.name}</button>
                  ))}
                </div>}
              </div>
            )}
          </div>
        </section>
        <section id="preview" className="section detail-section" data-detail-slug={selectedPart.slug}>
          <div className="container">
            <p className="detail-breadcrumb">
              <a href={listHash} onClick={(event) => { event.preventDefault(); goToResults(); }}>← 一覧へ戻る</a>
              <span>{selectedPart.topics.join(" / ")}</span>
            </p>
            <div className="detail-heading">
              <div>
                <h2 id="detail-title" tabIndex={-1}>
                  {selectedPart.name}
                  <span>{selectedPart.nameJa}</span>
                </h2>
                <p>{selectedPart.description}</p>
              </div>
              <div className="detail-actions">
                <span className={`level level-${selectedPart.level}`}>
                  {selectedPart.level}
                </span>
                <button
                  className="share-link"
                  type="button"
                  onClick={() =>
                    copyText(
                      `${window.location.origin}#parts/${selectedPart.slug}`,
                      "リンクをコピーしました",
                    )
                  }
                >
                  リンクをコピー
                </button>
              </div>
            </div>
            {selectedPart.entry && selectedPart.entry.kind !== "sample" ? (
              <StaticExample entry={selectedPart.entry} />
            ) : <>
            <div className="interactive-panel">
              <div className="panel-label preview-toolbar">
                <span>{editing ? "編集結果のライブプレビュー" : "動作サンプル"}</span>
                <button type="button" aria-pressed={narrowPreview} onClick={() => setNarrowPreview((value) => !value)}>狭い画面</button>
              </div>
              <iframe
                key={`${selectedSlug}-${previewVersion}`}
                className={narrowPreview ? "playground-frame narrow-preview" : "playground-frame"}
                title={`${selectedPart.name} のライブプレビュー`}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                loading="lazy"
                srcDoc={routeReady ? previewDocument : undefined}
              />
            </div>
            {selectedPart.entry?.kind === "sample" && <p className="expected-result"><strong>確認できること</strong> {selectedPart.entry.expected}</p>}
            <div className="code-preview">
              <div className="code-toolbar">
                <span>{selectedPart.name} のサンプルコード</span>
                <div>
                  <button type="button" aria-pressed={editing} onClick={() => setEditing((value) => !value)}>{editing ? "編集を終了" : "編集する"}</button>
                  <button
                    type="button"
                    aria-label="プレビューを初期状態に戻す（編集したコードは残ります）"
                    onClick={() => setPreviewVersion((current) => current + 1)}
                  >
                    Previewを初期状態に戻す
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        joinCode(activeCode, selectedPart.entry ? "" : legacyPreviewCss),
                        "すべてのコードをコピーしました",
                      )
                    }
                  >
                    すべてコピー
                  </button>
                </div>
              </div>
              <div
                className="code-tabs"
                role="tablist"
                aria-label="コードの種類"
              >
                {codeTabs.map((tab, index) => (
                  <button
                    key={tab}
                    id={`code-tab-${tab}`}
                    role="tab"
                    aria-selected={activeCodeTab === tab}
                    aria-controls="code-panel"
                    tabIndex={activeCodeTab === tab ? 0 : -1}
                    onClick={() => setActiveCodeTab(tab)}
                    onKeyDown={(event) => {
                      if (
                        !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                          event.key,
                        )
                      )
                        return;
                      event.preventDefault();
                      const nextIndex =
                        event.key === "Home"
                          ? 0
                          : event.key === "End"
                            ? codeTabs.length - 1
                            : (index +
                                (event.key === "ArrowRight"
                                  ? 1
                                  : codeTabs.length - 1)) %
                              codeTabs.length;
                      const nextTab = codeTabs[nextIndex];
                      setActiveCodeTab(nextTab);
                      window.requestAnimationFrame(() =>
                        document
                          .querySelector<HTMLButtonElement>(
                            `#code-tab-${nextTab}`,
                          )
                          ?.focus(),
                      );
                    }}
                  >
                    {tab === "html"
                      ? "HTML"
                      : tab === "css"
                        ? "CSS"
                        : "JavaScript"}
                  </button>
                ))}
              </div>
              <div className="code-tab-actions">
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      activeCode[activeCodeTab],
                      `${activeCodeTab === "html" ? "HTML" : activeCodeTab === "css" ? "CSS" : "JavaScript"}をコピーしました`,
                    )
                  }
                >
                  コピー
                </button>
                <button
                  type="button"
                  disabled={!editing}
                  aria-label="編集中のコードを初期コードへ戻す"
                  className={
                    codeSections[activeCodeTab] !==
                    defaultCodeSections[activeCodeTab]
                      ? "dirty"
                      : ""
                  }
                  onClick={() =>
                    setCodeSections((current) => ({
                      ...current,
                      [activeCodeTab]: defaultCodeSections[activeCodeTab],
                    }))
                  }
                >
                  このコードを戻す
                </button>
              </div>
              <div
                id="code-panel"
                role="tabpanel"
                aria-labelledby={`code-tab-${activeCodeTab}`}
              >
                {editing ? <>
                  <label className="code-editor-label" htmlFor="code-editor">
                    {codeLanguage[activeCodeTab]}を編集するとプレビューに反映されます。業務コードや機密情報は入力しないでください。
                  </label>
                  <textarea id="code-editor" className="code-editor" value={codeSections[activeCodeTab]}
                    onChange={(event) => setCodeSections((current) => ({ ...current, [activeCodeTab]: event.target.value }))}
                    spellCheck={false} wrap="off" />
                </> : <p className="code-editor-label">
                  {activeCodeTab === "html" ? "HTMLファイルの body に記述します。" : activeCodeTab === "css" ? "スタイルシートまたは style 要素に記述します。" : "デモのHTMLより後ろ、または defer 付きの外部ファイルに記述します。"}
                </p>}
                <pre className="syntax-preview" aria-label="シンタックスハイライト表示" tabIndex={0}><code>
                  {activeCode[activeCodeTab] ? highlighted(activeCode[activeCodeTab]) : "この例では " + codeLanguage[activeCodeTab] + " を使用しません。"}
                </code></pre>
              </div>
            </div>
            </>}
            {selectedPart.entry && <EntryNotes entry={selectedPart.entry} />}
            {selectedPart.slug === "accordion" && <div className="entry-notes">
              <div><h3>開閉方法を選ぶ</h3><p>FAQを開閉するだけなら <button type="button" className="inline-link" onClick={() => showDetails("html-details")}>details と summary</button> が短く、キーボード操作もブラウザが扱います。複雑な状態連携を行う場合は、この例のようにボタンとJavaScriptを組み合わせます。jQueryの既存サイトでは <button type="button" className="inline-link" onClick={() => showDetails("term-jquery-slide")}>slideToggle()</button> が使われることもあります。</p></div>
            </div>}
            <div className="detail-learning-grid">
              {!selectedPart.entry && <div>
                <h3>どんなパーツ？</h3>
                <p>{selectedPart.description}</p>
                <h3>実装で気を付けること</h3>
                <p>{selectedPart.reason}</p>
              </div>}
              {selectedPart.accessibility.length > 0 && <div>
                <h3>アクセシビリティ</h3>
                <ul>
                  {selectedPart.accessibility.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
                {selectedPart.keyboard.length > 0 && (
                  <>
                    <h3>キーボード操作</h3>
                    <dl className="keyboard-notes">
                      {selectedPart.keyboard.map((note) => (
                        <div key={note.key}>
                          <dt>{note.key}</dt>
                          <dd>{note.action}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </div>}
              <div>
                <h3>検索できる言葉</h3>
                <p>{selectedPart.aliases.slice(0, 8).join(" / ")}</p>
                {selectedPart.related.length > 0 && <h3>関連技術</h3>}
                <div className="related-parts">
                  {selectedPart.related.map((slug) => {
                    const part = partCatalog.find((item) => item.slug === slug);
                    return (
                      part && (
                        <button key={slug} onClick={() => showDetails(slug)}>
                          {part.name}
                          <small>{part.nameJa}</small>
                        </button>
                      )
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
        <section id="learn" className="section">
          <div className="container">
            <SectionTitle
              eyebrow="START HERE"
              title="まず覚えたいWebパーツ"
              text="まずはよく使う12種類から。名前と使いどころを一緒に覚えられます。"
            />
            <ol className="learn-list">
              {learnPartSlugs.map((slug, index) => {
                const part = partCatalog.find((item) => item.slug === slug);
                return (
                  part && (
                    <li key={part.slug}>
                      <button onClick={() => showDetails(part.slug)}>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <strong>{part.name}</strong>
                        <small>
                          {part.nameJa} / {part.description}
                        </small>
                        <b>→</b>
                      </button>
                    </li>
                  )
                );
              })}
            </ol>
            <aside
              className="wireframe-maker-link"
              aria-labelledby="wireframe-maker-heading"
            >
              <div>
                <p>NEXT STEP</p>
                <h3 id="wireframe-maker-heading">
                  次はページ全体の構成を考えてみる
                </h3>
                <span>
                  UIパーツの名前と役割を覚えたら、セクションを組み合わせてWebページの構成を考えてみましょう。構成が決まったら、Figmaで見た目を仕上げられます。
                </span>
              </div>
              <a
                href="https://aoi-web-wireframe.aoiroymgc.workers.dev"
                target="_blank"
                rel="noopener noreferrer"
              >
                Webワイヤーフレームメーカーを使う →
              </a>
            </aside>
          </div>
        </section>
        <section id="about" className="about-band">
          <div className="container">
            <h2>この図鑑について</h2>
            <p>掲載済みの技術とサンプルを、ブラウザ内で検索できます。サイトに生成AIや広告、独自のアクセス解析は組み込んでいません。</p>
            <p>検索条件をURLに反映する場合は # 以降に記録します。お気に入りは登録したときにこのブラウザへ保存されます。サーバー側の標準ログはホスティング事業者の運用に従います。</p>
            <p>サンプルは隔離フレームで開きます。外部リファレンスはリンクを選択すると開きます。</p>
            <p><a href="/policy">運営方針とデータの取り扱い →</a></p>
            <button type="button" className="clear-saved" disabled={!favorites.length} onClick={() => setFavorites([])}>お気に入りをすべて削除</button>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-top">
          <div className="container">
            <a href="#top" onClick={() => setMobileOpen(false)}>
              Webパーツ図鑑
            </a>
            <nav>
              <a href="#parts">パーツを探す</a>
              <a href="#learn">はじめての方へ</a>
              {SHOW_PORTFOLIO_LINK && (
                <a
                  href="https://aoiroa.chatgpt.site/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Portfolio →
                </a>
              )}
            </nav>
          </div>
        </div>
        <div className="footer-bottom">
          © 2026 Aoiro-ymgc. All Rights Reserved.
        </div>
      </footer>
      {toast && (
        <div className="toast-notice" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
