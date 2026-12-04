import type { Code } from "../data/schema.ts";

export const serviceSample: Code = {
  html: `<section class="service-demo" data-service-demo>
  <div class="service-scroll" role="region" aria-label="サービスのご案内" tabindex="0">
    <header data-service-hero>
      <h1>事業の支払いを、ひと目で。</h1>
      <p>請求書と振込予定を整理する、架空の法人向け管理サービスです。</p>
      <button type="button" data-service-open>相談の内容を見る</button>
    </header>
    <nav aria-label="サービスのページ内目次"><a href="#service-compare" data-service-target="compare">コース比較</a><a href="#service-faq" data-service-target="faq">よくある質問</a></nav>
    <section>
      <h2>担当者の確認を一か所に</h2>
      <ol><li>請求書を取引先ごとに整理</li><li>今月の支払い予定を一覧で確認</li><li>社内の担当者へ確認状況を共有</li></ol>
    </section>
    <section id="service-compare" data-service-section="compare" tabindex="-1">
      <h2>利用する窓口を選ぶ</h2>
      <label>確認したい内容
        <select data-service-purpose><option value="daily">日々の経理</option><option value="handover">担当交代</option></select>
      </label>
      <p data-service-description>毎月の一覧を見ながら、未処理の請求書を確認できます。</p>
      <table><caption>確認できる範囲</caption>
        <thead><tr><th scope="col">内容</th><th scope="col">基本</th><th scope="col">チーム</th></tr></thead>
        <tbody><tr><th scope="row">予定の一覧</th><td>対応</td><td>対応</td></tr>
        <tr><th scope="row">確認状況の共有</th><td>対象外</td><td>対応</td></tr></tbody>
      </table>
    </section>
    <section id="service-faq" data-service-section="faq" tabindex="-1">
      <h2>よくある質問</h2>
      <details><summary>ここから振込はできますか？</summary><p>この見本は支払い予定の確認までを扱います。</p></details>
      <details><summary>相談時に用意するものは？</summary><p>普段の承認の流れと、担当者の範囲を確認しておくと相談が進めやすくなります。</p></details>
    </section>
    <footer data-service-footer><strong>ご利用上の注意</strong><p>操作学習用の架空のサービスです。申込受付や金融取引は行いません。</p></footer>
  </div>
  <div class="service-action"><button type="button" data-service-open data-service-fixed hidden>相談の内容を見る</button></div>
  <dialog aria-label="相談の内容"><h2 tabindex="-1">相談の内容</h2><p data-service-modal>帳票や個人情報を入力する欄はありません。</p><button type="button" data-service-close>閉じる</button></dialog>
</section>`,
  css: `
.service-demo { --ink:#1a2d43; --blue:#173c60; --line:#c5d0dc; font:15px/1.65 system-ui,sans-serif; color:var(--ink); background:#f8fafc; border:1px solid var(--line); }
.service-demo [hidden] { display:none !important; }
.service-scroll { block-size:clamp(185px,66dvh,42rem); overflow:auto; scroll-padding-block-start:.7rem; }
.service-demo:has(dialog[open]) .service-scroll { overflow:hidden; }
.service-demo header { background:var(--blue); color:#fff; padding:clamp(1rem,5vw,3.4rem); border-block-end:4px solid #b6ccdb; }
.service-demo h1 { font-size:clamp(1.3rem,4vw,2.35rem); line-height:1.25; margin:0 0 .6rem; }
.service-demo h2 { font-size:1.25rem; line-height:1.35; margin:0 0 .6rem; }
.service-demo p { margin:.4rem 0 .75rem; }
.service-demo nav,.service-scroll>section,.service-demo footer { padding:.8rem clamp(.8rem,4vw,2.3rem); border-block-end:1px solid var(--line); }
.service-demo nav { display:flex; flex-wrap:wrap; gap:.4rem; }
.service-demo nav a { color:var(--blue); display:inline-flex; align-items:center; min-block-size:44px; padding-inline:.4rem; }
.service-demo button,.service-demo select { font:inherit; min-block-size:44px; color:var(--ink); background:#fff; border:1px solid #788a9b; padding:.35rem .65rem; }
.service-demo button { cursor:pointer; }
.service-demo [data-service-fixed] { background:var(--blue); color:white; }
.service-demo button:hover { text-decoration:underline; }
.service-demo :focus-visible { outline:3px solid #ac4b12; outline-offset:2px; }
.service-demo table { border-collapse:collapse; width:100%; }
.service-demo caption { text-align:start; font-weight:700; padding:.3rem 0; }
.service-demo th,.service-demo td { border-block-end:1px solid var(--line); text-align:start; padding:.35rem .3rem; }
.service-demo thead { background:#edf2f6; }
.service-demo summary { min-block-size:44px; padding:.5rem 0; cursor:pointer; }
.service-demo footer { background:#edf2f6; }
.service-action { display:flex; justify-content:flex-end; min-block-size:52px; padding:.2rem .4rem max(.2rem,env(safe-area-inset-bottom)); }
.service-demo dialog { color:var(--ink); border:1px solid var(--blue); max-inline-size:calc(100% - 2rem); max-block-size:calc(100dvh - 2rem); }
.service-demo dialog::backdrop { background:rgb(12 31 52 / .59); }`,
  javascript: `
document.querySelectorAll("[data-service-demo]").forEach((root, index) => {
  if (root.hasAttribute("data-ready")) return;
  const scroll = root.querySelector(".service-scroll");
  const hero = root.querySelector("[data-service-hero]");
  const footer = root.querySelector("[data-service-footer]");
  const fixed = root.querySelector("[data-service-fixed]");
  const choice = root.querySelector("[data-service-purpose]");
  const description = root.querySelector("[data-service-description]");
  const dialog = root.querySelector("dialog");
  const modalText = root.querySelector("[data-service-modal]");
  if (!scroll || !hero || !footer || !fixed || !choice || !description || !dialog || !modalText) return;
  const controller = new AbortController();
  const { signal } = controller;
  let trigger;
  let frame = 0;
  const content = {
    daily: ["毎月の一覧を見ながら、未処理の請求書を確認できます。", "月々の確認方法について相談"],
    handover: ["未処理の項目や社内の確認状況を、新しい担当者へ引き継げます。", "担当者の交代について相談"]
  };

  function updateCTA() {
    const entry = content[choice.value] ?? content.daily;
    description.textContent = entry[0];
    root.querySelectorAll("[data-service-open]").forEach((button) => { button.textContent = entry[1]; });
    modalText.textContent = entry[0] + " この見本で依頼は送信されません。";
  }

  function updateVisibility() {
    frame = 0;
    if (dialog.open) return;
    const bounds = scroll.getBoundingClientRect();
    const shown = hero.getBoundingClientRect().bottom <= bounds.top && footer.getBoundingClientRect().top >= bounds.bottom;
    if (!shown && !fixed.hidden && document.activeElement === fixed) scroll.focus({ preventScroll: true });
    fixed.hidden = !shown;
  }
  function queueVisibility() { if (!frame) frame = requestAnimationFrame(updateVisibility); }

  choice.addEventListener("change", updateCTA, { signal });
  for (const link of root.querySelectorAll("[data-service-target]")) {
    const section = [...root.querySelectorAll("[data-service-section]")].find((item) => item.dataset.serviceSection === link.dataset.serviceTarget);
    if (!section) continue;
    if (index) {
      section.id = "service-" + index + "-" + section.dataset.serviceSection;
      link.setAttribute("href", "#" + section.id);
    }
    link.addEventListener("click", (event) => {
      event.preventDefault();
      section.focus({ preventScroll: true });
      const padding = parseFloat(getComputedStyle(scroll).scrollPaddingBlockStart) || 0;
      const top = scroll.scrollTop + section.getBoundingClientRect().top - scroll.getBoundingClientRect().top - padding;
      scroll.scrollTo({ top, behavior: "instant" });
    }, { signal });
  }
  for (const button of root.querySelectorAll("[data-service-open]")) {
    button.addEventListener("click", () => {
      if (dialog.open || !dialog.showModal) return;
      trigger = button;
      dialog.showModal();
      dialog.querySelector("h2")?.focus({ preventScroll: true });
    }, { signal });
  }
  root.querySelector("[data-service-close]")?.addEventListener("click", () => dialog.close(), { signal });
  dialog.addEventListener("close", () => {
    const focusTarget = trigger?.isConnected && !trigger.hidden ? trigger : scroll;
    focusTarget.focus({ preventScroll: true });
    queueVisibility();
  }, { signal });
  scroll.addEventListener("scroll", queueVisibility, { passive: true, signal });
  window.addEventListener("resize", queueVisibility, { signal });
  const observer = "IntersectionObserver" in window ? new IntersectionObserver(queueVisibility, { root: scroll }) : null;
  observer?.observe(hero);
  observer?.observe(footer);
  root.addEventListener("service:dispose", () => { dialog.close(); controller.abort(); observer?.disconnect(); cancelAnimationFrame(frame); root.removeAttribute("data-ready"); }, { once:true });
  root.setAttribute("data-ready", "");
  updateCTA();
  updateVisibility();
});`,
};
