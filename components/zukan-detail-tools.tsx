"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Code } from "../data/schema";

// The iframe stays opaque. Only these built-in demos report a boolean; neither
// the observer nor the guide is included in the standalone/copyable source.
const observed = new Set(["accordion", "toggle", "html-details", "modal", "html-dialog"]);
const observeScript = `<script>
(() => {
  const root = document.querySelector('.accordion-trigger, input[role="switch"], details, dialog');
  if (!root || document.querySelectorAll("details").length > 1) return;
  const field = root.matches("button") ? "aria-expanded" : root.matches("input") ? "checked" : "open";
  const report = () => {
    const value = field === "aria-expanded" ? root.getAttribute(field) === "true" : root[field];
    parent.postMessage({ type: "wpz:detail:state", field, value }, "*");
  };
  if (field === "checked") root.addEventListener("change", report);
  else new MutationObserver(report).observe(root, { attributes: true, attributeFilter: [field] });
  window.addEventListener("message", event => {
    if (event.source === parent && event.data === "wpz:detail:read") report();
  });
  report();
})();
</script>`;

export function withDetailState(slug: string, preview: string) {
  const end = "</body></html>";
  return observed.has(slug) && preview.endsWith(end)
    ? preview.slice(0, -end.length) + observeScript + end
    : preview;
}

type Field = "aria-expanded" | "checked" | "open";

function LiveState({ field }: { field: Field }) {
  const output = useRef<HTMLOutputElement>(null);
  const [value, setValue] = useState<boolean>();
  useEffect(() => {
    const frame = output.current?.closest(".interactive-panel")?.querySelector<HTMLIFrameElement>(".playground-frame");
    if (!frame) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== "null" || !frame.isConnected || !frame.contentWindow || event.source !== frame.contentWindow) return;
      const data = event.data;
      if (data && typeof data === "object" && data.type === "wpz:detail:state" &&
          data.field === field && typeof data.value === "boolean" && Object.keys(data).length === 3) {
        setValue(data.value);
      }
    };
    // An opaque sandbox cannot be addressed by origin. Request only the fixed
    // status, including when the frame was already loaded before this effect.
    const read = () => frame.contentWindow?.postMessage("wpz:detail:read", "*");
    window.addEventListener("message", receive);
    frame.addEventListener("load", read);
    read();
    return () => {
      window.removeEventListener("message", receive);
      frame.removeEventListener("load", read);
    };
  }, [field]);
  const label = field === "checked" ? (value ? "オン" : "オフ") : (value ? "開いています" : "閉じています");
  return <output className="detail-state" ref={output} aria-live="polite" data-on={value}>
    {value === undefined ? "見本の状態を確認中…" : <>
      <strong>{label}</strong>
      <code>{field === "aria-expanded" ? `aria-expanded="${value}"` : `${field} = ${value}`}</code>
    </>}
  </output>;
}

type Language = keyof Code;
type Step = readonly [language: Language, anchor: string, explanation: string];
const languageName = { html: "HTML", css: "CSS", javascript: "JS" };

// Match anchors against the actual source, not the prototype's line numbers.
// If the source changes, a missing anchor cannot jump to an unrelated line.
function Trace({ steps, source, showCode }: {
  steps: readonly Step[];
  source: Partial<Code>;
  showCode?: (language: Language) => void;
}) {
  const group = useRef<HTMLDivElement>(null);
  const jump = (language: Language, index: number, text: string) => {
    showCode?.(language);
    requestAnimationFrame(() => {
      const container = group.current?.closest(showCode ? ".sample-workspace" : ".detail-section");
      const selector = showCode
        ? `#code-panel[aria-labelledby="code-tab-${language}"] .code-line`
        : ".static-example .detail-static-line";
      const line = container?.querySelectorAll<HTMLElement>(selector)[index];
      const content = showCode ? line?.lastElementChild : line;
      if (!line || content?.textContent?.trim() !== text.trim()) return;
      line.classList.add("detail-current-line");
      line.tabIndex = -1;
      line.setAttribute("aria-label", `${index + 1}行目 ${text.trim()}`);
      line.addEventListener("blur", () => {
        line.classList.remove("detail-current-line");
        line.removeAttribute("tabindex");
        line.removeAttribute("aria-label");
      }, { once: true });
      line.focus({ preventScroll: true });
      line.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    });
  };
  const links = steps.map(([language, anchor, label]) => {
    const lines = source[language]?.split("\n") ?? [];
    const index = lines.findIndex(line => line.includes(anchor));
    if (index < 0) return null;
    return <button key={anchor} type="button" data-line={index + 1}
      onClick={() => jump(language, index, lines[index])}>
      <b>{languageName[language]} {index + 1}行</b>
      <span>{label}</span><span aria-hidden="true">↘</span>
    </button>;
  });
  return links.some(Boolean) ? <div className="detail-trace" ref={group}>
    <h2>コードの読み方</h2>{links}
  </div> : null;
}

