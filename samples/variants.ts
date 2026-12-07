import { v22Variants } from "./v22-variants.ts";
import type { Code } from "../data/schema.ts";

type Adjustment = {
  label: string;
  variable: string;
  options: readonly string[];
};
export type Variant = {
  label: string;
  code: Partial<Code>;
  adjustment?: Adjustment;
};

export const variants: Readonly<Record<string, readonly Variant[]>> = {
  ...v22Variants,
  accordion: [
    { label: "最小構成", code: { html: `<details>
  <summary>予約内容を変更できますか？</summary>
  <p>前日まで予約画面から変更できます。</p>
</details>` } },
    { label: "実務版・来店予約のFAQ", adjustment: {label: "項目の上下余白", variable: "--faq-space", options: ["12px", "16px", "20px"]}, code: {
      html: `<section class="visit-faq" aria-labelledby="visit-faq-title">
  <header>
    <h2 id="visit-faq-title">来店予約について</h2>
    <p>初回のご相談にかかる時間や、予約変更の手順をご案内します。</p>
  </header>
  <details>
    <summary>相談にかかる時間はどのくらいですか？</summary>
    <p>初回は30分ほどです。十分な時間が取れない場合は予約時にお知らせください。</p>
  </details>
  <details>
    <summary>予約を変更するには？</summary>
    <p>前日までは確認メールから変更できます。当日は店舗へご連絡ください。</p>
  </details>
</section>`,
      css: `.visit-faq { --faq-space: 12px; max-width: 36rem; margin-inline: auto; color: #182b25; line-height: 1.65; }
.visit-faq header { margin-block-end: 1.25rem; }
.visit-faq h2 { font-size: 1.375rem; margin: 0 0 .25rem; }
.visit-faq p { margin: 0; color: #3e554b; }
.visit-faq details { border-top: 1px solid #a9bcb1; }
.visit-faq details:last-child { border-bottom: 1px solid #a9bcb1; }
.visit-faq summary { min-height: 44px; padding: var(--faq-space) .75rem; cursor: pointer; font-weight: 650; }
.visit-faq summary::marker { color: #1c604e; }
.visit-faq summary:focus-visible { outline: 2px solid #1c604e; outline-offset: -2px; }
.visit-faq details[open] { background: #edf5ef; }
.visit-faq details p { max-width: 38em; padding: 0 .75rem 1rem 1.75rem; }
@media (hover: hover) { .visit-faq summary:hover { background: #f1f7f3; } }`,
    } },
  ],
  button: [
    { label: "最小構成", code: { html: '<button type="button">予約内容を確認する</button>' } },
    { label: "実務版・資料請求", adjustment: {label: "ボタンの角丸", variable: "--quote-radius", options: ["4px", "8px", "12px"]}, code: {
      html: `<section class="quote-actions">
  <h2>サービスの資料を受け取る</h2>
  <p>導入の流れ、料金の考え方、運用時のサポートを確認できます。</p>
  <a class="quote-primary" href="#quote-schedule">受け取り方法を見る</a>
  <a href="#quote-contents">資料の内容を見る</a>
  <p id="quote-schedule">窓口へご連絡いただく際は、法人名とご相談内容をお知らせください。</p>
  <p id="quote-contents">資料には導入準備とサポート窓口を掲載しています。</p>
</section>`,
      css: `.quote-actions { --quote-radius: 4px; max-width: 36rem; padding: clamp(16px,5vw,28px); background: #f0f3f9; color: #1b2948; }
.quote-actions h2 { font-size: 1.25rem; margin: 0; }
.quote-actions a { display: inline-flex; align-items: center; min-height: 44px; margin: 0 12px 8px 0; }
.quote-primary { color: white; background: #233b66; padding: 8px 14px; border-radius: var(--quote-radius); text-decoration: none; }
.quote-primary:hover { background: #16284a; }
.quote-actions a:focus-visible { outline: 2px solid #233b66; outline-offset: 3px; }
.quote-actions a:not(.quote-primary) { color: #233b66; text-underline-offset: .2em; }
.quote-actions p:target { outline: 2px solid #233b66; outline-offset: 4px; }`,
    } },
  ],
  modal: [
    { label: "最小構成", code: {
      html: `<button id="open-check" type="button">確認を開く</button>
<dialog id="simple-check" aria-label="予約内容の確認">
  <p>予約内容を確認してください。</p>
  <button type="button" id="close-check">閉じる</button>
</dialog>`,
      javascript: `const dialog = document.querySelector("#simple-check");
document.querySelector("#open-check").onclick = () => dialog.showModal();
document.querySelector("#close-check").onclick = () => dialog.close();`,
    } },
    { label: "実務版・予約変更の確認", code: {
      html: `<section class="booking-check">
<button type="button" class="booking-open" aria-haspopup="dialog">変更内容を確認する</button>
<dialog class="booking-dialog" aria-labelledby="booking-title">
  <h2 id="booking-title">来店日時を変更しますか？</h2>
  <dl><dt>変更後</dt><dd>4月18日（土） 14:30</dd></dl>
  <p>画面は入力例です。実際の予約は変更されません。</p>
  <div class="booking-actions">
    <button type="button" value="cancel" autofocus>戻る</button>
    <button type="button" value="confirm">変更する</button>
  </div>
</dialog>
<p class="booking-status" role="status"></p>
</section>`,
      css: `.booking-dialog { box-sizing: border-box; inline-size: min(28rem, calc(100% - 20px)); max-block-size: calc(100% - 16px); overflow: auto; margin-block: 10px auto; padding: clamp(10px, 3vw, 18px); border: 1px solid #aabcd0; border-radius: 8px; color: #172f47; }
.booking-dialog::backdrop { background: rgba(15, 29, 46, .56); }
html:has(.booking-dialog[open]) { overflow: hidden; }
.booking-dialog h2 { font-size: 1rem; line-height: 1.3; margin: 0 0 6px; }
.booking-dialog dl { display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: baseline; background: #eef3f8; padding: 6px 10px; margin: 0 0 6px; font-size: .875rem; }
.booking-dialog dd { margin: 0; font-weight: 700; }
.booking-dialog p { font-size: .8125rem; line-height: 1.4; margin: 0 0 8px; }
.booking-actions { display: flex; justify-content: end; gap: 8px; flex-wrap: wrap; }
.booking-open, .booking-actions button { min-height: 44px; padding: 6px 12px; border: 1px solid #193953; border-radius: 4px; }
.booking-open, .booking-actions [value="confirm"] { background: #193953; color: white; }
.booking-actions [value="cancel"] { background: white; color: #193953; }
.booking-check button:focus-visible { outline: 2px solid #193953; outline-offset: 3px; }
@media (hover: hover) {
  .booking-open:hover, .booking-actions [value="confirm"]:hover { background: #102b3e; }
  .booking-actions [value="cancel"]:hover { background: #edf3f8; }
}`,
      javascript: `// 複製する場合は見出しの id と aria-labelledby を組ごとに変更します。
document.querySelectorAll(".booking-check").forEach((panel) => {
  const dialog = panel.querySelector(".booking-dialog");
  const opener = panel.querySelector(".booking-open");
  const status = panel.querySelector(".booking-status");
  opener.addEventListener("click", () => {
    dialog.returnValue = "";
    status.textContent = "";
    dialog.showModal();
  });
  dialog.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => dialog.close(button.value));
  });
  dialog.addEventListener("close", () => {
    if (dialog.returnValue === "confirm") status.textContent = "例の変更を確定しました。";
    opener.focus();
  });
});`,
    } },
  ],
  validation: [
    { label: "最小構成", code: {
      html: `<label>メールアドレス <input id="check-email" type="email" required></label>
<button type="button" id="check-button">確認する</button>`,
      javascript: `const email = document.querySelector("#check-email");
document.querySelector("#check-button").onclick = () => email.reportValidity();`,
    } },
    { label: "実務版・相談予約の入力", code: {
      html: `<form class="visit-form" novalidate>
  <h2>相談予約の連絡先</h2>
  <p>ご予約の確認に使うメールアドレスを入力します。</p>
  <label for="visit-email">メールアドレス <strong>必須</strong></label>
  <p id="visit-email-hint">例：name@example.com</p>
  <input id="visit-email" name="email" type="email" autocomplete="email" required aria-describedby="visit-email-hint visit-email-error">
  <p id="visit-email-error" class="visit-error"></p>
  <button type="button">入力内容を確認する</button>
  <p role="status" class="visit-feedback"></p>
</form>`,
      css: `.visit-form { max-width: 32rem; color: #25394a; padding: 16px; background: #f3f5f8; }
.visit-form h2 { font-size: 1.2rem; margin: 0 0 6px; }
.visit-form p { font-size: .875rem; margin: 4px 0 10px; }
.visit-form label { display: block; font-weight: 700; }
.visit-form label strong { margin-inline-start: .4em; font-size: .8125rem; color: #902e2e; }
.visit-form input { box-sizing: border-box; display: block; width: 100%; min-height: 44px; border: 1px solid #758698; border-radius: 4px; padding: 8px; font: inherit; }
.visit-form input[aria-invalid="true"] { border: 2px solid #902e2e; }
.visit-form .visit-error { color: #902e2e; margin-bottom: 6px; }
.visit-form .visit-error:empty,.visit-form .visit-feedback:empty { margin: 0; }
.visit-form button { min-height: 44px; margin-top: 8px; padding: 8px 14px; background: #213f5c; color: white; border: 0; border-radius: 4px; font: inherit; }
.visit-form :is(input, button):focus-visible { outline: 2px solid #213f5c; outline-offset: 3px; }`,
      javascript: `// 複製時は id と、対応する for・aria-describedby を組ごとに変更します。
document.querySelectorAll(".visit-form").forEach((form) => {
  const email = form.elements.namedItem("email");
  const error = form.querySelector(".visit-error");
  const status = form.querySelector(".visit-feedback");

  email.addEventListener("input", () => {
    email.removeAttribute("aria-invalid");
    error.textContent = "";
    status.textContent = "";
  });

  function confirmEmail() {
    if (!email.validity.valid) {
      email.setAttribute("aria-invalid", "true");
      error.textContent = email.validity.valueMissing
        ? "メールアドレスを入力してください。"
        : "メールアドレスを name@example.com の形式で入力してください。";
      email.focus();
      return;
    }
    status.textContent = "このメールアドレスで入力内容を確認できました。例のデータは送信されません。";
  }

  form.querySelector("button").addEventListener("click", confirmEmail);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    confirmEmail();
  });
  email.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    confirmEmail();
  });
});`,
    } },
  ],
  "css-hover-scale": [
    { label: "実務版・会場案内への導線", adjustment: {label: "切り替え時間", variable: "--tile-speed", options: ["160ms","240ms","360ms"]}, code: {
      html: '<a class="venue-tile" href="#venue-info">会場へのアクセス</a><p id="venue-info">東口から徒歩5分。正面入口は通り沿いにあります。</p>',
      css: `.venue-tile { --tile-speed: 160ms; display: grid; place-items: end start; min-height: 104px; padding: 12px; background: #1b4e42; color: white; font-weight: 700; overflow: hidden; }
.venue-tile:hover, .venue-tile:focus-visible { background: #11382f; }
@media (prefers-reduced-motion: no-preference) {
  .venue-tile { transition: transform var(--tile-speed) ease-out; transform-origin: left center; width: 94%; }
  .venue-tile:hover, .venue-tile:focus-visible { transform: scale(1.04); }
}`,
    } },
  ],
};

export function variantCode(variant: Variant, selectedValue?: string): Code {
  const { html = "", css = "", javascript = "" } = variant.code;
  const adjustment = variant.adjustment;
  const value = selectedValue && adjustment?.options.includes(selectedValue) ? selectedValue : undefined;
  return {
    html,
    css: adjustment && value ? css.replace(adjustment.variable + ": " + adjustment.options[0], adjustment.variable + ": " + value) : css,
    javascript,
  };
}
