import type { Code } from "../data/schema.ts";

const styles = [
  { id: "quiet", label: "静かな余白", palette: "生成り・墨色", detail: "陶器や工芸品の質感に目を向けてもらうため、余白を広く取り、見出しと商品名を少数に絞ります。" },
  { id: "clear", label: "明快な案内", palette: "淡い青・紺色", detail: "企業サイトの申込条件や、利用開始までの手順を見比べやすくします。" },
  { id: "warm", label: "温かな紹介", palette: "淡い橙・栗色", detail: "店舗や地域サービスの案内で、親しみやすい配色と短いメッセージを使います。" },
];
const chapters = [
  { id: "quiet", label: "街を歩く", palette: "", detail: "駅前から旧道に入り、徒歩で巡れる範囲を案内します。案内板を目印に進みます。" },
  { id: "clear", label: "水辺を巡る", palette: "", detail: "川沿いを進みます。途中のベンチでは休憩や持参した飲み物を楽しめます。" },
  { id: "warm", label: "丘から眺める", palette: "", detail: "遊歩道の傾斜が大きくなります。歩きやすい靴で来て、日没前に戻ってください。" },
];

function studyMarkup(isGuide: boolean) {
  const items = isGuide ? chapters : styles;
  const navigation = (label: string, classes: string) => `
  <nav class="${classes}" aria-label="${label}">
    ${items.map(({ id, label }) => `<button type="button" data-target="${id}">${label}</button>`).join("\n    ")}
  </nav>`;
  return `<section class="style-study ${isGuide ? "walking-guide" : ""}" data-style-study data-theme="quiet">
  <div class="study-scroll" data-scroll-root tabindex="0" role="region" aria-label="${isGuide ? "散策ガイド本文" : "制作プラン本文"}">
    <header class="study-hero" data-hero>
      <h1>${isGuide ? "川辺から丘へ" : "サイトの印象を選ぶ"}</h1>
      <p>${isGuide ? "三つの区間で歩く、架空の半日コース。" : "三つの制作プランを見比べて、詳しい内容を確認できます。"}</p>
      ${isGuide ? "" : `<div class="study-cards">
        ${items.map(({ id, label, palette }) => `<button type="button" data-pick="${id}" data-active="false" aria-pressed="false"><strong>${label}</strong><span>${palette}</span></button>`).join("\n        ")}
      </div>`}
      <button type="button" class="study-cta" data-cta hidden></button>
    </header>
    ${navigation("上部のページ内ナビゲーション", "study-top")}
    <div class="study-grid">
      <div class="study-content">
        ${items.map(({ id, label, detail }) => `<section data-section="${id}" tabindex="-1">
          <h2>${label}</h2><p>${detail}</p>
        </section>`).join("\n        ")}
        ${isGuide ? "" : `<section class="study-extra" aria-label="進め方と注意事項">
          <h2>制作の進め方</h2>
          <div role="tablist" aria-label="制作方法">
            <button type="button" role="tab" data-tab="brief" aria-selected="true">打ち合わせ</button>
            <button type="button" role="tab" data-tab="draft" aria-selected="false" tabindex="-1">初稿の確認</button>
          </div>
          <div role="tabpanel" data-panel="brief" tabindex="0">目的、公開日、必要な機能を整理します。</div>
          <div role="tabpanel" data-panel="draft" tabindex="0" hidden>文字サイズ、画像、操作方法を実機で確認します。</div>
          <details><summary>ご相談の前に確認すること</summary><p>文章と写真の使用許諾を確認し、公開できる情報を用意してください。</p></details>
        </section>`}
      </div>
      ${navigation("右側のページ内ナビゲーション", "study-side")}
    </div>
    <footer data-footer>体験用の見本です。実際の受付や送信は行いません。</footer>
  </div>
  <div class="study-action"><button type="button" class="study-cta" data-cta data-floating hidden></button></div>
  <dialog aria-label="詳細の案内">
    <div>
      <h2 data-modal-title tabindex="-1">詳細の案内</h2>
      <p>この見本では資料の請求や予約は行いません。</p>
      <button type="button" data-close>閉じる</button>
    </div>
  </dialog>
  <details class="study-inspector">
    <summary>状態の確認</summary>
    <dl><dt>カード</dt><dd data-read="selected"></dd><dt>表示中</dt><dd data-read="section"></dd>
      <dt>テーマ</dt><dd data-read="currentStyle"></dd><dt>タブ</dt><dd data-read="tab"></dd>
      <dt>CTA</dt><dd data-read="cta"></dd><dt>モーダル</dt><dd data-read="modal"></dd><dt>注意事項</dt><dd data-read="notice"></dd></dl>
  </details>
</section>`;
}