const guides: Record<string, { hint: string; steps?: Step[] }> = {
  accordion: {
    hint: "「料金について」を押すと、ボタンの状態と回答の表示が一緒に変わります。",
    steps: [
      ["javascript", "trigger.setAttribute('aria-expanded'", "開閉状態をボタンに伝える"],
      ["javascript", "trigger.querySelector('span')", "＋ と − を切り替える"],
      ["javascript", "panel.hidden =", "回答の表示を切り替える"],
    ],
  },
  toggle: { hint: "Tab でスイッチに移り、スペースキーで切り替えてみましょう。実際に通知は送りません。" },
  "html-details": { hint: "見出しを押すと、ブラウザが open 属性を付け外しします。" },
  "html-dialog": { hint: "開いている間は背面を操作できないことを確認して、Esc で閉じてみましょう。" },
  modal: {
    hint: "ダイアログを開いて Esc で閉じ、元のボタンにフォーカスが戻るか確かめます。",
    steps: [
      ["javascript", ".showModal()", "ダイアログを開く"],
      ["javascript", ".close()", "ダイアログを閉じる"],
      ["javascript", "openModal.focus()", "閉じたら元のボタンに戻す"],
    ],
  },
  "beginner-js-id-match": {
    hint: "同じ段落を探すときに、ID の前に # が付くのはどちらか見比べてください。",
    steps: [
      ["javascript", "getElementById('notice')", "ID そのものを渡す"],
      ["javascript", "querySelector('#notice')", "CSS セレクターとして渡す"],
    ],
  },
  "beginner-css-class-match": {
    hint: "1行目だけに線が付く理由を HTML と CSS の両方から確認します。",
    steps: [
      ["html", 'class="notice"', "HTML のクラス名にはドットを付けない"],
      ["css", ".notice {", "クラスを選ぶ CSS にはドットを付ける"],
    ],
  },
  tabs: { hint: "左右の矢印キーで切り替え、選択中のタブと本文が対応するかを確かめましょう。" },
  dropdown: { hint: "候補を選んだときと、何も選ばず Esc で閉じたときのボタンの表示を比べます。" },
};

export function DetailGuide({ slug, editing, html, css, javascript, onShowCode, onShowJS }: {
  slug: string;
  editing: boolean;
  html?: string;
  css?: string;
  javascript: string;
  onShowCode?: (language: Language) => void;
  onShowJS?: () => void;
}) {
  const nativeFaq = slug === "accordion" && !javascript;
  const guide = nativeFaq ? { hint: "見出しを選ぶと、JavaScript なしで回答を開閉できます。" } : guides[slug];
  if (!guide) return null;
  const multiple = nativeFaq && (html?.match(/<details\b/g)?.length ?? 0) > 1;
  const field = slug === "toggle" ? "checked" : slug === "accordion" && !nativeFaq ? "aria-expanded" : "open";
  return <div className="detail-guide" data-basic-accordion={field === "aria-expanded" || undefined}>
    {observed.has(slug) && !multiple && <LiveState key={field} field={field} />}
    <p>{guide.hint}</p>
    {guide.steps && !editing && <Trace steps={guide.steps} source={{ html, css, javascript }} showCode={onShowCode ?? onShowJS} />}
  </div>;
}

