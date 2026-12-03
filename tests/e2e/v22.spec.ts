
import { expect, test } from "@playwright/test";
import { openPart, previewFrame, waitForApp } from "../helpers/page";

test("コード断片は技術へ逆引きでき、仕様名は先頭に出る", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  for (const [query, slug] of [
    ["display:flex;", "css-flex-row"],
    ["position: sticky;", "css-sticky"],
    ["document.querySelector('.entry');", "js-query-selector"],
  ]) {
    await input.fill(query);
    await expect(page.locator(".parts-grid article").first()).toHaveAttribute("data-part-slug", slug);
  }
});

test("複数の手がかりから構成技術を示し、詳細からレシピに戻れる", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("スマホのときだけ下にふわっとボタンを出したい");
  const combination = page.getByRole("region", { name: "組み合わせて使う技術" });
  await expect(combination.getByRole("link")).toHaveCount(3);
  await expect(combination.getByRole("listitem").nth(1)).toContainText("表示する画面幅を指定");
  await combination.locator('a[href="#parts/css-media-width-range"]').click();
  await expect(page.locator("#preview")).toHaveAttribute("data-detail-slug", "css-media-width-range");
  await page.getByRole("link", { name: "スマートフォンだけに資料請求ボタンを固定する" }).click();
  await expect(page.locator("#preview")).toHaveAttribute("data-detail-slug", "recipe-mobile-consultation");
});

test("入力確認をキーボードで進め、訂正後も値を保持する", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await openPart(page, "recipe-form-review");
  const frame = previewFrame(page, "Form review step");
  const choice = frame.getByRole("combobox", { name: "希望する時間" });
  await frame.getByRole("button", { name: "入力内容を確認" }).press("Enter");
  await expect(choice).toBeFocused();
  await choice.selectOption("午後");
  await frame.getByRole("button", { name: "入力内容を確認" }).press("Enter");
  await expect(frame.getByRole("heading", { name: "入力内容をご確認ください" })).toBeFocused();
  await expect(frame.locator("dd")).toHaveText("午後");
  await frame.getByRole("button", { name: "時間を変更" }).press("Enter");
  await expect(choice).toHaveValue("午後");
  await expect(choice).toBeFocused();
  await choice.selectOption("午前");
  await frame.getByRole("button", { name: "入力内容を確認" }).press("Enter");
  await expect(frame.locator("dd")).toHaveText("午前");
  await frame.getByRole("button", { name: "この内容で確定" }).press("Enter");
  await expect(frame.getByRole("heading", { name: "操作が完了しました" })).toBeFocused();
});

test("文字の候補は用途を分け、エラーなく選べる", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("文字");
  const suggestions = page.getByRole("option");
  await expect(suggestions.filter({ hasText: "文字を中央に揃える" })).toBeVisible();
  await expect(suggestions.filter({ hasText: "文字を一行に省略する" })).toBeVisible();
  await expect(suggestions.filter({ hasText: "文字が長いときに改行する" })).toBeVisible();
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page.locator(".parts-grid article").first()).toHaveAttribute("data-part-slug", "css-center");
});

test("画像の値比較とコピー用単独HTMLは同じ表示になる", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openPart(page, "compare-object-fit");
  const frame = previewFrame(page, "object-fit: contain vs cover");
  await expect(frame.locator("img").first()).toHaveCSS("object-fit", "contain");
  await expect(frame.locator("img").last()).toHaveCSS("object-fit", "cover");
  await page.getByRole("button", { name: "すべてコピー" }).click();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  const standalone = await context.newPage();
  await standalone.setContent(clipboard);
  await expect(standalone.locator("img").first()).toHaveCSS("object-fit", "contain");
  await expect(standalone.locator("img").last()).toHaveCSS("object-fit", "cover");
});

test("JavaScriptを使わない指定ではHTMLでの開閉が見つかる", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("HTMLだけでアコーディオンを作る");
  await expect(page.locator(".parts-grid article").first()).toHaveAttribute("data-part-slug", "html-details");
  await input.fill("説明を折りたたんでおきたい。JavaScriptを一行も書かずに開閉する");
  await expect(page.locator(".parts-grid article").first()).toHaveAttribute("data-part-slug", "html-details");
  await input.fill("CSSだけでスマホのとき下にふわっとボタンを出す");
  const combination = page.getByRole("region", { name: "組み合わせて使う技術" });
  await expect(combination.locator('a[href="#parts/css-position-fixed"]')).toBeVisible();
  await expect(combination.locator('a[href="#parts/recipe-mobile-consultation"]')).toHaveCount(0);
  await input.fill("モーダルの背景をスクロールさせない");
  await expect(page.locator('[data-part-slug="css-overflow"]')).toBeVisible();
  await expect(page.locator('[data-part-slug="scroll-reveal"]')).toHaveCount(0);
});

test("写真の候補は異なる用途を案内して、選択した技術に到達する", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await waitForApp(page);
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("写真");
  const suggestions = page.getByRole("option");
  await expect(suggestions.filter({ hasText: "同じ枠に収める" })).toBeVisible();
  await expect(suggestions.filter({ hasText: "画像の上に見出しを重ねる" })).toBeVisible();
  await suggestions.filter({ hasText: "クリックして拡大する" }).click();
  await expect(page.locator(".parts-grid article").first()).toHaveAttribute("data-part-slug", "lightbox");
});

test("フォームのエラー一覧は該当の入力欄へフォーカスを移す", async ({ page }) => {
  await openPart(page, "recipe-error-summary");
  const frame = previewFrame(page, "Linked form error summary");
  const verify = frame.getByRole("button", { name: "入力を確認する" });
  await verify.click();
  const summary = frame.locator("[data-errors]");
  await expect(summary).toBeFocused();
  await expect(summary.getByRole("link")).toHaveCount(2);
  await summary.getByRole("link").first().press("Enter");
  await expect(frame.locator("input").first()).toBeFocused();
  await frame.getByRole("textbox", { name: "連絡用のメール" }).fill("staff@example.test");
  await frame.getByRole("textbox", { name: "相談の件名" }).fill("受付");
  await verify.click();
  await expect(summary).toBeHidden();
  await expect(frame.locator("[data-result]")).toContainText("入力内容を確認しました");
});
