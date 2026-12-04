import { expect, test } from "@playwright/test";
import { openPart } from "../helpers/page";

test("スタイル選択からカード・ナビ・CTA・テーマを同期し、詳細も操作できる", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openPart(page, "style-selection-lp");
  const frame = page.frameLocator(".playground-frame");
  const root = frame.locator("[data-style-study]");
  const scroll = frame.locator("[data-scroll-root]");
  await test.step("DOMの構築後に一度だけ初期化される", async () => {
    await expect(root).toHaveAttribute("data-ready", "");
    await expect(root).toHaveAttribute("data-theme", "quiet");
    await expect(frame.locator("[data-active=true]")).toHaveCount(0);
  });
  const card = frame.getByRole("button", { name: /明快な案内.*淡い青/ });
  await test.step("カードを押すと選択が保持され、上部・側面ナビと背景が同期する", async () => {
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(root).toHaveAttribute("data-theme", "clear");
    await expect(frame.locator('.study-top [aria-current="location"]')).toHaveText("明快な案内");
    await expect(frame.locator('.study-side [aria-current="location"]')).toHaveText("明快な案内");
    await expect(frame.locator("[data-floating]")).toHaveText(/明快な案内の詳細を見る/);
    await expect(frame.locator('[data-section="clear"]')).toBeFocused();
  });
  await test.step("追従CTAを開き、Escapeと閉じるボタンで起点に戻る", async () => {
    const floating = frame.locator("[data-floating]");
    await expect(floating).toBeVisible();
    await floating.click();
    const modal = frame.getByRole("dialog");
    await expect(modal).toBeVisible();
    await expect(modal.getByRole("heading")).toBeFocused();
    await modal.getByRole("heading").press("Escape");
    await expect(modal).toHaveCount(0);
    await expect(floating).toBeFocused();
    await floating.click();
    await frame.getByRole("button", { name: "閉じる", exact: true }).click();
    await expect(floating).toBeFocused();
  });
  await test.step("側面と上部から移動してもカードの選択は保持される", async () => {
    await frame.locator('.study-side [data-target="warm"]').click();
    await expect(root).toHaveAttribute("data-theme", "warm");
    await frame.locator('.study-top [data-target="clear"]').click();
    await expect(root).toHaveAttribute("data-theme", "clear");
    await expect(card).toHaveAttribute("aria-pressed", "true");
  });
  await test.step("矢印キーで説明タブを切り替え、注意事項を標準操作で開閉する", async () => {
    const first = frame.getByRole("tab", { name: "打ち合わせ" });
    await first.focus();
    await first.press("ArrowRight");
    const second = frame.getByRole("tab", { name: "初稿の確認" });
    await expect(second).toBeFocused();
    await expect(second).toHaveAttribute("aria-selected", "true");
    await expect(frame.getByRole("tabpanel")).toContainText("実機で確認");
    const notice = frame.getByText("ご相談の前に確認すること", { exact: true });
    await notice.click();
    await expect(frame.locator(".study-extra details")).toHaveAttribute("open", "");
    await notice.press("Space");
    await expect(frame.locator(".study-extra details")).not.toHaveAttribute("open", "");
  });
  await test.step("最後の注意欄までスクロールすると追従CTAが隠れる", async () => {
    await scroll.evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await expect(frame.locator("[data-floating]")).toBeHidden();
  });
  await test.step("記事で19行のコードと処理フローを参照できる", async () => {
    await page.getByText("処理フローと機能別コード", { exact: true }).click();
    await expect(page.locator(".practice-table tbody tr")).toHaveCount(19);
    await expect(page.getByRole("link", { name: "js-practice-sync", exact: true })).toBeVisible();
  });
  await expect(frame.locator("#preview-error")).toBeHidden();
});

test("320pxの企業LPで用途選択・比較表・相談・FAQを確認する", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await openPart(page, "service-introduction-lp");
  const frame = page.frameLocator(".playground-frame");
  const scroll = frame.locator(".service-scroll");
  await expect(frame.getByRole("heading", { name: "事業の支払いを、ひと目で。" })).toBeVisible();
  await frame.getByRole("link", { name: "コース比較" }).click();
  const selector = frame.getByLabel("確認したい内容");
  await selector.selectOption("handover");
  await expect(frame.locator("[data-service-description]")).toContainText("引き継げます");
  await expect(frame.getByRole("table")).toContainText("確認状況の共有");
  const floating = frame.locator("[data-service-fixed]");
  await expect(floating).toHaveText("担当者の交代について相談");
  await expect(floating).toBeVisible();
  await floating.click();
  await expect(frame.getByRole("dialog")).toContainText("依頼は送信されません");
  await frame.getByRole("button", { name: "閉じる", exact: true }).click();
  await expect(floating).toBeFocused();
  await frame.getByText("ここから振込はできますか？", { exact: true }).click();
  await expect(frame.locator("details").first()).toHaveAttribute("open", "");
  await scroll.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(floating).toBeHidden();
  expect(await frame.locator("[data-service-demo]").evaluate((root) => root.scrollWidth <= root.clientWidth + 1)).toBe(true);
});

