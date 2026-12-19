"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { partCatalog, catalogBySlug, categoryList, categoryCounts, additionalCategories, inCategory, countCatalogCategories } from "../data/catalog-summary";
import type { CatalogPart } from "../data/catalog";
import { getLegacySample } from "../samples/legacy";
import { createSafePreviewDocument, createStandaloneDocument } from "../samples/preview";
import { normalize } from "../data/search-query";
import { variants, variantCode } from "../samples/variants";
import { SearchBox } from "../components/search-box";
import { useCatalogSearch } from "../components/use-catalog-search";
import { MethodComparison } from "../components/method-comparison";
import { EntryNotes, StaticExample } from "../components/entry-notes";
import type { Code } from "../data/schema";
import { BrandMark, Showcase } from "../components/zukan-showcase";
import { DetailGuide, DetailLab, withDetailState } from "../components/zukan-detail-tools";
import { buildHomeJsonLd, categoryPath, partPath, seoCategories, serializeJsonLd } from "../data/seo";

// 公開前のため外部Portfolioへの導線だけを一時停止しています。
const SHOW_PORTFOLIO_LINK = false;
const FAVORITES_STORAGE_KEY = "web-parts-zukan:favorites";
const FAVORITES_PREFERENCE_KEY = "web-parts-zukan:save-favorites";
const SEARCH_SHORTCUT_KEY = "web-parts-zukan:search-shortcut";
const DEFAULT_PAGE_TITLE = "Webパーツ図鑑｜Web制作の逆引き辞典";
const DEFAULT_PAGE_DESCRIPTION =
  "作りたい見た目や動き、困っている症状から、HTML・CSS・JavaScriptと実装例を探すWeb制作の逆引き辞典。";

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
const joinCode = (code: Code) => {
  const css = code.css.replace(/<\/style/gi, "<\\/style");
  const javascript = code.javascript.replace(/<\/script/gi, "<\\/script");
  return [code.html, css && "<style>\n" + css + "\n</style>",
    javascript && "<script>\n" + javascript + "\n</script>"].filter(Boolean).join("\n\n");
};

const pageSize = 24;
const emptyCode: Code = { html: "", css: "", javascript: "" };
let detailsRequest: Promise<typeof import("../data/catalog")> | undefined;
const loadDetails = () => detailsRequest ??= import("../data/catalog").catch((error: unknown) => {
  detailsRequest = undefined;
  throw error;
});
const getCode = (part: CatalogPart): Code => {
  if (!part.entry) return splitCode(getLegacySample(part));
  const code = part.entry.kind === "sample" ? part.entry.code : {};
  return { html: code.html ?? "", css: code.css ?? "", javascript: code.javascript ?? "" };
};
const codeLanguage = { html: "HTML", css: "CSS", javascript: "JavaScript" };
const isFavoriteQuery = (value: string) => ["お気に入り", "お気に入りだけ", "保存済み"].includes(normalize(value));
const starterQueries = ["押したら開く", "画像の上に文字を重ねる", "なんか横にはみ出る", "スクロールしたらふわっと出る"];

