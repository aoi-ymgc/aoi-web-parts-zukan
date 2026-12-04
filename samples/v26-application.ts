import type { Code } from "../data/schema.ts";

export const applicationSample: Code = {
  html: `<form class="application-demo" data-application novalidate>
  <h1>見学の申し込み</h1>
  <p>練習用の画面です。架空の情報で入力から確認までを試せます。</p>
  <ol aria-label="申し込みの手順"><li aria-current="step">入力</li><li>確認</li><li>完了</li></ol>
  <section data-stage="input">
    <h2 tabindex="-1">入力内容</h2>
    <label>利用の区分
      <select name="kind"><option value="personal">個人</option><option value="group">団体</option></select>
    </label>
    <label data-group hidden>団体名<input name="group" disabled maxlength="80"></label><p data-error-for="group" hidden></p>
    <label>連絡先メール<input name="email" type="email" required maxlength="120" autocomplete="off"></label><p data-error-for="email" hidden></p>
    <button type="button" data-next>入力内容を確認する</button>
  </section>
  <section data-stage="review" hidden>
    <h2 tabindex="-1">入力内容を確認</h2>
    <dl><dt>利用の区分</dt><dd data-value="kind"></dd><dt>団体名</dt><dd data-value="group"></dd><dt>連絡先メール</dt><dd data-value="email"></dd></dl>
    <button type="button" data-back>入力に戻る</button>
    <button type="button" data-next>練習を完了する</button>
  </section>
  <section data-stage="done" hidden>
    <h2 tabindex="-1">練習が完了しました</h2>
    <p>データは送信・保存されていません。</p>
    <button type="reset">最初から試す</button>
  </section>
</form>`,
  css: `
.application-demo { --ink:#30283a; --accent:#513163; --line:#b9adbf; background:#fbf8fb; border:1px solid var(--line);
  color:var(--ink); font:15px/1.6 system-ui,sans-serif; padding:clamp(.75rem,4vw,2.15rem); }
.application-demo [hidden] { display:none !important; }
.application-demo h1,.application-demo h2 { margin:0 0 .4rem; line-height:1.3; }
.application-demo h1 { font-size:clamp(1.3rem,4vw,1.95rem); }
.application-demo h2 { font-size:1.15rem; }
.application-demo p { margin:.25rem 0 .75rem; }
.application-demo ol { display:flex; flex-wrap:wrap; gap:.5rem 1.4rem; margin:.8rem 0; padding-inline-start:1.5rem; border-block-end:1px solid var(--line); padding-block-end:.5rem; }
.application-demo [aria-current="step"] { color:var(--accent); font-weight:700; text-decoration:underline; text-underline-offset:.25em; }
.application-demo label { display:grid; max-inline-size:30rem; margin-block:.5rem; gap:.25rem; font-weight:650; }
.application-demo input,.application-demo select,.application-demo button { font:inherit; min-block-size:44px; border:1px solid #877992; padding:.4rem .65rem; color:var(--ink); background:#fff; }
.application-demo button { margin-block:.35rem; cursor:pointer; }
.application-demo button[data-next] { background:var(--accent); color:#fff; }
.application-demo button:hover { text-decoration:underline; }
.application-demo :focus-visible { outline:3px solid var(--accent); outline-offset:2px; }
.application-demo [aria-invalid="true"] { border:2px solid #951d39; }
.application-demo [data-error-for] { color:#861b36; margin-block:-.15rem .4rem; }
.application-demo dl { display:grid; grid-template-columns:minmax(5.5rem,auto) minmax(0,1fr); gap:.45rem .75rem; max-inline-size:30rem; }
.application-demo dd { margin:0; overflow-wrap:anywhere; }`,
  javascript: `
document.querySelectorAll("[data-application]").forEach((form, index) => {
  if (form.hasAttribute("data-ready")) return;
  const kind = form.elements.namedItem("kind");
  const group = form.elements.namedItem("group");
  const email = form.elements.namedItem("email");
  const groupLabel = form.querySelector("[data-group]");
  if (!kind || !group || !email || !groupLabel) return;
  const steps = [...form.querySelectorAll("ol li")];
  const sections = [...form.querySelectorAll("[data-stage]")];
  const values = [...form.querySelectorAll("[data-value]")];
  const controller = new AbortController();
  const { signal } = controller;
  const state = { step: 0, kind: "personal", group: "", email: "", errors: {} };
  const errors = { group: form.querySelector('[data-error-for="group"]'), email: form.querySelector('[data-error-for="email"]') };
  for (const [name, control] of Object.entries({ group, email })) {
    const message = errors[name];
    if (!message) continue;
    message.id = "application-error-" + index + "-" + name;
    control.setAttribute("aria-describedby", message.id);
  }
  email.placeholder = "sample@example.com";

  function readInputs() {
    state.kind = kind.value;
    state.group = group.value.trim();
    state.email = email.value.trim();
    group.disabled = state.kind !== "group";
    group.required = !group.disabled;
    groupLabel.hidden = group.disabled;
    if (group.disabled) delete state.errors.group;
  }

  function showErrors() {
    for (const [name, control] of Object.entries({ group, email })) {
      const text = state.errors[name] ?? "";
      if (errors[name]) {
        errors[name].hidden = !text;
        errors[name].textContent = text;
      }
      if (text) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    }
  }

  function render(focus = true) {
    for (const [index, item] of sections.entries()) item.hidden = index !== state.step;
    for (const [index, item] of steps.entries()) {
      if (index === state.step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    }
    if (focus) sections[state.step]?.querySelector("h2")?.focus();
  }

  function resetState() {
    Object.assign(state, { step: 0, kind: "personal", group: "", email: "", errors: {} });
    kind.value = "personal";
    group.value = "";
    email.value = "";
    readInputs();
    showErrors();
    render();
  }

  kind.addEventListener("change", () => { readInputs(); showErrors(); }, { signal });
  form.addEventListener("input", (event) => {
    readInputs();
    delete state.errors[event.target.name];
    showErrors();
  }, { signal });
  function advance() {
    if (state.step === 1) {
      state.step = 2;
      group.value = email.value = state.group = state.email = "";
      values.forEach((item) => { item.textContent = ""; });
      render();
      return;
    }
    if (state.step !== 0) return;
    readInputs();
    state.errors = {};
    if (group.required && !state.group) state.errors.group = "団体名を入力してください。";
    if (!email.validity.valid) state.errors.email = "メールアドレスを name@example.com の形式で入力してください。";
    showErrors();
    if (state.errors.group || state.errors.email) {
      (state.errors.group ? group : email).focus();
      return;
    }
    const review = { kind: state.kind === "group" ? "団体" : "個人", group: state.kind === "group" ? state.group : "該当なし", email: state.email };
    values.forEach((item) => { item.textContent = review[item.dataset.value]; });
    state.step = 1;
    render();
  }
  form.querySelectorAll("[data-next]").forEach((button) => button.addEventListener("click", advance, { signal }));
  form.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    advance();
  }, { signal });
  form.addEventListener("submit", (event) => { event.preventDefault(); advance(); }, { signal });
  form.querySelector("[data-back]")?.addEventListener("click", () => { state.step = 0; render(); }, { signal });
  form.addEventListener("reset", (event) => { event.preventDefault(); resetState(); }, { signal });
  form.addEventListener("application:dispose", () => { controller.abort(); form.removeAttribute("data-ready"); }, { once: true });
  form.setAttribute("data-ready", "");
  readInputs();
  render(false);
});`,
};