function WidthLab({ flex }: { flex: boolean }) {
  const [width, setWidth] = useState(320);
  const [fixed, setFixed] = useState(false);
  const [overflowPx, setOverflowPx] = useState<number | null>(null);
  const parent = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const device = parent.current;
    const plot = device?.parentElement;
    if (!device || !plot) return;
    let active = true;
    const measure = () => {
      if (!active) return;
      // Measure real DOM overflow at CSS pixel size, then scale only the visual illustration.
      const extra = Math.max(0, device.scrollWidth - device.clientWidth);
      const canvas = Math.max(600, device.scrollWidth);
      const ratio = Math.min(1, Math.max(0, (plot.clientWidth - 24) / canvas));
      device.style.transform = `scale(${ratio})`;
      device.style.left = `${(plot.clientWidth - canvas * ratio) / 2}px`;
      setOverflowPx(extra);
    };
    measure();
    const raf = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(plot);
    observer.observe(device);
    if (device.firstElementChild) observer.observe(device.firstElementChild);
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure);
    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [width, fixed, flex]);

  const statusText = overflowPx === null
    ? `親幅 ${width}px　計測中…`
    : overflowPx > 0
      ? `親幅 ${width}px　右に${overflowPx}px はみ出し`
      : `親幅 ${width}px　はみ出しなし`;

  return <section className="detail-lab" aria-label="幅を変えて確認" data-fix={fixed ? "after" : "before"} data-width={width} data-overflow={overflowPx ?? ""}>
    <h2>{flex ? "長いファイル名でボタンが押し出されるとき" : "固定幅が親の幅を超えるとき"}</h2>
    <div className="detail-lab-controls">
      <div role="group" aria-label="親要素の幅">
        {[320, 600].map(size => <button key={size} type="button" aria-pressed={width === size}
          onClick={() => setWidth(size)}>{size}px</button>)}
      </div>
      <div role="group" aria-label="適用するCSS">
        <button type="button" aria-pressed={!fixed} onClick={() => setFixed(false)}>修正前</button>
        <button type="button" aria-pressed={fixed} onClick={() => setFixed(true)}>修正後</button>
      </div>
    </div>
    <div className="detail-lab-plot" aria-hidden="true">
      <div className="detail-lab-parent" ref={parent} style={{ width }}>
        {flex ? <div className="detail-lab-record">
          <span>webparts_design_reference_2026_december_final.pdf</span><b>開く</b>
        </div> : <div className="detail-lab-card"><b>配送について</b><span>送料は全国一律です。</span></div>}
      </div>
    </div>
    <div className="detail-lab-description">
      <output className="detail-lab-result" aria-live="polite">
        <span>{statusText}</span>
        {overflowPx !== null && (
          <span className="detail-lab-status-badge" data-overflow={String(overflowPx)}>
            {overflowPx > 0 ? `+${overflowPx}px` : "0px OK"}
          </span>
        )}
      </output>
      <small>紫の破線は親要素の両端です（縮尺あり）。</small>
      <p>{flex
        ? "空白のない長いファイル名が右の「開く」を押し出します。修正後はファイル名の欄を縮め、文字列を途中で折り返します。"
        : "幅540pxに左右24pxずつの余白が加わり、全体が588pxになります。修正後は余白も幅に含め、親の幅と540pxの小さい方に収めます。"}</p>
    </div>
  </section>;
}

const lessons: Record<string, { note: string; steps: Step[] }> = {
  "js-event-click": {
    note: "この見本では回数を表示します。掲載コードでは data-example を付けたボタンを押すと、コンソールに click と出ます。",
    steps: [
      ["javascript", "[data-example]", "操作を受け取る要素を探す"],
      ["javascript", 'addEventListener("click"', "クリックしたときの処理を登録する"],
      ["javascript", "controller.abort()", "画面を外すときに登録を解除する"],
    ],
  },
  "js-practice-accordion": {
    note: "見本は状態を画面に、掲載コードはコンソールに表示します。クリックだけでなく、キーボードでも開閉してみましょう。",
    steps: [
      ["javascript", 'addEventListener("toggle"', "開閉を検知する"],
      ["javascript", "notice?.open", "開閉後の状態を読む"],
    ],
  },
  "js-practice-modal": {
    note: "Esc で閉じて元のボタンに戻るか試してください。掲載コードの関数を使うには、ボタンと dialog を用意して呼び出します。",
    steps: [
      ["javascript", "if (dialog.open) return", "すでに開いていれば処理を止める"],
      ["javascript", "trigger.isConnected", "ボタンが残っていればフォーカスを戻す"],
    ],
  },
};

// Concept lessons use fixed React examples, never eval/HTML from the snippet.
function ConceptLesson({ slug, snippet }: { slug: string; snippet: string }) {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const lesson = lessons[slug];
  return <section className="detail-concept" aria-label="動作見本">
    <div className="detail-concept-demo">
      {slug === "js-event-click" ? <>
        <button type="button" data-example="" onClick={() => setCount(n => n + 1)}>ボタンを押す</button>
        <output aria-live="polite">{count}回</output>
      </> : slug === "js-practice-accordion" ? <>
        <details onToggle={event => setOpen(event.currentTarget.open)}>
          <summary>注意事項</summary><p>ご予約の変更は前日までにお願いします。</p>
        </details>
        <output aria-live="polite">open = {String(open)}</output>
      </> : <>
        <button type="button" ref={trigger} onClick={() => dialog.current?.showModal()}>案内を開く</button>
        <dialog ref={dialog} aria-label="ご利用案内" onClose={() => trigger.current?.focus()}>
          <h2>ご利用案内</h2><p>閉じると元のボタンに戻ります。</p>
          <button type="button" onClick={() => dialog.current?.close()}>閉じる</button>
        </dialog>
      </>}
    </div>
    <p>{lesson.note}</p>
    <Trace steps={lesson.steps} source={{ javascript: snippet }} />
  </section>;
}

export function DetailLab({ slug, snippet }: { slug: string; snippet?: string }) {
  if (slug === "fix-horizontal-overflow" || slug === "fix-flex-min-width") {
    return <WidthLab flex={slug === "fix-flex-min-width"} />;
  }
  if (snippet && Object.hasOwn(lessons, slug)) return <ConceptLesson slug={slug} snippet={snippet} />;
  return null;
}