function highlighted(code: string) {
  const tokens = /("[^"\n]*"|'[^'\n]*'|<\/?[\w-]+|\b(?:const|let|return|if|else|function|true|false|class|type)\b)/g;
  return code.split(tokens).map((part, index) => {
    if (index % 2 === 0) return part;
    const color = part.startsWith("<") ? "tag" : /^["']/.test(part) ? "string" : "keyword";
    return <span key={index} className={"syntax-" + color}>{part}</span>;
  });
}

function ChevronIcon() {
  return (
    <svg className="icon-svg chevron-svg" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg className="icon-svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2.6l2.8 6.1 6.7.7-5 4.6 1.4 6.6-5.9-3.4-5.9 3.4 1.4-6.6-5-4.6 6.7-.7Z" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg className="icon-svg" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function SectionTitle({
  title,
  text,
}: {
  title: string;
  text?: string;
}) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {text && <span>{text}</span>}
    </div>
  );
}
type ResumePosition = { key?: string; slug?: string; y: number; count: number; previews: boolean };

export default function Home() {
  const [query, setQuery] = useState("");
  const [showPreviews, setShowPreviews] = useState(false);
  const [showcaseShelf, setShowcaseShelf] = useState(0);
  const [activeListDemo, setActiveListDemo] = useState<string | null>(null);
  const lastListPosition = useRef<ResumePosition | null>(null);
  const pendingRestore = useRef<ResumePosition | null>(null);
  const pendingCodeJump = useRef(false);
  const [restoreRequest, setRestoreRequest] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);
  const [wrapCode, setWrapCode] = useState(false);
  const [category, setCategory] = useState("すべて");
  const [levelFilter, setLevelFilter] = useState("すべて");
  const [javascriptFilter, setJavascriptFilter] = useState<
    "すべて" | "使用" | "不要"
  >("すべて");
  const [mobileFilters, setMobileFilters] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState("accordion");
  const [activeCodeTab, setActiveCodeTab] = useState<
    "html" | "css" | "javascript"
  >("html");
  const [draft, setDraft] = useState<{ key: string; code: Code } | null>(null);
  const [resetBackup, setResetBackup] = useState<{ key: string; tab: keyof Code; value: string } | null>(null);
  const [details, setDetails] = useState<Awaited<ReturnType<typeof loadDetails>>>();
  const [detailsFailed, setDetailsFailed] = useState(false);
  const [detailsAttempt, setDetailsAttempt] = useState(0);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [variantIndex, setVariantIndex] = useState(-1);
  const [adjustmentValue, setAdjustmentValue] = useState("");
  const [editing, setEditing] = useState(false);
  const [narrowPreview, setNarrowPreview] = useState(false);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [routeReady, setRouteReady] = useState(false);
  const toastTimer = useRef<number>(0);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const filterToggleRef = useRef<HTMLButtonElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchShortcut, setSearchShortcut] = useState(true);
  const [saveFavorites, setSaveFavorites] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const favoritesRestored = useRef(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try { setSearchShortcut(window.localStorage.getItem(SEARCH_SHORTCUT_KEY) !== "off"); } catch { /* unavailable */ }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  const codeTabs = ["html", "css", "javascript"] as const;
  const selectedSummary = catalogBySlug.get(selectedSlug) ?? partCatalog[0];
  const selectedPart = details?.catalogBySlug.get(selectedSlug) ?? null;
  const usingRecipes = details?.recipesFor(selectedSlug) ?? [];
  const sampleVariants = variants[selectedSlug];
  const selectedVariant = sampleVariants?.[variantIndex];
  const adjustment = selectedVariant?.adjustment;
  const defaultCodeSections = useMemo(() => {
    const part = details?.catalogBySlug.get(selectedSlug);
    const variant = variants[selectedSlug]?.[variantIndex];
    return !part ? emptyCode : variant ? variantCode(variant, adjustmentValue) : getCode(part);
  }, [details, selectedSlug, variantIndex, adjustmentValue]);
  const currentCodeKey = `${selectedSlug}:${variantIndex}:${adjustmentValue}`;
  const activeDraft = draft?.key === currentCodeKey ? draft.code : null;
  const activeCode = activeDraft ?? defaultCodeSections;
  const isDraftDirty = activeDraft !== null && (
    activeDraft.html !== defaultCodeSections.html ||
    activeDraft.css !== defaultCodeSections.css ||
    activeDraft.javascript !== defaultCodeSections.javascript
  );
  const isCurrentTabDirty = activeDraft !== null && activeDraft[activeCodeTab] !== defaultCodeSections[activeCodeTab];
  const currentTabCode = activeCode[activeCodeTab];
  const hasCurrentTabCode = currentTabCode.trim().length > 0;
  const canRestoreReset = resetBackup?.key === currentCodeKey && resetBackup.tab === activeCodeTab;
  const legacySample = selectedSummary.entryKind === "legacy" && !selectedVariant;
  const previewDocument = useMemo(
    () => detailOpen && selectedPart ? createSafePreviewDocument(joinCode(defaultCodeSections), legacySample) : undefined,
    [detailOpen, selectedPart, defaultCodeSections, legacySample],
  );
  useEffect(() => {
    if (!detailOpen || details) return;
    let current = true;
    loadDetails().then(
      (module) => { if (current) setDetails(module); },
      () => { if (current) setDetailsFailed(true); },
    );
    return () => { current = false; };
  }, [detailOpen, details, detailsAttempt]);

  useEffect(() => {
    document.title = detailOpen
      ? `${selectedSummary.name}（${selectedSummary.nameJa}）とは？｜Webパーツ図鑑`
      : DEFAULT_PAGE_TITLE;
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute(
      "content",
      detailOpen
        ? `${selectedSummary.name}（${selectedSummary.nameJa}）の意味、使い方、デザイン例、HTML・CSS・JavaScriptコードを初心者向けに紹介します。`
        : DEFAULT_PAGE_DESCRIPTION,
    );
  }, [detailOpen, selectedSummary]);
  const favoriteSearch = isFavoriteQuery(query);
  const hasSecondaryFilter = levelFilter !== "すべて" || javascriptFilter !== "すべて" || favoritesOnly || favoriteSearch;
  const baseList = useMemo(() => {
    if (!hasSecondaryFilter) return partCatalog;
    const saved = favoritesOnly || favoriteSearch ? new Set(favorites) : null;
    return partCatalog.filter((part) => (
      (levelFilter === "すべて" || part.level === levelFilter) &&
      (javascriptFilter === "すべて" || (javascriptFilter === "使用") === part.javascriptRequired) &&
      (!saved || saved.has(part.name))
    ));
  }, [hasSecondaryFilter, levelFilter, javascriptFilter, favoritesOnly, favoriteSearch, favorites]);
  const scoped = useMemo(() => {
    if (category === "すべて") return baseList;
    // Among matches, keep the primary category first and preserve catalog order within each group.
    return baseList.filter((part) => inCategory(part, category))
      .sort((a, b) => Number(b.category === category) - Number(a.category === category));
  }, [baseList, category]);
  const scope = useMemo(() => new Set(scoped.map((part) => part.slug)), [scoped]);
  const { results, suggestions, alternatives, restriction, combination, pending: searchPending, failed: searchFailed, retry: retrySearch } =
    useCatalogSearch(favoriteSearch ? "" : query, scope);
  const completeRecipe = combination?.recipe ? catalogBySlug.get(combination.recipe) : undefined;
  const combinationParts = combination?.steps.flatMap(([slug, role]) => {
    const part = catalogBySlug.get(slug);
    return part ? [{ part, role }] : [];
  }) ?? [];
  const restrictionMessages = {
    outside: ["Web制作の範囲で検索してください。", "画面の部品やページで実現したい操作を入力してください。"],
    unlisted: ["指定された技術はこの図鑑に掲載されていません。", "近い実装を探すときは、技術名の代わりに対象と操作を入力してください。"],
    clarify: ["作りたいものや困っている状況をもう少し教えてください。", "「画像を同じ大きさにする」のように、対象と動きを入力してください。"],
    conflict: ["同じ対象と条件に対して相反する指定があります。", "表示する場合と隠す場合の条件を入力してください。"],
  };
  const restrictionMessage = restriction && restrictionMessages[restriction];
  const searchMatches = useMemo(() => new Map(results.map((result) => [result.slug, result])), [results]);
  const hasQuery = Boolean(query.trim()) && !favoriteSearch;
  const filtered = useMemo(
    () => hasQuery ? results.map((result) => catalogBySlug.get(result.slug)!) : scoped,
    [hasQuery, results, scoped],
  );
  const [queryCountsCache, setQueryCountsCache] = useState<{ key: string; counts: Record<string, number> } | null>(null);
  // A different saved set can have the same size after a cross-tab update.
  const favoriteScopeKey = favoritesOnly ? JSON.stringify(favorites) : String(favorites.length);
  const queryScopeKey = `${query.trim()}\0${levelFilter}\0${javascriptFilter}\0${favoritesOnly ? 1 : 0}\0${favoriteScopeKey}`;
  const displayCategoryCounts = useMemo<Record<string, number | undefined>>(() => {
    if (!hasQuery) return hasSecondaryFilter ? countCatalogCategories(baseList) : categoryCounts;
    const cached = queryCountsCache?.key === queryScopeKey ? queryCountsCache.counts : undefined;
    if (category === "すべて") {
      return searchPending ? cached ?? {} : countCatalogCategories(filtered);
    }
    return { ...cached, [category]: filtered.length };
  }, [hasQuery, hasSecondaryFilter, baseList, category, filtered, searchPending, queryCountsCache, queryScopeKey]);
  const selectCategory = (item: string) => {
    if (category === "すべて" && hasQuery && !searchPending) {
      // These counts describe the completed unscoped query, not the next category's results.
      setQueryCountsCache({ key: queryScopeKey, counts: countCatalogCategories(filtered) });
    }
    setCategory(item);
    setVisibleCount(pageSize);
  };
  useEffect(() => {
    if (!mobileOpen && !mobileFilters) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (mobileOpen) {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      } else if (mobileFilters) {
        setMobileFilters(false);
        filterToggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, mobileFilters]);
  useEffect(() => {
    const restoreFavorites = () => {
      try {
        const persist = window.localStorage.getItem(FAVORITES_PREFERENCE_KEY) !== "off";
        setSaveFavorites(persist);
        if (!persist) { favoritesRestored.current = true; return; }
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
      if (event.key === FAVORITES_STORAGE_KEY || event.key === FAVORITES_PREFERENCE_KEY) restoreFavorites();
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
      if (saveFavorites) window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      /* 保存できない環境では現在の画面内でのみ保持します。 */
    }
  }, [favorites, saveFavorites]);
  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      const slug = hash.match(/^#parts\/([a-z0-9-]+)$/i)?.[1];
      const part = slug ? catalogBySlug.get(slug.toLowerCase()) : undefined;
      setDetailOpen(Boolean(part));
      if (part) {
        setSelectedSlug(part.slug);
        setVariantIndex(-1);
        setAdjustmentValue("");
        setActiveCodeTab("html");
        setEditing(false);
        setDraft(null);
        setResetBackup(null);
        setPreviewVersion((current) => current + 1);
        window.requestAnimationFrame(() => document.getElementById("preview")?.scrollIntoView({ block: "start", behavior: "instant" }));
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
        const resume = window.history.state?.zukanResume as ResumePosition | undefined;
        if (resume) {
          pendingRestore.current = resume;
          setVisibleCount(resume.count);
          setShowPreviews(resume.previews);
          setRestoreRequest((n) => n + 1);
        }
      }
      setRouteReady(true);
    };
    let frame = 0;
    const queueRouteSync = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(syncRoute);
    };
    queueRouteSync();
    window.addEventListener("hashchange", queueRouteSync);
    window.addEventListener("popstate", queueRouteSync);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", queueRouteSync);
      window.removeEventListener("popstate", queueRouteSync);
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
      window.history.replaceState(window.history.state, "", listHash);
    }
  }, [listHash, routeReady]);

  useEffect(() => {
    if (detailOpen || searchPending || !pendingRestore.current) return;
    const resume = pendingRestore.current;
    const frame = window.requestAnimationFrame(() => {
      pendingRestore.current = null;
      const find = (name: string, value?: string) => value ? [...document.querySelectorAll<HTMLElement>("[" + name + "]")].find((el) => el.getAttribute(name) === value && el.getClientRects().length) : undefined;
      const [, showcaseSlug, showcaseAction] = resume.key?.startsWith("showcase:") ? resume.key.split(":") : [];
      const showcaseOrigin = showcaseSlug && showcaseAction ? [...document.querySelectorAll<HTMLElement>("[data-showcase-action][data-showcase-slug]")].find((el) => el.dataset.showcaseSlug === showcaseSlug && el.dataset.showcaseAction === showcaseAction && el.getClientRects().length) : undefined;
      const origin = find("data-return-key", resume.key) ?? showcaseOrigin ?? find("data-part-slug", resume.slug)?.querySelector<HTMLElement>(".code-link") ?? document.getElementById("parts-title");
      window.scrollTo({ top: resume.y, behavior: "instant" });
      if (origin) {
        origin.focus({ preventScroll: true });
        const rect = origin.getBoundingClientRect();
        if (rect.top < 70 || rect.bottom > window.innerHeight) origin.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [detailOpen, searchPending, restoreRequest]);

  useEffect(() => {
    if (!selectedPart || !detailOpen || !pendingCodeJump.current) return;
    const frame = window.requestAnimationFrame(() => {
      const panel = document.querySelector<HTMLElement>(".code-preview");
      const tab = document.getElementById("code-tab-html");
      (panel ?? document.getElementById("detail-title"))?.scrollIntoView({ block: "start", behavior: "instant" });
      tab?.focus({ preventScroll: true });
      pendingCodeJump.current = false;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedPart, detailOpen]);

  const goToResults = (restore = false, saved = favoritesOnly, nextQuery = query, resetScope?: "all" | "plain") => {
    setDetailOpen(false);
    setEditing(false);
    setActiveListDemo(null);
    const params = new URLSearchParams(resetScope ? "" : listHash.split("?")[1]);
    if (resetScope === "plain") params.set("js", "不要");
    if (saved) params.set("saved", "1"); else params.delete("saved");
    if (nextQuery) params.set("q", nextQuery); else params.delete("q");
    const hash = params.size ? "#parts?" + params : "#parts";
    if (restore && window.history.state?.zukanEnteredFromList) {
      window.history.back();
      return;
    }
    if (!/^#parts(?:\?|$)/.test(window.location.hash)) window.history.pushState(null, "", hash);
    if (restore && lastListPosition.current) {
      pendingRestore.current = lastListPosition.current;
      setRestoreRequest((n) => n + 1);
      return;
    }
    window.requestAnimationFrame(() => {
      const resultsTitle = document.getElementById("parts-title");
      resultsTitle?.scrollIntoView({ block: "start" });
      resultsTitle?.focus({ preventScroll: true });
    });
  };

  const changeQuery = (value: string) => {
    setQuery(value);
    setVisibleCount(pageSize);
  };
  const searchExample = (value: string) => {
    changeQuery(value);
    goToResults(false, favoritesOnly, value);
  };
  const changeFavoritePersistence = (enabled: boolean) => {
    setSaveFavorites(enabled);
    try {
      if (enabled) {
        window.localStorage.removeItem(FAVORITES_PREFERENCE_KEY);
        const saved: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]");
        if (Array.isArray(saved)) {
          const valid = new Set(partCatalog.map((part) => part.name));
          setFavorites((current) => [...new Set([...current, ...saved.filter((name): name is string => typeof name === "string" && valid.has(name))])]);
        }
      } else window.localStorage.setItem(FAVORITES_PREFERENCE_KEY, "off");
    } catch {
      /* ストレージが使えない場合は画面内だけで切り替えます。 */
    }
  };
  const toggleFavorite = (name: string, origin?: HTMLElement) => {
    if (favoritesOnly && favorites.includes(name) && origin?.closest("[data-part-slug]")) {
      const card = origin.closest("[data-part-slug]");
      const neighbor = card?.nextElementSibling ?? card?.previousElementSibling;
      window.requestAnimationFrame(() => {
        const target = neighbor?.querySelector<HTMLButtonElement>(".favorite");
        (target?.isConnected ? target : document.getElementById("parts-title"))?.focus();
      });
    }
    setFavorites((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  };
  const showDetails = (slug: string, target: "detail" | "code" = "detail", triggeringElement?: HTMLElement) => {
    const nextPart = catalogBySlug.get(slug);
    if (!nextPart) return;
    const fromList = !window.location.hash.startsWith("#parts/");
    if (fromList) {
      const source = triggeringElement ?? (document.activeElement instanceof HTMLElement ? document.activeElement : undefined);
      const originKey = source?.dataset.returnKey ?? (source?.dataset.showcaseAction && source.dataset.showcaseSlug ? "showcase:" + source.dataset.showcaseSlug + ":" + source.dataset.showcaseAction : undefined);
      const resume = { key: originKey, slug, y: window.scrollY, count: visibleCount, previews: showPreviews };
      lastListPosition.current = resume;
      window.history.replaceState({ ...window.history.state, zukanResume: resume }, "", listHash);
    }
    pendingCodeJump.current = target === "code";
    setActiveListDemo(null);
    setDetailOpen(true);
    setSelectedSlug(nextPart.slug);
    setVariantIndex(-1);
    setAdjustmentValue("");
    setEditing(false);
    setDraft(null);
    setResetBackup(null);
    setActiveCodeTab("html");
    setPreviewVersion((current) => current + 1);
    window.history.pushState({ part: nextPart.slug, zukanEnteredFromList: fromList }, "", "#parts/" + nextPart.slug);
    if (target !== "code") window.requestAnimationFrame(() => {
      const title = document.getElementById("detail-title");
      document.getElementById("preview")?.scrollIntoView({ block: "start", behavior: "instant" });
      title?.focus({ preventScroll: true });
    });
  };
  const clearFilters = () => {
    setActiveListDemo(null);
    setQuery("");
    setCategory("すべて");
    setLevelFilter("すべて");
    setJavascriptFilter("すべて");
    setFavoritesOnly(false);
    setVisibleCount(pageSize);
  };
  const copyText = async (text: string, message: string) => {
    window.clearTimeout(toastTimer.current);
    if (!text.trim()) {
      setToast("コピーするコードがありません。");
      toastTimer.current = window.setTimeout(() => setToast(""), 2500);
      return;
    }
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      setToast(message);
    } catch {
      setToast("コピーできませんでした。コードを選択して手動でコピーできます。");
    }
    toastTimer.current = window.setTimeout(() => setToast(""), 2500);
  };
  const activeVisibleDemo = showPreviews && !query && filtered.slice(0, visibleCount).some((part) => part.slug === activeListDemo);
  const favoriteSlugs = useMemo(() => {
    const names = new Set(favorites);
    return partCatalog.filter((part) => names.has(part.name)).map((part) => part.slug);
  }, [favorites]);
  const toggleListDemo = (slug: string, origin: HTMLButtonElement) => {
    const closed = activeListDemo === slug;
    setActiveListDemo(closed ? null : slug);
    window.requestAnimationFrame(() => origin.isConnected && origin.focus({ preventScroll: true }));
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
    <div className="zukan-shell">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(buildHomeJsonLd(partCatalog.length)) }} />
      <a href="#top" className="skip-link">本文へ移動</a>
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" onClick={() => setMobileOpen(false)}>
            <BrandMark />
          </a>
          <div className="header-search">
            <SearchBox query={query} suggestions={suggestions} shortcut={searchShortcut} onQuery={changeQuery} onSearch={(value) => {
              const saved = favoritesOnly || isFavoriteQuery(value);
              if (saved) setFavoritesOnly(true);
              goToResults(false, saved, value);
            }} />
          </div>
          <button
            ref={menuButtonRef}
            type="button" className="menu-button" aria-expanded={mobileOpen} aria-controls="site-nav"
            aria-label={mobileOpen ? "メニューを閉じる" : "メニューを開く"}
            onClick={() => setMobileOpen(!mobileOpen)}>
            <span></span><span></span><span></span>
          </button>
          <nav id="site-nav" className={mobileOpen ? "open" : ""} aria-label="メインメニュー">
            <a href={listHash} onClick={(event) => { event.preventDefault(); setMobileOpen(false); goToResults(); }}>パーツを探す</a>
            <a href="/debug">デバッグ練習</a>
            <a href="#learn" onClick={() => setMobileOpen(false)}>はじめての方へ</a>
            <a href="#about" onClick={() => setMobileOpen(false)}>この図鑑について</a>
          </nav>
          <a className="header-favorites" data-has-saved={favorites.length > 0} href="#parts?saved=1" onClick={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault(); setFavoritesOnly(true); setVisibleCount(pageSize); goToResults(false, true);
          }}>お気に入り <span>{favorites.length}</span></a>
        </div>
      </header>
      <main id="top">
        <div hidden={detailOpen}>
          <Showcase onPreviewStart={() => setActiveListDemo(null)} suspended={detailOpen || activeVisibleDemo} shelf={showcaseShelf} onShelfChange={setShowcaseShelf} onList={(mode) => {
            clearFilters();
            setShowPreviews(mode === "preview");
            setJavascriptFilter(mode === "plain" ? "不要" : "すべて");
            goToResults(false, false, "", mode === "plain" ? "plain" : "all");
          }} favorites={favoriteSlugs} onFavorite={(slug) => { const part = catalogBySlug.get(slug); if (part) toggleFavorite(part.name); }} onOpen={showDetails} />
          <div className="container catalog-shortcuts" aria-label="検索例">
            <strong>症状から探す</strong>
            {starterQueries.map((label) => <button key={label} type="button" onClick={() => searchExample(label)}>{label}</button>)}
            <a href="#quickstart">コピペ実例</a>
          </div>
        </div>
        <section id="parts" className="section soft-section" hidden={detailOpen}>
          <div className="container catalog-layout">
            <aside className="filter-panel" aria-label="カテゴリと絞り込み">
              <p className="catalog-sidebar-title">カテゴリ</p>
              <button ref={filterToggleRef} className="catalog-filter-toggle" type="button" aria-expanded={mobileFilters} aria-controls="catalog-filters" onClick={() => setMobileFilters((open) => !open)}>
                <span>カテゴリと絞り込み{category === "すべて" ? "" : "（" + category + "）"}</span>
                <ChevronIcon />
              </button>
              <div id="catalog-filters" className={mobileFilters ? "catalog-filters is-open" : "catalog-filters"}>
              <div className="filter-group topic-buttons" aria-label="技術カテゴリ">
                {categoryList.map((item) => (
                  <button key={item} type="button" aria-pressed={category === item}
                    className={category === item ? "active" : ""}
                    onClick={() => selectCategory(item)}>
                    {item} {displayCategoryCounts[item] !== undefined && <span aria-hidden="true">{displayCategoryCounts[item]}</span>}
                  </button>
                ))}
              </div>
              <button className="saved-filter" type="button" aria-pressed={favoritesOnly} onClick={() => { setFavoritesOnly((current) => !current); setVisibleCount(pageSize); }}>お気に入りのみ</button>
              <details className="catalog-refinements">
                <summary><span>絞り込み</span><ChevronIcon /></summary>
                <div className="filter-group">
                  <b>パーツの種類</b>
                  {additionalCategories.map((item) => (
                    <button key={item} type="button" aria-pressed={category === item}
                      className={category === item ? "active" : ""}
                      onClick={() => selectCategory(item)}>{item}</button>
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
              </div>
              </details>
              </div>
            </aside>
            <div className="catalog-main">
            <div className="catalog-heading">
              <h2 id="parts-title" tabIndex={-1}>{query ? "検索結果" : "技術を探す"}</h2>
              <p className="result-count" aria-live="polite">
                {searchPending ? "検索中…" : searchFailed ? "検索を読み込めませんでした" :
                  <><b>{filtered.length.toLocaleString("ja-JP")}</b> 件 <span>／ 全 {partCatalog.length.toLocaleString("ja-JP")} 件</span></>}
              </p>
              {!query && <div className="catalog-view-mode" role="group" aria-label="一覧の表示形式">
                <button className="view-toggle" type="button" aria-pressed={!showPreviews} onClick={() => { setShowPreviews(false); setActiveListDemo(null); }}>名前で探す</button>
                <button className="view-toggle" type="button" aria-pressed={showPreviews} onClick={() => setShowPreviews(true)}>プレビュー付き</button>
              </div>}
              {(favoritesOnly || favoriteSearch) && <span className="catalog-scope">お気に入り内を検索中</span>}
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
            {(results[0]?.relevance === "near" || results[0]?.relevance === "foundation") && (
              <p className="search-context">近い言い回しを含む記事です。目的に合うか、各記事の説明とサンプルで確認できます。</p>
            )}
            {combination && (combinationParts.length > 0 || completeRecipe) && (
              <section className="search-combination" aria-labelledby="search-combination-title">
                <h3 id="search-combination-title">組み合わせて使う技術</h3>
                <p>{combination.summary}</p>
                {completeRecipe && <p className="combination-recipe"><strong>条件を満たす実装例</strong> <a href={"#parts/" + completeRecipe.slug}>{completeRecipe.nameJa}</a></p>}
                {combination.filtered && <p>現在の絞り込みに含まれる構成技術を表示しています。</p>}
                <ol className="combination-steps">
                  {combinationParts.map(({ part, role }) => (
                    <li key={part.slug}>
                      <span>{role}</span>
                      <a href={"#parts/" + part.slug}>{part.nameJa}</a>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <div className={showPreviews && !query ? "parts-grid preview-grid" : "parts-grid has-query"} data-app-ready={routeReady} data-parts-total={partCatalog.length}>
              {filtered.slice(0, visibleCount).map((part) => {
                const match = searchMatches.get(part.slug);
                const badge = match?.relevance === "foundation" ? "関連する基礎技術" : match?.relevance === "near" ? "近い技術" : undefined;
                return (
                  <article
                    className="part-card"
                    data-part-slug={part.slug}
                    key={part.slug}
                  >
                    <div className="card-top">
                      <button
                        className="favorite"
                        aria-label={
                          favorites.includes(part.name)
                            ? `${part.name}をお気に入りから外す`
                            : `${part.name}をお気に入りに追加`
                        }
                        aria-pressed={favorites.includes(part.name)}
                        type="button"
                        onClick={(event) => toggleFavorite(part.name, event.currentTarget)}
                      >
                        <StarIcon filled={favorites.includes(part.name)} />
                      </button>
                    </div>
                    <div className="card-copy">
                      <p>{part.category}</p>
                      <h3>{part.nameJa === part.name ? part.name : <>{part.nameJa} <small>{part.name}</small></>}</h3>
                      <span>{part.description}</span>
                      {match && <span className="match-reason">{badge ? badge + " · " : ""}{match.reason}</span>}
                    </div>
                    {showPreviews && !query && part.entryKind === "legacy" && <div className="card-preview catalog-demo">
                      <button className="catalog-live-toggle" type="button" aria-pressed={activeListDemo === part.slug} onClick={(event) => toggleListDemo(part.slug, event.currentTarget)}>
                        {part.nameJa}の見本を{activeListDemo === part.slug ? "終了" : "試す"}
                      </button>
                      {activeListDemo === part.slug && <iframe className="card-playground-frame" title={part.name + " のカードプレビュー"} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={createSafePreviewDocument(getLegacySample(part))} />}
                    </div>}
                    <div className="card-footer">
                      <span className={`level level-${part.level}`}>
                        {part.level}
                      </span>
                      <a
                        className="code-link"
                        data-return-key={"list:" + part.slug + ":detail"}
                        href={`#parts/${part.slug}`}
                        onClick={(event) => {
                          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
                          event.preventDefault();
                          showDetails(part.slug, "detail", event.currentTarget);
                        }}
                      >
                        <span className="code-link-label">詳細を見る</span>
                        <ArrowRightIcon />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
            {visibleCount < filtered.length && <button type="button" className="load-more" onClick={() => setVisibleCount((count) => count + pageSize)}>さらに表示 <span>（残り {filtered.length - visibleCount} 件）</span></button>}
            {searchFailed && !searchPending && (
              <div className="empty-result search-error" role="alert">
                <p>検索を実行できませんでした。通信やブラウザの状態を確認して、もう一度お試しください。</p>
                <button type="button" className="share-link" onClick={retrySearch}>もう一度試す</button>
              </div>
            )}
            {filtered.length === 0 && !searchPending && !searchFailed && (
              <div className="empty-result">
                <p>
                  {(favoritesOnly || favoriteSearch) && favorites.length === 0
                    ? "お気に入りに登録したパーツはまだありません。☆を押して登録できます。"
                    : favoritesOnly || favoriteSearch ? "現在の条件に一致するお気に入りはありません。"
                    : restrictionMessage ? restrictionMessage[0] : `「${query}」に一致するパーツは見つかりませんでした。`}
                </p>
                {(!(favoritesOnly || favoriteSearch) || favorites.length > 0) && <p>{restrictionMessage ? restrictionMessage[1] : "対象と動きを短く入力するか、絞り込みを解除してください。"}</p>}
                {!favoritesOnly && !favoriteSearch && <div className="suggestion-links">
                  {alternatives.map((option) => (
                    <button type="button" key={option.slug + option.label} onClick={() => showDetails(option.slug)}>{option.name}</button>
                  ))}
                </div>}
              </div>
            )}
            </div>
          </div>
        </section>
        <section id="preview" className="section detail-section" hidden={!detailOpen} data-detail-slug={selectedSummary.slug}>
          <div className="container">
            <p className="detail-breadcrumb">
              <a href={listHash} onClick={(event) => { event.preventDefault(); goToResults(true); }}>← 一覧へ戻る</a>
              <span>{selectedSummary.topics.join(" / ")}</span>
            </p>
            <div className="detail-heading">
              <div>
                <h1 id="detail-title" tabIndex={-1}>
                  {selectedSummary.nameJa}
                  {selectedSummary.nameJa !== selectedSummary.name && <span>{selectedSummary.name}</span>}
                </h1>
                <p>{selectedSummary.description}</p>
              </div>
              <div className="detail-actions">
                <span className={`level level-${selectedSummary.level}`}>
                  {selectedSummary.level}
                </span>
                <button className="share-link" type="button" aria-pressed={favorites.includes(selectedSummary.name)} onClick={() => toggleFavorite(selectedSummary.name)}>{favorites.includes(selectedSummary.name) ? "保存済み" : "お気に入りに追加"}</button>
                <button
                  className="share-link"
                  type="button"
                  onClick={() =>
                    copyText(
                      `${window.location.origin}#parts/${selectedSummary.slug}`,
                      "リンクをコピーしました",
                    )
                  }
                >
                  リンクをコピー
                </button>
                <a className="share-link" href={partPath(selectedSummary.slug)}>
                  個別ページ
                </a>
              </div>
            </div>
            {detailOpen && !selectedPart && (
              <div className="entry-notes" role="status">
                {detailsFailed ? (
                  <><p>サンプルとコードを読み込めませんでした。</p>
                    <button className="share-link" type="button" onClick={() => {
                      setDetailsFailed(false);
                      setDetailsAttempt((attempt) => attempt + 1);
                    }}>もう一度読み込む</button></>
                ) : <p>サンプルとコードを読み込んでいます。</p>}
              </div>
            )}
            {detailOpen && selectedPart && (
              <>
            {sampleVariants && <div className="variant-controls">
              <label htmlFor="sample-variant">サンプル</label><select id="sample-variant" value={variantIndex} onChange={(event) => {
                const nextIndex = Number(event.target.value);
                if (isDraftDirty && !window.confirm("編集中のコピー用下書きは破棄されます。サンプルを切り替えますか？")) return;
                setDraft(null);
                setResetBackup(null);
                setVariantIndex(nextIndex);
                setAdjustmentValue("");
                setEditing(false);
                setActiveCodeTab("html");
              }}>
                <option value={-1}>基本例</option>
                {sampleVariants.map((variant, index) => <option value={index} key={variant.label}>{variant.label}</option>)}
              </select>
              {adjustment && <><label htmlFor="sample-adjustment">{adjustment.label}</label><select id="sample-adjustment" value={adjustmentValue || adjustment.options[0]} onChange={(event) => {
                const nextValue = event.target.value;
                if (isDraftDirty && !window.confirm("編集中のコピー用下書きは破棄されます。設定を切り替えますか？")) return;
                setDraft(null);
                setResetBackup(null);
                setAdjustmentValue(nextValue);
                setEditing(false);
              }}>{adjustment.options.map((value) => <option key={value}>{value}</option>)}</select></>}
            </div>}
            <DetailLab key={selectedSlug} slug={selectedSlug} snippet={selectedPart.entry?.kind === "concept" ? selectedPart.entry.snippet : undefined} />
            {selectedPart.entry && selectedPart.entry.kind !== "sample" ? (
              <StaticExample entry={selectedPart.entry} onCopy={(code, message) => { void copyText(code, message ?? "コードをコピーしました"); }} />
            ) : <div className="sample-workspace">
            <div className="interactive-panel">
              <div className="panel-label preview-toolbar">
                <span>動作サンプル</span>
                <div className="preview-toolbar-actions">
                  <button type="button" aria-pressed={narrowPreview} onClick={() => setNarrowPreview((value) => !value)}>狭い画面</button>
                  <button
                    type="button"
                    aria-label="プレビューを初期状態に戻す（編集したコピー用下書きは残ります）"
                    onClick={() => setPreviewVersion((current) => current + 1)}
                  >
                    プレビューをリセット
                  </button>
                </div>
              </div>
              <iframe
                key={`${selectedSlug}-${previewVersion}`}
                className={narrowPreview ? "playground-frame narrow-preview" : "playground-frame"}
                data-composite={Boolean(selectedPart.entry?.practice) || undefined}
                title={`${selectedPart.name} のライブプレビュー`}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                loading="lazy"
                srcDoc={routeReady && previewDocument ? withDetailState(selectedSlug, previewDocument) : undefined}
              />
              {detailOpen && <DetailGuide key={selectedSlug + ":" + previewVersion + ":" + variantIndex} slug={selectedSlug} javascript={defaultCodeSections.javascript} onShowJS={() => setActiveCodeTab("javascript")} onShowCode={setActiveCodeTab} html={defaultCodeSections.html} css={defaultCodeSections.css} editing={editing} />}
              {selectedPart.entry?.kind === "sample" && <p className="expected-result"><strong>確認できること</strong> {selectedPart.entry.expected}</p>}
            </div>
            <div className="code-preview">
              <p className="sample-copy-note">コピー用下書きを編集できます。見本は元のサンプルのまま動作します（フォーム内や複数配置時はボタンの種類とIDをご確認ください）。</p>
              <div className="code-toolbar">
                <span>{selectedPart.name} のサンプルコード</span>
                <div>
                  <button type="button" aria-pressed={editing} onClick={() => {
                    setEditing((open) => !open);
                  }}>{editing ? "下書き編集を閉じる" : isDraftDirty ? "コピー用下書きを再開" : "コピー用下書きを編集"}</button>
                  <button
                    type="button"
                    className="code-copy-primary"
                    onClick={() =>
                      copyText(
                        createStandaloneDocument(joinCode(activeCode), legacySample),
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
                    type="button"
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
                  className="code-copy-primary"
                  disabled={!hasCurrentTabCode}
                  onClick={() =>
                    copyText(
                      currentTabCode,
                      `${codeLanguage[activeCodeTab]}をコピーしました`,
                    )
                  }
                >
                  コピー
                </button>
                <div className="code-tab-utilities">
                  <button type="button" aria-pressed={wrapCode} onClick={() => setWrapCode((value) => !value)}>折り返し</button>
                  <button
                    type="button"
                    disabled={!isCurrentTabDirty}
                    aria-label="編集中のコードを初期コードへ戻す"
                    className={isCurrentTabDirty ? "dirty" : ""}
                    onClick={() => {
                      setResetBackup({ key: currentCodeKey, tab: activeCodeTab, value: currentTabCode });
                      setDraft((current) => {
                        if (!current || current.key !== currentCodeKey) return null;
                        const nextCode = { ...current.code, [activeCodeTab]: defaultCodeSections[activeCodeTab] };
                        const stillDirty = nextCode.html !== defaultCodeSections.html ||
                          nextCode.css !== defaultCodeSections.css ||
                          nextCode.javascript !== defaultCodeSections.javascript;
                        return stillDirty ? { key: currentCodeKey, code: nextCode } : null;
                      });
                      window.clearTimeout(toastTimer.current);
                      setToast(`${codeLanguage[activeCodeTab]}の下書きを初期コードへ戻しました`);
                      toastTimer.current = window.setTimeout(() => setToast(""), 2500);
                    }}
                  >
                    このコードを戻す
                  </button>
                  {canRestoreReset && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!resetBackup) return;
                        setDraft((current) => {
                          const base = current?.key === currentCodeKey ? current.code : defaultCodeSections;
                          return { key: currentCodeKey, code: { ...base, [resetBackup.tab]: resetBackup.value } };
                        });
                        setResetBackup(null);
                      }}
                    >
                      戻した下書きを復元
                    </button>
                  )}
                </div>
              </div>
              <div
                id="code-panel"
                role="tabpanel"
                aria-labelledby={`code-tab-${activeCodeTab}`}
              >
                {editing ? <>
                  <label className="code-editor-label" htmlFor="code-editor">
                    {codeLanguage[activeCodeTab]}のコピー用下書き。見本は元のサンプルのままです（ページを離れると消去されます）。
                  </label>
                  <textarea id="code-editor" className="code-editor" value={currentTabCode}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setResetBackup(null);
                      setDraft((current) => {
                        const base = current?.key === currentCodeKey ? current.code : defaultCodeSections;
                        return { key: currentCodeKey, code: { ...base, [activeCodeTab]: nextValue } };
                      });
                    }}
                    spellCheck={false} wrap="off" />
                </> : <p className="code-editor-label">
                  {isDraftDirty
                    ? "コピー用下書きを保持中です（見本は元のサンプルのままです）。再編集またはコピーに使えます。"
                    : activeCodeTab === "html" ? "HTMLファイルの body に記述します。" : activeCodeTab === "css" ? "スタイルシートまたは style 要素に記述します。共通の表示設定付きで使う場合は「すべてコピー」を選びます。" : "デモのHTMLより後ろ、または defer 付きの外部ファイルに記述します。"}
                </p>}
                <pre className={wrapCode ? "syntax-preview code-wrapped" : "syntax-preview"} aria-label="シンタックスハイライト表示" tabIndex={0}><code>
                  {currentTabCode ? currentTabCode.split("\n").map((line, index) => <span className="code-line" key={index}><span aria-hidden="true" className="line-number">{index + 1}</span><span>{highlighted(line)}</span></span>) : "この例では " + codeLanguage[activeCodeTab] + " を使用しません。"}
                </code></pre>
              </div>
            </div>
            </div>}
            {selectedPart.entry && <EntryNotes entry={selectedPart.entry} />}
            <MethodComparison slug={selectedPart.slug} onOpen={showDetails} />
            <div className="detail-learning-grid">
              {!selectedPart.entry && <div>
                <h2>どんなパーツ？</h2>
                <p>{selectedPart.description}</p>
                <h2>実装で気を付けること</h2>
                <p>{selectedPart.reason}</p>
              </div>}
              {selectedPart.accessibility.length > 0 && <div>
                <h2>アクセシビリティ</h2>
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
                <h2>検索できる言葉</h2>
                <p>{selectedPart.aliases.slice(0, 8).join(" / ")}</p>
                {selectedPart.related.length > 0 && <h2>関連技術</h2>}
                <div className="related-parts">
                  {selectedPart.related.map((slug) => {
                    const part = catalogBySlug.get(slug);
                    return (
                      part && (
                        <button type="button" key={slug} onClick={() => showDetails(slug)}>
                          {part.name}
                          <small>{part.nameJa}</small>
                        </button>
                      )
                    );
                  })}
                </div>
                {usingRecipes.length > 0 && (
                  <>
                    <h2>この技術を使うレシピ</h2>
                    <ul className="using-recipes">
                      {usingRecipes.map((recipe) => (
                        <li key={recipe.slug}><a href={"#parts/" + recipe.slug}>{recipe.nameJa}</a></li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
              </>
            )}
          </div>
        </section>
        <section id="quickstart" className="section soft-section" hidden={detailOpen}>
          <div className="container">
            <SectionTitle title="コピペで試せる実務の基本" text="何を貼るかだけでなく、どこに貼るか、どう動けば正解かも確認できます。" />
            <ul className="learn-list">
              {["git-status-short", "git-diff-working-tree", "beginner-details-faq", "beginner-form-button-type", "beginner-css-state-class", "beginner-js-class-toggle-state"].map(slug => {
                const recipe = catalogBySlug.get(slug);
                return recipe ? <li key={slug}><a href={"#parts/" + slug}><span>{recipe.nameJa}</span><ArrowRightIcon /></a></li> : null;
              })}
            </ul>
          </div>
        </section>
        <section id="learn" className="section" hidden={detailOpen}>
          <div className="container">
            <SectionTitle
              title="まず覚えたいWebパーツ"
              text="まずはよく使う12種類から。名前と使いどころを一緒に覚えられます。"
            />
            <ol className="learn-list">
              {learnPartSlugs.map((slug) => {
                const part = catalogBySlug.get(slug);
                return (
                  part && (
                    <li key={part.slug}>
                      <button type="button" onClick={() => showDetails(part.slug)}>
                        <strong>{part.name}</strong>
                        <small>
                          {part.nameJa} / {part.description}
                        </small>
                        <b aria-hidden="true"><ArrowRightIcon /></b>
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
        <section id="directory" className="section soft-section" hidden={detailOpen} aria-labelledby="directory-title">
          <div className="container">
            <div className="section-heading">
              <h2 id="directory-title">カテゴリ・目的別ガイド</h2>
              <span>IT初心者〜中級者の学習と実務にそのまま使える13分野</span>
            </div>
            <div className="seo-directory-lead">
              <p>「Webパーツの名前がわからない」「JavaScriptがわからない・動かない」ときは、まず学習ガイドやカテゴリ一覧から探せます。</p>
              <a href="/guide" className="seo-action-primary">初心者・実務ガイドを開く →</a>
            </div>
            <ul className="seo-category-grid">
              {seoCategories.map((item) => (
                <li key={item.slug}>
                  <a href={categoryPath(item.slug)}>
                    <strong>{item.topic}</strong>
                    <small>{(categoryCounts[item.topic] ?? 0).toLocaleString("ja-JP")} 件</small>
                    <span>{item.shortNote}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section id="about" className="about-band" hidden={detailOpen}>
          <div className="container">
            <h2>この図鑑について</h2>
            <p>掲載済みの技術とサンプルを、ブラウザ内で検索できます。サイトに生成AIや広告、独自のアクセス解析は組み込んでいません。</p>
            <p>検索条件をURLに反映する場合は # 以降に記録します。お気に入りは登録したときにこのブラウザへ保存されます。サーバー側の標準ログはホスティング事業者の運用に従います。</p>
            <p>サンプルは隔離フレームで開きます。外部リファレンスはリンクを選択すると開きます。</p>
            <p><a href="/policy">運営方針とデータの取り扱い →</a></p>
            <label className="save-preference"><input type="checkbox" checked={searchShortcut} onChange={(event) => {
              const enabled = event.target.checked;
              setSearchShortcut(enabled);
              try { window.localStorage.setItem(SEARCH_SHORTCUT_KEY, enabled ? "on" : "off"); } catch { /* unavailable */ }
            }} /> / キーから検索する</label>
            <label className="save-preference"><input type="checkbox" checked={saveFavorites} onChange={(event) => changeFavoritePersistence(event.target.checked)} /> お気に入りをこの端末に保存する</label>
            <p>オフにしても保存済みデータは削除しません。別の操作で消すことができます。</p>
            <button type="button" className="clear-saved" onClick={() => {
              if (!window.confirm("この端末に保存されたお気に入りもすべて削除しますか？")) return;
              try { window.localStorage.removeItem(FAVORITES_STORAGE_KEY); } catch { /* 端末保存不可 */ }
              setFavorites([]);
            }}>お気に入りをすべて削除</button>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-top">
          <div className="container">
            <a href="#top" onClick={() => setMobileOpen(false)}>
              Webパーツ図鑑
            </a>
            <nav aria-label="フッターナビゲーション">
              <a href="#parts">パーツを探す</a>
              <a href="/guide">初心者・実務ガイド</a>
              <a href="/debug">実務デバッグ練習</a>
              <a href="#learn">はじめての方へ</a>
              <a href="/policy">運営方針</a>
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
    </div>
  );
}
