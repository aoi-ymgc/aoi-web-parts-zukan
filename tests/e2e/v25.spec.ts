import { expect, test } from "@playwright/test";
import { expectNoHorizontalPageScroll } from "../helpers/page";

test("文字から複数の目的を選び、320pxでもコード表示に移動できる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("文字");
  const options = page.getByRole("listbox", { name: "検索候補" }).getByRole("option");
  await expect(options).toHaveCount(7);
  const lineHeight = options.filter({ hasText: "段落の行間を調整する" });
  await expect(lineHeight).toContainText("line-height");
  await expectNoHorizontalPageScroll(page);
  await lineHeight.click();
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "css-line-height");
  await page.locator(".part-card").first().getByRole("link", { name: "詳細を見る" }).click();
  await expect(page.locator("#preview")).toHaveAttribute("data-detail-slug", "css-line-height");
  await expect(page.getByRole("button", { name: "すべてコピー" })).toBeVisible();
  await expectNoHorizontalPageScroll(page);
});

test("未掲載の明示的な技術名では無関係なカードを出さない", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("CSSのruby-alignで拗音のルビを均等にする");
  await input.press("Enter");
  await expect(page.getByText("指定された技術はこの図鑑に掲載されていません。")).toBeVisible();
  await expect(page.locator(".part-card")).toHaveCount(0);
});

test("全項目の検証と一部の検証を区別する", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("配列にある入力欄が残らず記入されたか判断したい");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "js-array-every");
  await input.fill("配列の項目に一件でも該当するものがあるか調べる");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "js-array-some");
});