const css = `
.style-study { --ink:#282d24; --paper:#f5f1e8; --accent:#3b552c; --surface:#fffdf8; --border:#a8ac9e;
  color:var(--ink); background:var(--paper); border:1px solid var(--border); font:15px/1.7 system-ui,sans-serif;
  transition:background-color 240ms ease,color 240ms ease; }
.style-study[data-theme="clear"] { --ink:#192f46; --paper:#e8f0f9; --accent:#254b70; --surface:#f8fbff; --border:#96aabb; }
.style-study[data-theme="warm"] { --ink:#4c2b1d; --paper:#f9ece1; --accent:#803e24; --surface:#fff8f2; --border:#bba293; }
.style-study.walking-guide { --surface:#f8f9ef; }
.style-study [hidden] { display:none !important; }
.style-study button,.style-study summary { font:inherit; color:inherit; cursor:pointer; }
.style-study button { min-block-size:44px; border:1px solid var(--border); background:var(--surface); padding:.35rem .7rem; }
.style-study :focus-visible { outline:3px solid var(--accent); outline-offset:2px; }
.study-scroll { overflow:auto; block-size:clamp(175px, 57dvh, 40rem); scroll-padding-block-start:var(--top-size, 55px); }
.style-study[data-modal="open"] .study-scroll { overflow:hidden; }
.study-hero { padding:clamp(1.2rem,5vw,3.6rem); }
.style-study[data-ready] .study-hero { animation:study-arrive 300ms ease-out both; }
@keyframes study-arrive { from { opacity:0; transform:translateY(6px); } }
.style-study h1,.style-study h2,.style-study p { margin:0 0 .7rem; }
.style-study h1 { font:700 clamp(1.35rem,4vw,2.65rem)/1.25 ui-serif,"Yu Mincho",serif; }
.style-study h2 { font-size:1.28rem; line-height:1.4; }
.study-cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(8.5rem,100%),1fr)); gap:.6rem; margin-top:1rem; }
.study-cards button { text-align:start; border-block-start:3px solid var(--border); padding:.75rem; transition:background-color 180ms ease,border-color 180ms ease; }
.study-cards span { display:block; font-size:.83rem; }
.study-cards [data-active="true"] { border-color:var(--accent); background:var(--paper); }
.study-cards [data-active="true"] strong::after { content:" ✓"; }
.study-top { display:flex; gap:.3rem; flex-wrap:wrap; position:sticky; inset-block-start:0; z-index:1; background:var(--surface); border-block:1px solid var(--border); padding:.2rem .35rem; }
.study-top button,.study-side button { text-align:start; border:0; background:transparent; }
.study-top [aria-current],.study-side [aria-current] { font-weight:700; text-decoration:underline; text-underline-offset:.26em; color:var(--accent); }
.study-grid { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:1rem; padding-inline:clamp(.75rem,4vw,2.4rem); }
.study-side { position:sticky; inset-block-start:calc(var(--top-size,55px) + 8px); align-self:start; border-inline-start:1px solid var(--border); }
.study-side button { display:block; }
.study-content [data-section],.study-extra { min-block-size:12rem; border-block-end:1px solid var(--border); padding:1.2rem .25rem; scroll-margin-block-start:.35rem; }
.study-content [data-section]:nth-child(2) { min-block-size:16rem; }
.study-content [data-section]:last-of-type { min-block-size:max(12rem,calc(57dvh - var(--top-size,55px))); }
.study-content [data-in-view] h2 { animation:study-arrive 220ms ease-out; }
.study-extra [role="tab"][aria-selected="true"] { border-block-end:3px solid var(--accent); font-weight:700; }
.study-extra [role="tablist"] { display:flex; flex-wrap:wrap; gap:.35rem; }
.study-extra [role="tabpanel"] { padding:.75rem 0; }
.study-extra details { border-block-start:1px solid var(--border); }
.study-extra summary { min-block-size:44px; padding-block:.65rem; list-style:none; }
.study-extra summary::-webkit-details-marker { display:none; }
.study-extra summary::before { content:"+"; display:inline-block; inline-size:1.3em; }
.study-extra [open]>summary::before { content:"−"; }
.study-action { display:grid; align-items:center; min-block-size:52px; padding:.2rem .5rem max(.2rem,env(safe-area-inset-bottom)); border-block-start:1px solid var(--border); }
.style-study .study-cta { justify-self:end; color:white; background:var(--accent); border:0; padding-inline:.8rem; font-weight:700; }
.study-hero .study-cta { margin-top:.75rem; }
.study-cta [aria-hidden] { display:inline-block; margin-inline-start:.4em; transition:transform 180ms ease; }
.study-cta:focus-visible [aria-hidden] { transform:translateX(.2rem); }
@media (hover:hover) { .study-cards button:hover { border-color:var(--accent); background:var(--paper); }
  .study-cta:hover [aria-hidden] { transform:translateX(.2rem); }
  .study-extra summary:hover::before { color:#a33114; } }
.study-scroll footer { padding:1rem; font-size:.88rem; }
.style-study dialog { max-inline-size:min(26rem,calc(100% - 2rem)); max-block-size:calc(100dvh - 2rem);
  color:var(--ink); border:1px solid var(--accent); background:var(--surface); padding:1rem; }
.style-study dialog::backdrop { background:rgb(18 27 31 / .6); }
.study-inspector { margin:.25rem .6rem; font-size:.84rem; }
.study-inspector summary { min-block-size:32px; padding:.25rem 0; }
.study-inspector dl { display:grid; grid-template-columns:auto 1fr; column-gap:1rem; margin:0 0 .5rem; }
.study-inspector dd { margin:0; }
@media(max-width:520px) { .study-grid { grid-template-columns:minmax(0,1fr); }
  .study-hero { padding:1rem .75rem; }
  .study-cards { grid-template-columns:repeat(3,minmax(0,1fr)); gap:.25rem; }
  .study-cards button { padding:.4rem; font-size:.82rem; overflow-wrap:anywhere; }
  .study-cards span { font-size:.73rem; }
  .study-side { display:none; }
  .study-top button { font-size:.84rem; padding-inline:.45rem; } }
@media(max-height:420px) { .study-hero { padding-block:1rem; } }
@media(prefers-reduced-motion:reduce) { .style-study,.style-study * { animation:none !important; transition:none !important; } }
`;