test("申し込みフォームのエラー・条件分岐・訂正・完了・再開", async ({ page }) => {
  await openPart(page, "multi-step-application");
  const frame = page.frameLocator(".playground-frame");
  const next = frame.getByRole("button", { name: "入力内容を確認する" });
  const email = frame.getByLabel("連絡先メール");
  const group = frame.getByLabel("団体名");
  await next.click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();
  await frame.getByLabel("利用の区分").selectOption("group");
  await expect(group).toBeEnabled();
  await next.click();
  await expect(group).toBeFocused();
  await group.fill("サンプル会");
  await email.fill("example@example.com");
  await next.click();
  await expect(frame.getByRole("heading", { name: "入力内容を確認" })).toBeFocused();
  await expect(frame.locator('[data-value="group"]')).toHaveText("サンプル会");
  await frame.getByRole("button", { name: "入力に戻る" }).click();
  await expect(email).toHaveValue("example@example.com");
  await expect(group).toHaveValue("サンプル会");
  await next.click();
  await frame.getByRole("button", { name: "練習を完了する" }).click();
  await expect(frame.getByText("データは送信・保存されていません。")).toBeVisible();
  await expect(frame.locator("input[name=email]")).toHaveValue("");
  await frame.getByRole("button", { name: "最初から試す" }).click();
  await expect(frame.locator("input[name=group]")).toBeDisabled();
  await expect(email).toHaveValue("");
});

test("スクロール連動ページはウィンドウの幅を変えても現在の章を同期する", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openPart(page, "scroll-linked-page");
  const frame = page.frameLocator(".playground-frame");
  const scroll = frame.locator("[data-scroll-root]");
  await frame.locator('.study-top [data-target="clear"]').click();
  await expect(frame.locator("[data-style-study]")).toHaveAttribute("data-theme", "clear");
  await expect(frame.locator('.study-top [aria-current="location"]')).toHaveText("水辺を巡る");
  await page.setViewportSize({ width: 390, height: 770 });
  await expect(frame.getByRole("navigation", { name: "右側のページ内ナビゲーション" })).toHaveCount(0);
  await expect(frame.locator('.study-top [data-target="warm"]')).toBeVisible();
  await expect.poll(async () => await scroll.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
});

for (const [slug, selector] of [
  ["style-selection-lp", "[data-style-study]"],
  ["service-introduction-lp", "[data-service-demo]"],
  ["multi-step-application", "[data-application]"],
  ["scroll-linked-page", "[data-style-study]"],
] as const) {
  test(`${slug} のコピーしたHTMLを外部通信なしで再現する`, async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await openPart(page, slug);
    await page.getByRole("button", { name: "すべてコピー", exact: true }).click();
    const html = await page.evaluate(() => navigator.clipboard.readText());
    expect(html).toMatch(/^<!doctype html>/i);
    const standalone = await context.newPage();
    await standalone.setViewportSize({ width: 320, height: 800 });
    const requests: string[] = [];
    const errors: string[] = [];
    standalone.on("request", (request) => { if (/^https?:/u.test(request.url())) requests.push(request.url()); });
    standalone.on("pageerror", (error) => errors.push(error.message));
    await standalone.route(/^https?:/u, (route) => route.abort());
    await standalone.setContent(html, { waitUntil: "load" });
    await expect(standalone.locator(selector)).toHaveAttribute("data-ready", "");
    expect(await standalone.locator("html").evaluate((root) => root.scrollWidth <= root.clientWidth)).toBe(true);
    if (slug === "multi-step-application") {
      await standalone.getByLabel("連絡先メール").fill("standalone@example.com");
      await standalone.getByLabel("連絡先メール").press("Enter");
      await expect(standalone.locator('[data-value="email"]')).toHaveText("standalone@example.com");
    } else if (slug === "service-introduction-lp") {
      await standalone.locator("[data-service-open]").first().click();
      await expect(standalone.getByRole("dialog")).toBeVisible();
    } else {
      await standalone.locator('.study-top [data-target="clear"]').click();
      await expect(standalone.locator(selector)).toHaveAttribute("data-theme", "clear");
    }
    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
    await standalone.close();
  });
}

test("ホバー・フォーカス・背景色の動きをCSSで表現し、動きの軽減設定を守る", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openPart(page, "style-selection-lp");
  const frame = page.frameLocator(".playground-frame");
  const root = frame.locator("[data-style-study]");
  await expect(frame.locator(".study-hero")).toHaveCSS("animation-name", "study-arrive");
  const card = frame.locator('[data-pick="clear"]');
  const before = await card.evaluate((button) => getComputedStyle(button).borderTopColor);
  await card.hover();
  await expect.poll(() => card.evaluate((button) => getComputedStyle(button).borderTopColor)).not.toBe(before);
  await card.click();
  const cta = frame.locator("[data-floating]");
  await expect(cta).toBeVisible();
  await cta.hover();
  await expect.poll(() => cta.locator("span").evaluate((arrow) => getComputedStyle(arrow).transform)).not.toBe("none");
  const scroll = frame.locator("[data-scroll-root]");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await scroll.evaluate((element) => { element.scrollTo({ top: element.scrollHeight, behavior: "instant" }); });
  await expect(cta).toBeHidden();
  const notice = frame.locator(".study-extra summary");
  await notice.hover({ position: { x: 10, y: 12 } });
  await expect.poll(() => notice.evaluate((item) => getComputedStyle(item, "::before").color)).toBe("rgb(163, 49, 20)");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(root).toHaveCSS("transition-property", "background-color, color");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(frame.locator(".study-hero")).toHaveCSS("animation-name", "none");
  await expect(root).toHaveCSS("transition-duration", "0s");
});
