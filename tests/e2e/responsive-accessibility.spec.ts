import { expect, test } from "@playwright/test";
import { expectNoHorizontalPageScroll, openPart } from "../helpers/page";

const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "laptop", width: 1024, height: 768 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-375", width: 375, height: 667 },
  { name: "mobile-320", width: 320, height: 568 },
];

for (const viewport of viewports) {
  test(`${viewport.name}で横スクロールせず、主要領域を表示する`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openPart(page, "accordion");
    await page.getByRole("button", { name: "コピー用下書きを編集", exact: true }).click();
    await expectNoHorizontalPageScroll(page);
    await expect(page.locator(".interactive-panel")).toBeVisible();
    await expect(page.locator("#code-editor")).toBeVisible();
  });
}

for (const viewport of viewports.filter(({ width }) => width <= 390)) {
  test(`${viewport.name}のコードEditorは横幅を使い、コードだけ横スクロールできる`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openPart(page, "accordion");
    await page.getByRole("button", { name: "コピー用下書きを編集", exact: true }).click();
    const sizes = await page.locator("#code-editor").evaluate((editor) => ({
      clientWidth: editor.clientWidth,
      scrollWidth: editor.scrollWidth,
      wrap: editor.getAttribute("wrap"),
    }));
    expect(sizes.clientWidth).toBeGreaterThanOrEqual(250);
    expect(sizes.wrap).toBe("off");
    await expectNoHorizontalPageScroll(page);
  });
}

test("アイコンボタンとコードタブはアクセス可能な名前とキーボード操作を持つ", async ({
  page,
}) => {
  await openPart(page, "accordion");
  await expect(page.getByRole("button", { name: /プレビューを初期状態に戻す/ })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "リンクをコピー" }),
  ).toBeVisible();
  const htmlTab = page.getByRole("tab", { name: "HTML" });
  await htmlTab.focus();
  await htmlTab.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "CSS" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("reduced motion時はアニメーションを短縮する", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const duration = await page
    .locator(".catalog-shortcuts button, #zukan-showcase .zs-shelves button")
    .first()
    .evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(parseFloat(duration)).toBeLessThanOrEqual(0.01);
});

test("比較表を横に動かしても説明・列見出し・行見出しを読める", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPart(page, "recipe-plan-comparison");
  const table = page.frameLocator(".playground-frame");
  const region = table.getByRole("region", { name: "プラン条件の一覧" });
  const column = table.getByRole("columnheader", { name: "比較項目" });
  const row = table.getByRole("rowheader", { name: "事務手数料" });
  const caption = table.getByText("プラン別の受付条件（例示）", { exact: true });
  const left = (element: Element) => Math.round(element.getBoundingClientRect().left);
  const initial = await Promise.all([column.evaluate(left), row.evaluate(left), caption.evaluate(left)]);
  await region.press("ArrowRight");
  await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  const after = await Promise.all([column.evaluate(left), row.evaluate(left), caption.evaluate(left)]);
  expect(after).toEqual(initial);
  await expectNoHorizontalPageScroll(page);
});
