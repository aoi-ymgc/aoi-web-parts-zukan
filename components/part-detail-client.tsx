"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Code, Entry } from "../data/schema";
import type { Variant } from "../samples/variants";
import { createSafePreviewDocument, createStandaloneDocument } from "../samples/preview";
import { StaticExample } from "./entry-notes";
import { DetailGuide, DetailLab, withDetailState } from "./zukan-detail-tools";
import { codeLanguage, joinCode } from "./code-format";

const FAVORITES_STORAGE_KEY = "web-parts-zukan:favorites";
const FAVORITES_PREFERENCE_KEY = "web-parts-zukan:save-favorites";
const codeTabs = ["html", "css", "javascript"] as const;

function applyVariantCode(variant: Variant, selectedValue?: string): Code {
  const { html = "", css = "", javascript = "" } = variant.code;
  const adjustment = variant.adjustment;
  const value = selectedValue && adjustment?.options.includes(selectedValue) ? selectedValue : undefined;
  return {
    html,
    css: adjustment && value ? css.replace(adjustment.variable + ": " + adjustment.options[0], adjustment.variable + ": " + value) : css,
    javascript,
  };
}

function highlighted(code: string) {
  const tokens = /("[^"\n]*"|'[^'\n]*'|<\/?[\w-]+|\b(?:const|let|return|if|else|function|true|false|class|type)\b)/g;
  return code.split(tokens).map((part, index) => {
    if (index % 2 === 0) return part;
    const color = part.startsWith("<") ? "tag" : /^["']/.test(part) ? "string" : "keyword";
    return <span key={index} className={"syntax-" + color}>{part}</span>;
  });
}

type PartDetailClientProps = {
  slug: string;
  name: string;
  level: string;
  canonicalUrl: string;
  isLegacy: boolean;
  initialCode: Code;
  sampleVariants?: readonly Variant[];
  entry?: Entry;
};

export function PartDetailClient({
  slug,
  name,
  level,
  canonicalUrl,
  isLegacy,
  initialCode,
  sampleVariants,
  entry,
}: PartDetailClientProps) {
  const [saved, setSaved] = useState(false);
  const [savePreference, setSavePreference] = useState(true);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number>(0);

  const [variantIndex, setVariantIndex] = useState(-1);
  const [adjustmentValue, setAdjustmentValue] = useState("");
  const [activeCodeTab, setActiveCodeTab] = useState<"html" | "css" | "javascript">("html");
  const [wrapCode, setWrapCode] = useState(false);
  const [editing, setEditing] = useState(false);
  const [narrowPreview, setNarrowPreview] = useState(false);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [draft, setDraft] = useState<{ key: string; code: Code } | null>(null);
  const [resetBackup, setResetBackup] = useState<{ key: string; tab: keyof Code; value: string } | null>(null);

  useEffect(() => {
    const syncFavorite = () => {
      try {
        const persist = window.localStorage.getItem(FAVORITES_PREFERENCE_KEY) !== "off";
        setSavePreference(persist);
        if (!persist) {
          setSaved(false);
          return;
        }
        const stored: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]");
        setSaved(Array.isArray(stored) && stored.includes(name));
      } catch {
        setSaved(false);
      }
    };
    const frame = window.requestAnimationFrame(syncFavorite);
    const onStorage = (event: StorageEvent) => {
      if (event.key === FAVORITES_STORAGE_KEY || event.key === FAVORITES_PREFERENCE_KEY) syncFavorite();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", onStorage);
    };
  }, [name]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = (message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(""), 2500);
  };

  const toggleFavorite = () => {
    const next = !saved;
    setSaved(next);
    if (!savePreference) return;
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(FAVORITES_STORAGE_KEY) ?? "[]");
      const current = Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string") : [];
      const updated = next ? [...new Set([...current, name])] : current.filter((item) => item !== name);
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* 端末保存不可の環境では画面内のみ更新 */
    }
  };

  const copyText = async (text: string, message: string) => {
    if (!text.trim()) {
      showToast("コピーするコードがありません。");
      return;
    }
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      showToast(message);
    } catch {
      showToast("コピーできませんでした。コードを選択して手動でコピーできます。");
    }
  };

  const selectedVariant = sampleVariants?.[variantIndex];
  const adjustment = selectedVariant?.adjustment;
  const defaultCodeSections = useMemo(
    () => (selectedVariant ? applyVariantCode(selectedVariant, adjustmentValue) : initialCode),
    [selectedVariant, adjustmentValue, initialCode],
  );
  const currentCodeKey = `${slug}:${variantIndex}:${adjustmentValue}`;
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
  const legacySample = isLegacy && !selectedVariant;
  const isStaticEntry = Boolean(entry && entry.kind !== "sample");
  const previewDocument = useMemo(
    () => (!isStaticEntry ? createSafePreviewDocument(joinCode(defaultCodeSections), legacySample) : undefined),
    [isStaticEntry, defaultCodeSections, legacySample],
  );

  const nonEmptyTabs = codeTabs.filter((tab) => initialCode[tab].trim().length > 0);

  return (
    <>
      <div className="detail-actions part-page-actions">
        <span className={`level level-${level}`}>{level}</span>
        <button className="share-link" type="button" aria-pressed={saved} onClick={toggleFavorite}>
          {saved ? "保存済み" : "お気に入りに追加"}
        </button>
        <button
          className="share-link"
          type="button"
          onClick={() => void copyText(canonicalUrl, "リンクをコピーしました")}
        >
          リンクをコピー
        </button>
      </div>

      {sampleVariants && (
        <div className="variant-controls">
          <label htmlFor="sample-variant">サンプル</label>
          <select
            id="sample-variant"
            value={variantIndex}
            onChange={(event) => {
              const nextIndex = Number(event.target.value);
              if (isDraftDirty && !window.confirm("編集中のコピー用下書きは破棄されます。サンプルを切り替えますか？")) return;
              setDraft(null);
              setResetBackup(null);
              setVariantIndex(nextIndex);
              setAdjustmentValue("");
              setEditing(false);
              setActiveCodeTab("html");
            }}
          >
            <option value={-1}>基本例</option>
            {sampleVariants.map((variant, index) => (
              <option value={index} key={variant.label}>{variant.label}</option>
            ))}
          </select>
          {adjustment && (
            <>
              <label htmlFor="sample-adjustment">{adjustment.label}</label>
              <select
                id="sample-adjustment"
                value={adjustmentValue || adjustment.options[0]}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  if (isDraftDirty && !window.confirm("編集中のコピー用下書きは破棄されます。設定を切り替えますか？")) return;
                  setDraft(null);
                  setResetBackup(null);
                  setAdjustmentValue(nextValue);
                  setEditing(false);
                }}
              >
                {adjustment.options.map((value) => <option key={value}>{value}</option>)}
              </select>
            </>
          )}
        </div>
      )}

      <DetailLab slug={slug} snippet={entry?.kind === "concept" ? entry.snippet : undefined} />

      {entry && entry.kind !== "sample" ? (
        <StaticExample entry={entry} onCopy={(code, message) => { void copyText(code, message ?? "コードをコピーしました"); }} />
      ) : (
        <div className="sample-workspace">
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
              key={`${slug}-${previewVersion}`}
              className={narrowPreview ? "playground-frame narrow-preview" : "playground-frame"}
              data-composite={Boolean(entry?.practice) || undefined}
              title={`${name} のライブプレビュー`}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              loading="lazy"
              srcDoc={previewDocument ? withDetailState(slug, previewDocument) : undefined}
            />
            <DetailGuide
              key={`${slug}:${previewVersion}:${variantIndex}`}
              slug={slug}
              javascript={defaultCodeSections.javascript}
              onShowJS={() => setActiveCodeTab("javascript")}
              onShowCode={setActiveCodeTab}
              html={defaultCodeSections.html}
              css={defaultCodeSections.css}
              editing={editing}
            />
            {entry?.kind === "sample" && (
              <p className="expected-result"><strong>確認できること</strong> {entry.expected}</p>
            )}
          </div>

          <div className="code-preview">
            <p className="sample-copy-note">コピー用下書きを編集できます。見本は元のサンプルのまま動作します（フォーム内や複数配置時はボタンの種類とIDをご確認ください）。</p>
            <div className="code-toolbar">
              <span>{name} のサンプルコード</span>
              <div>
                <button type="button" aria-pressed={editing} onClick={() => setEditing((open) => !open)}>
                  {editing ? "下書き編集を閉じる" : isDraftDirty ? "コピー用下書きを再開" : "コピー用下書きを編集"}
                </button>
                <button
                  type="button"
                  className="code-copy-primary"
                  onClick={() => void copyText(createStandaloneDocument(joinCode(activeCode), legacySample), "すべてのコードをコピーしました")}
                >
                  すべてコピー
                </button>
              </div>
            </div>
            <div className="code-tabs" role="tablist" aria-label="コードの種類">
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
                    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                    event.preventDefault();
                    const nextIndex = event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? codeTabs.length - 1
                        : (index + (event.key === "ArrowRight" ? 1 : codeTabs.length - 1)) % codeTabs.length;
                    const nextTab = codeTabs[nextIndex];
                    setActiveCodeTab(nextTab);
                    window.requestAnimationFrame(() =>
                      document.querySelector<HTMLButtonElement>(`#code-tab-${nextTab}`)?.focus(),
                    );
                  }}
                >
                  {codeLanguage[tab]}
                </button>
              ))}
            </div>
            <div className="code-tab-actions">
              <button
                type="button"
                className="code-copy-primary"
                disabled={!hasCurrentTabCode}
                onClick={() => void copyText(currentTabCode, `${codeLanguage[activeCodeTab]}をコピーしました`)}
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
                    showToast(`${codeLanguage[activeCodeTab]}の下書きを初期コードへ戻しました`);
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
            <div id="code-panel" role="tabpanel" aria-labelledby={`code-tab-${activeCodeTab}`}>
              {editing ? (
                <>
                  <label className="code-editor-label" htmlFor="code-editor">
                    {codeLanguage[activeCodeTab]}のコピー用下書き。見本は元のサンプルのままです（ページを離れると消去されます）。
                  </label>
                  <textarea
                    id="code-editor"
                    className="code-editor"
                    value={currentTabCode}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setResetBackup(null);
                      setDraft((current) => {
                        const base = current?.key === currentCodeKey ? current.code : defaultCodeSections;
                        return { key: currentCodeKey, code: { ...base, [activeCodeTab]: nextValue } };
                      });
                    }}
                    spellCheck={false}
                    wrap="off"
                  />
                </>
              ) : (
                <p className="code-editor-label">
                  {isDraftDirty
                    ? "コピー用下書きを保持中です（見本は元のサンプルのままです）。再編集またはコピーに使えます。"
                    : activeCodeTab === "html"
                      ? "HTMLファイルの body に記述します。"
                      : activeCodeTab === "css"
                        ? "スタイルシートまたは style 要素に記述します。共通の表示設定付きで使う場合は「すべてコピー」を選びます。"
                        : "デモのHTMLより後ろ、または defer 付きの外部ファイルに記述します。"}
                </p>
              )}
              <pre className={wrapCode ? "syntax-preview code-wrapped" : "syntax-preview"} aria-label="シンタックスハイライト表示" tabIndex={0}>
                <code>
                  {currentTabCode
                    ? currentTabCode.split("\n").map((line, index) => (
                        <span className="code-line" key={index}>
                          <span aria-hidden="true" className="line-number">{index + 1}</span>
                          <span>{highlighted(line)}</span>
                        </span>
                      ))
                    : "この例では " + codeLanguage[activeCodeTab] + " を使用しません。"}
                </code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {!isStaticEntry && nonEmptyTabs.length > 1 && (
        <details className="seo-all-code">
          <summary>HTML・CSS・JavaScriptのコードを一覧で読む（{nonEmptyTabs.map((tab) => codeLanguage[tab]).join(" / ")}）</summary>
          <div className="seo-all-code-grid">
            {nonEmptyTabs.map((tab) => (
              <div key={tab} className="seo-all-code-block">
                <h3>{codeLanguage[tab]}</h3>
                <pre tabIndex={0} aria-label={`${codeLanguage[tab]}のソースコード`}><code>{initialCode[tab]}</code></pre>
              </div>
            ))}
          </div>
        </details>
      )}

      {toast && (
        <div className="toast-notice" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