const javascript = `
(() => {
  function init() {
    document.querySelectorAll("[data-style-study]").forEach((root, instance) => {
      if (root.hasAttribute("data-ready")) return;
      const scrollRoot = root.querySelector("[data-scroll-root]");
      const top = root.querySelector(".study-top");
      const hero = root.querySelector("[data-hero]");
      const footer = root.querySelector("[data-footer]");
      const dialog = root.querySelector("dialog");
      const sections = [...root.querySelectorAll("[data-section]")];
      if (!scrollRoot || !top || !hero || !footer || !dialog || !sections.length) return;
      const cards = [...root.querySelectorAll("[data-pick]")];
      const navigation = [...root.querySelectorAll("[data-target]")];
      const tabs = [...root.querySelectorAll("[data-tab]")];
      const panels = [...root.querySelectorAll("[data-panel]")];
      const notice = root.querySelector(".study-extra details");
      const ctas = [...root.querySelectorAll("[data-cta]")];
      const title = root.querySelector("[data-modal-title]");
      const readouts = [...root.querySelectorAll("[data-read]")];
      const controller = new AbortController();
      const { signal } = controller;
      const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
      let frame = 0;
      let settleTimer = 0;
      let pending = null;
      let modalTrigger = null;
      let observer;
      let resize;
      let topSize = 0;
      const state = {
        selected: null, section: null, currentStyle: sections[0].dataset.section,
        tab: tabs[0]?.dataset.tab ?? null, cta: "hidden", modal: "closed", notice: "closed"
      };
      const sectionFor = (key) => sections.find((section) => section.dataset.section === key);
      const labelFor = (key) => sectionFor(key)?.querySelector("h2")?.textContent ?? key ?? "なし";
      const visible = (element) => {
        const bounds = scrollRoot.getBoundingClientRect();
        const rect = element.getBoundingClientRect();
        return rect.bottom > bounds.top + 1 && rect.top < bounds.bottom - 1;
      };

      function updateNavigation() {
        for (const button of navigation) {
          if (button.dataset.target === state.currentStyle) button.setAttribute("aria-current", "location");
          else button.removeAttribute("aria-current");
        }
      }

      function updateTheme() {
        root.dataset.theme = state.currentStyle;
      }

      function updateCTA() {
        const hasContext = Boolean(state.selected || state.section);
        const canFloat = hasContext && !visible(hero) && !visible(footer);
        state.cta = canFloat ? "floating" : hasContext && visible(hero) ? "inline" : "hidden";
        for (const button of ctas) {
          const shown = button.hasAttribute("data-floating") ? canFloat : hasContext && !canFloat && !visible(footer);
          if (button.hidden !== !shown) {
            if (!shown && document.activeElement === button) scrollRoot.focus({ preventScroll: true });
            button.hidden = !shown;
          }
          const label = labelFor(state.currentStyle) + "の詳細を見る";
          if (button.dataset.label !== label) {
            const arrow = document.createElement("span");
            arrow.setAttribute("aria-hidden", "true");
            arrow.textContent = "→";
            button.replaceChildren(label, arrow);
            button.dataset.label = label;
          }
        }
      }

      function render() {
        readouts.forEach((item) => {
          const key = item.dataset.read;
          const value = state[key];
          const labels = { floating: "追従表示", inline: "本文に表示", hidden: "非表示", open: "開", closed: "閉" };
          item.textContent = key === "tab" ? tabs.find((tab) => tab.dataset.tab === value)?.textContent ?? "なし"
            : key === "selected" || key === "section" || key === "currentStyle" ? labelFor(value)
            : labels[value] ?? value ?? "なし";
        });
      }

      function updateCurrentStyle(key) {
        if (!sectionFor(key)) return;
        state.currentStyle = key;
        for (const card of cards) {
          const active = String(card.dataset.pick === state.selected);
          card.dataset.active = active;
          card.setAttribute("aria-pressed", active);
        }
        updateNavigation();
        updateTheme();
        updateCTA();
        render();
      }

      function updateSection() {
        frame = 0;
        const bounds = scrollRoot.getBoundingClientRect();
        if (top.offsetHeight !== topSize) {
          topSize = top.offsetHeight;
          scrollRoot.style.setProperty("--top-size", topSize + "px");
        }
        const line = bounds.top + topSize + 20;
        const previous = sectionFor(state.section);
        const candidate = sections.filter((section) => section.getBoundingClientRect().top <= line).at(-1);
        const nearBoundary = previous && candidate && candidate !== previous &&
          Math.abs((sections.indexOf(candidate) > sections.indexOf(previous) ? candidate : previous).getBoundingClientRect().top - line) < 10;
        state.section = (nearBoundary ? previous : candidate)?.dataset.section ?? null;
        updateCurrentStyle(pending ?? state.section ?? state.selected ?? sections[0].dataset.section);
      }

      function markScroll() {
        if (!frame) frame = requestAnimationFrame(updateSection);
        if (pending) {
          clearTimeout(settleTimer);
          settleTimer = setTimeout(() => { pending = null; markScroll(); }, 160);
        }
      }

      function jump(key, selection) {
        const target = sectionFor(key);
        if (!target) return;
        if (selection) state.selected = key;
        pending = key;
        updateCurrentStyle(key);
        target.focus({ preventScroll: true });
        const margin = parseFloat(getComputedStyle(target).scrollMarginBlockStart) || 0;
        const offset = target.getBoundingClientRect().top - scrollRoot.getBoundingClientRect().top;
        const topPosition = scrollRoot.scrollTop + offset - top.offsetHeight - margin;
        scrollRoot.scrollTo({ top: topPosition, behavior: reducedMotion.matches ? "instant" : "smooth" });
        markScroll();
      }

      function openModal(button) {
        if (dialog.open || typeof dialog.showModal !== "function") return;
        modalTrigger = button;
        if (title) title.textContent = labelFor(state.currentStyle) + "の詳細";
        dialog.showModal();
        title?.focus({ preventScroll: true });
        root.dataset.modal = state.modal = "open";
        render();
      }

      function closeModal() {
        if (dialog.open) dialog.close();
      }

      function switchTab(key, focus = false) {
        if (!panels.some((panel) => panel.dataset.panel === key)) return;
        state.tab = key;
        for (const tab of tabs) {
          const active = tab.dataset.tab === key;
          tab.tabIndex = active ? 0 : -1;
          tab.setAttribute("aria-selected", String(active));
          if (active && focus) tab.focus();
        }
        panels.forEach((panel) => { panel.hidden = panel.dataset.panel !== key; });
        render();
      }

      function toggleAccordion() {
        state.notice = notice?.open ? "open" : "closed";
        render();
      }

      function bindEvents() {
        cards.forEach((button) => button.addEventListener("click", () => jump(button.dataset.pick, true), { signal }));
        navigation.forEach((button) => button.addEventListener("click", () => jump(button.dataset.target, false), { signal }));
        ctas.forEach((button) => button.addEventListener("click", () => openModal(button), { signal }));
        root.querySelector("[data-close]")?.addEventListener("click", closeModal, { signal });
        dialog.addEventListener("close", () => {
          root.dataset.modal = state.modal = "closed";
          if (modalTrigger?.isConnected && !modalTrigger.hidden) modalTrigger.focus({ preventScroll: true });
          else scrollRoot.focus({ preventScroll: true });
          render();
        }, { signal });
        tabs.forEach((tab, index) => {
          const panel = panels.find((item) => item.dataset.panel === tab.dataset.tab);
          if (!panel) return;
          tab.id = "study-tab-" + instance + "-" + index;
          panel.id = "study-panel-" + instance + "-" + index;
          tab.setAttribute("aria-controls", panel.id);
          panel.setAttribute("aria-labelledby", tab.id);
          tab.addEventListener("click", () => switchTab(tab.dataset.tab), { signal });
          tab.addEventListener("keydown", (event) => {
            const destinations = { ArrowLeft: (index - 1 + tabs.length) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
            if (!Object.hasOwn(destinations, event.key)) return;
            event.preventDefault();
            switchTab(tabs[destinations[event.key]].dataset.tab, true);
          }, { signal });
        });
        notice?.addEventListener("toggle", toggleAccordion, { signal });
        scrollRoot.addEventListener("scroll", markScroll, { passive: true, signal });
        const interrupt = () => { pending = null; clearTimeout(settleTimer); markScroll(); };
        scrollRoot.addEventListener("wheel", interrupt, { passive: true, signal });
        scrollRoot.addEventListener("touchstart", interrupt, { passive: true, signal });
        scrollRoot.addEventListener("keydown", (event) => {
          if (["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) && !event.defaultPrevented) interrupt();
        }, { signal });
        window.addEventListener("resize", markScroll, { signal });
      }

      function resetState() {
        state.selected = state.section = null;
        pending = null;
        if (notice) notice.open = false;
        toggleAccordion();
        if (tabs[0]) switchTab(tabs[0].dataset.tab);
        updateCurrentStyle(sections[0].dataset.section);
      }

      bindEvents();
      resetState();
      root.setAttribute("data-ready", "");
      if ("IntersectionObserver" in window) {
        observer = new IntersectionObserver((entries) => {
          for (const { target, isIntersecting } of entries) {
            if (isIntersecting && target.hasAttribute("data-section")) target.setAttribute("data-in-view", "");
          }
          markScroll();
        }, { root: scrollRoot, rootMargin: "0px", threshold: [0, .25] });
        [...sections, hero, footer].forEach((element) => observer.observe(element));
      }
      if ("ResizeObserver" in window) {
        resize = new ResizeObserver(markScroll);
        resize.observe(top);
      }
      markScroll();
      root.addEventListener("study:dispose", () => {
        closeModal();
        controller.abort();
        observer?.disconnect();
        resize?.disconnect();
        cancelAnimationFrame(frame);
        clearTimeout(settleTimer);
        root.removeAttribute("data-ready");
      }, { once: true });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();`;

export const styleSelectionSample: Code = { html: studyMarkup(false), css, javascript };
export const scrollLinkedSample: Code = { html: studyMarkup(true), css, javascript };
