"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { catalogBySlug, partCatalog } from "../data/catalog-summary";
import { getLegacySample } from "../samples/legacy";
import { createSafePreviewDocument } from "../samples/preview";

const shelves = [
  { label: "基本", slugs: ["accordion", "tabs", "modal", "toggle", "dropdown"] },
  { label: "押したら開く", slugs: ["accordion", "modal", "drawer", "beginner-details-faq"] },
  { label: "切り替え", slugs: ["tabs", "toggle"] },
  { label: "通知", slugs: ["toast", "toggle"] },
  { label: "メニュー", slugs: ["dropdown", "drawer"] },
  { label: "JS不要", slugs: ["beginner-details-faq", "html-details", "html-datalist"] },
] as const;

const coverCount = new Set(shelves.flatMap(({ slugs }) => [...slugs]).filter((slug) => catalogBySlug.has(slug))).size;

type Slug = (typeof shelves)[number]["slugs"][number];
type Summary = (typeof partCatalog)[number];
type PreviewOrigin = "stage" | "try";

function focusControl(target?: HTMLButtonElement | null) {
  if (!target) return;
  target.focus({ preventScroll: true });
  const rect = target.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) target.scrollIntoView({ block: "nearest", behavior: "instant" });
}

function ChevronDown() {
  return (
    <svg className="icon-svg" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg className="icon-svg" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 4l4 4-4 4" />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg className="icon-svg" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

type ShowcaseProps = {
  favorites: readonly string[];
  onFavorite: (slug: string) => void;
  onOpen: (slug: string, target: "detail" | "code") => void;
  onList?: (mode: "all" | "preview" | "plain") => void;
  shelf?: number;
  onShelfChange?: (index: number) => void;
  onPreviewStart?: () => void;
  suspended?: boolean;
};

export { BrandMark } from "./brand-mark";

// The poster is a single button, not an imitation form with nested controls.
function Poster({ slug }: { slug: Slug }) {
  switch (slug) {
    case "accordion":
      return <><b>料金について<span>−</span></b><span>基本プランは月額0円から利用できます。</span></>;
    case "tabs":
      return <><b><strong>概要</strong><span>使い方</span><span>注意点</span></b><span>見出しを選ぶと本文が切り替わります。</span></>;
    case "modal":
      return <><b>保存しますか？</b><span>内容を保存してもよろしいですか？</span><small>閉じる　　保存する</small></>;
    case "toggle":
      return <b>通知を受け取る<span /></b>;
    case "dropdown":
      return <><b>選択してください<ChevronDown /></b><span>デザイン<br />コーディング<br />学習</span></>;
    case "drawer":
      return <><b>絞り込み<span>×</span></b><span>デザイン　　 コード</span></>;
    case "toast":
      return <>✓　保存しました</>;
    case "beginner-details-faq":
      return <><b>見積もりは無料ですか？</b><span>はい。ご依頼の前に費用をご案内します。</span></>;
    case "html-details":
      return <b><span><ChevronRight /> 送料はいくら？</span></b>;
    case "html-datalist":
      return <><b>希望駅</b><span className="zs-paper-row"><span>東京</span><ChevronDown /></span></>;
  }
}

// Paint only this curated cover. The isolated sample keeps its own behavior;
// neither the downloadable document nor the code copied in the reader changes.
const coverPaint = `<style>
  html body{display:grid;grid-template-columns:minmax(0,1fr);align-content:safe center;align-items:center;min-height:100%;height:auto;gap:6px;padding:8px;font:15px/1.55 system-ui,sans-serif;color:#212021}
  body :is(button,summary){min-height:44px;cursor:pointer}
  body :is(button,input,summary):focus-visible{outline:2px solid #212021;outline-offset:2px;box-shadow:0 0 0 4px #e0f454}
  body :is(.accordion, .tabs, details, label, .menu-demo, .drawer, dialog){width:min(100%,370px);justify-self:center;background:white;color:#212021;border:2px solid #212021}
  body .accordion,body .accordion-trigger,body .accordion-panel,body .toast{background:#212021;color:white}
  body .accordion-trigger span{color:#e0f454}
  body .tabs,body dialog{box-shadow:4px 5px #212021;padding:10px 14px}
  body .tabs [role=tab],body .tabs p,body .tabs [role=tab][aria-selected=true],body :is(.demo-menu,.drawer) button{color:#212021}
  body .tabs [role=tab][aria-selected=true]{border-bottom:3px solid #212021}
  body dialog{max-width:calc(100% - 20px);max-height:calc(100% - 16px);border-radius:0}
  body dialog :is(h2,p){margin:0 0 8px}
  body dialog h2{font-size:18px}
  body dialog .modal-close{margin-inline-start:14px;padding-inline:8px;color:#212021;text-decoration:underline}
  body :is(.button,.demo-trigger,.outline-button),body :is(.button,.demo-trigger):hover:not(:disabled){color:white;background:#212021;border:0;border-radius:0;justify-self:center}
  body :is(.menu-demo,.drawer){width:min(100%,250px)}
  body .demo-trigger{width:100%}
  body .demo-menu,body .drawer{padding:2px;margin:0;gap:0;box-shadow:none}
  body :is(.demo-menu,.drawer) button{width:100%;padding-block:0}
  body label,body details{padding:8px 14px}
  body label.switch{display:flex;flex-direction:row-reverse;justify-content:space-between;align-items:center;width:min(100%,276px);border-inline:0;font-size:16px;min-height:60px;cursor:pointer}
  body .switch input{background:#636166;padding:0}
  body .switch input:checked{background:#212021}
  body input[list]{display:block;width:100%;min-height:44px;font-size:16px}
  body summary{line-height:1.5;padding-block:10px;font-weight:700}
  body details p{margin:0 0 6px}
  body .toast{margin:0 auto;padding:8px 16px}
  @media(forced-colors:active){body .switch input{appearance:auto}body .switch input::after{display:none}}
</style>`;

function LiveSample({ part }: { part: Summary }) {
  const [html, setHtml] = useState<string | null>(null);
  const legacy = part.entryKind === "legacy";
  useEffect(() => {
    if (legacy) return;
    let cancelled = false;
    // Load only on activation. These three native HTML examples have no JS or CSS.
    void import("../data/catalog").then(({ catalogBySlug }) => {
      const entry = catalogBySlug.get(part.slug)?.entry;
      if (!cancelled) setHtml(entry?.kind === "sample" && !entry.code.javascript && !entry.code.css ? entry.code.html ?? "" : "");
    }).catch(() => { if (!cancelled) setHtml(""); });
    return () => { cancelled = true; };
  }, [legacy, part.slug]);

  const sample = legacy ? getLegacySample(part) : html;
  if (!sample) return <span role="status">{sample === null ? "見本を読み込んでいます…" : "見本を読み込めませんでした。リセットで再試行できます。"}</span>;
  return (
    <iframe
      title={part.nameJa + "の見本"}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      srcDoc={createSafePreviewDocument(sample + coverPaint, legacy)}
    />
  );
}

function Specimen({
  part, slug, saved, playing, onFavorite, onOpen, onPlay, onStop,
}: Pick<ShowcaseProps, "onFavorite" | "onOpen"> & {
  part: Summary; slug: Slug; saved: boolean; playing: boolean; onPlay: () => void; onStop: () => void;
}) {
  const [revision, setRevision] = useState(0);
  const article = useRef<HTMLElement>(null);
  const returnTo = useRef<PreviewOrigin | null>(null);
  const name = part.nameJa;
  const id = "showcase-" + slug;
  const control = (action: string) => ({
    "data-showcase-slug": slug, "data-showcase-action": action, "data-return-key": id + "-" + action,
  });
  function play(origin: PreviewOrigin) {
    returnTo.current = origin;
    onPlay();
  }
  function open(origin: HTMLButtonElement, target: "detail" | "code") {
    // WebKit doesn't always focus a button clicked with a pointer.
    origin.focus({ preventScroll: true });
    onOpen(slug, target);
  }
  useLayoutEffect(() => {
    if (playing) focusControl(article.current?.querySelector<HTMLButtonElement>('[data-showcase-action="stop"]'));
    else if (returnTo.current) {
      const target = article.current?.querySelector<HTMLButtonElement>('[data-showcase-action="' + returnTo.current + '"]');
      if (document.activeElement === document.body) focusControl(target);
      returnTo.current = null;
    }
  }, [playing]);

  return (
    <article className="zs-card" data-showcase-slug={slug} ref={article} aria-labelledby={id + "-title"}>
      {playing ? (
        <div className="zs-stage zs-active">
          <div className="zs-toolbar">
            <span>{slug === "toast" || slug === "modal" ? "見本・保存なし" : "操作中"}</span>
            <button type="button" {...control("stop")} onClick={onStop} aria-label={name + "の見本を終了"}>終了</button>
            <button type="button" {...control("reset")} onClick={() => setRevision((n) => n + 1)} aria-label={name + "の見本をリセット"}>リセット</button>
          </div>
          <LiveSample key={revision} part={part} />
        </div>
      ) : (
        <button className="zs-stage" type="button" {...control("stage")} onClick={() => play("stage")} aria-label={name + "の見本を試す"}>
          <span className="zs-serial" aria-hidden="true">{slug === "toast" ? "Toast · 通知の見本" : part.name}</span>
          <span aria-hidden="true" className="zs-paper"><Poster slug={slug} /></span>
        </button>
      )}
      <div className="zs-heading">
        <h2 id={id + "-title"}>
          <button type="button" {...control("title")} onClick={(event) => open(event.currentTarget, "detail")}>{name}</button>
        </h2>
        <button type="button" className="zs-star" {...control("favorite")} aria-pressed={saved}
          aria-label={name + "をお気に入りに保存"} onClick={() => onFavorite(slug)}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
            <path d="M12 2.6l2.8 6.1 6.7.7-5 4.6 1.4 6.6-5.9-3.4-5.9 3.4 1.4-6.6-5-4.6 6.7-.7Z" />
          </svg>
        </button>
      </div>
      <p>{part.description}</p>
      <div className="zs-actions">
        {!playing && (
          <button type="button" className="zs-try" {...control("try")} onClick={() => play("try")} aria-label={name + "の動きを試す"}>
            <svg width="9" height="12" viewBox="0 0 9 12" fill="currentColor" aria-hidden="true"><path d="M0 1v10l8-5Z" /></svg>
            動きを試す
          </button>
        )}
        <button type="button" {...control("detail")} onClick={(event) => open(event.currentTarget, "detail")} aria-label={name + "の解説"}>
          <span className="zs-link-text">解説</span>
        </button>
        <button type="button" {...control("code")} onClick={(event) => open(event.currentTarget, "code")} aria-label={name + "のコード"}>
          <span className="zs-link-text">コード</span>
          <ArrowRight />
        </button>
      </div>
    </article>
  );
}

export function Showcase({
  favorites, onFavorite, onOpen, onList, shelf, onShelfChange, suspended, onPreviewStart,
}: ShowcaseProps) {
  const [ownShelf, setOwnShelf] = useState(0);
  const [live, setLive] = useState<{ slug: Slug; shelf: number } | null>(null);
  const index = shelves[shelf ?? ownShelf] ? shelf ?? ownShelf : 0;
  const selected = shelves[index];
  // Closing a reader/list preview must never restart a hidden cover example.
  if (live && (suspended || live.shelf !== index)) setLive(null);
  const examples = selected.slugs.flatMap((slug) => {
    const part = catalogBySlug.get(slug);
    return part && (index !== 5 || !part.javascriptRequired) ? [{ slug, part }] : [];
  });

  return (
    <section className="container" id="zukan-showcase" aria-labelledby="zs-heading">
      <div className="zs-top">
        <h1 id="zs-heading">動きの見本帳</h1>
        <div className="zs-counts">
          <span>表紙の見本 {coverCount}種</span>
          {onList && (
            <button type="button" className="zs-index" onClick={() => { setLive(null); onList("all"); }}>
              <span className="zs-link-text">全記事 {partCatalog.length.toLocaleString("ja-JP")}件</span>
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
      <div className="zs-pick">
        <div className="zs-shelves" role="group" aria-label="動きで選ぶ">
          {shelves.map(({ label }, n) => (
            <button type="button" key={label} aria-pressed={index === n} aria-controls="zs-examples"
              onClick={() => {
                if (index === n) return;
                setOwnShelf(n);
                onShelfChange?.(n);
              }}>
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="zs-browse">
          <a href="#learn" onClick={() => setLive(null)}>はじめての方へ</a>
          <a href="/debug" onClick={() => setLive(null)}>デバッグ練習</a>
          {onList && (
            <button type="button" className="zs-index" onClick={() => { setLive(null); onList("preview"); }}>
              <span className="zs-link-text">見本表示で一覧へ</span>
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
      <span className="zs-status" role="status">{selected.label}の見本を{examples.length}件表示中</span>
      <div id="zs-examples" className="zs-grid" data-count={examples.length}>
        {examples.map(({ slug, part }) => (
          <Specimen key={slug} slug={slug} part={part} saved={favorites.includes(slug)} playing={live?.slug === slug}
            onFavorite={onFavorite} onOpen={onOpen}
            onPlay={() => { onPreviewStart?.(); setLive({ slug, shelf: index }); }}
            onStop={() => setLive(null)} />
        ))}
      </div>
      {index === 5 && onList && (
        <button className="zs-index zs-more" type="button" onClick={() => { setLive(null); onList("plain"); }}>
          <span className="zs-link-text">JS不要の記事をすべて見る</span>
          <ArrowRight />
        </button>
      )}
    </section>
  );
}
