import { expect, test } from "@playwright/test";
import { expectNoHorizontalPageScroll, waitForApp } from "../helpers/page";

for (const [query, slug, diagnosis] of [
  ["CSSを書いたのに反映されない", "beginner-css-class-match", "fix-specificity"],
  ["JavaScript が要素を見つけられない", "beginner-js-id-match", "fix-null"],
]) {
  test(`症状検索から実例を開き、コピーと原因の切り分けを試す：${slug}`, async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/#parts");
    await waitForApp(page);
    await page.getByRole("combobox", { name: "Webパーツを検索" }).fill(query);
    const first = page.locator(".parts-grid article").first();
    await expect(first).toHaveAttribute("data-part-slug", slug);
    await expectNoHorizontalPageScroll(page);
    await first.locator(".code-link").click();
    await expect(page.locator("#preview")).toHaveAttribute("data-detail-slug", slug);
    await expectNoHorizontalPageScroll(page);
    const frame = page.frameLocator("iframe.playground-frame");
    const css = slug === "beginner-css-class-match";
    if (css) {
      await expect(frame.locator(".notice")).toHaveCSS("border-left-width", "4px");
      await expect(frame.getByText("明日は通常どおり開館します。")).toHaveCSS("border-left-width", "0px");
    } else {
      await expect(frame.locator("#result")).toHaveText("同じ段落を取得しました：本日開館");
    }
    await page.getByRole("button", { name: "すべてコピー", exact: true }).click();
    const html = await page.evaluate(() => navigator.clipboard.readText());
    expect(html).toMatch(/^<!doctype html>/i);
    const copy = await context.newPage();
    await copy.setViewportSize({ width: 320, height: 800 });
    const issues: string[] = [];
    copy.on("pageerror", error => issues.push(error.message));
    await copy.route(/^https?:/, route => {
      issues.push(route.request().url());
      return route.abort();
    });
    await copy.setContent(html);
    await expectNoHorizontalPageScroll(copy);
    if (css) {
      await expect(copy.locator(".notice")).toHaveCSS("font-weight", "700");
      await copy.setContent(html.replace('class="notice"', "").replace("<p>明日", '<p class="notice">明日'));
      await expect(copy.getByText(/^明日は/)).toHaveCSS("border-left-width", "4px");
      await expect(copy.getByText(/^本日は/)).toHaveCSS("border-left-width", "0px");
    } else {
      await expect(copy.locator("#result")).toHaveText("同じ段落を取得しました：本日開館");
      await copy.goto("about:blank");
      await copy.setContent(html.replace("getElementById('notice')", "getElementById('#notice')"));
      await expect(copy.locator("#result")).toHaveText("getElementById の引数を確認");
    }
    expect(issues).toEqual([]);
    await copy.close();
    await page.locator(".related-parts button").first().click();
    await expect(page.locator("#preview")).toHaveAttribute("data-detail-slug", diagnosis);
    await page.locator(".related-parts button").first().click();
    await expect(page.locator("#preview")).toHaveAttribute("data-detail-slug", slug);
  });
}
