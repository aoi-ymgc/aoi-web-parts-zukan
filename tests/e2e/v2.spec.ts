import { expect, test } from "@playwright/test";
import { openPart, previewFrame, waitForApp } from "../helpers/page";
import { newEntries } from "../../data/catalog";

test("候補は1文字で表示し、IME変換中のEnterで確定しない", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await page.keyboard.press("/");
  await expect(input).toBeFocused();
  await input.fill("ふ");
  await expect(page.getByRole("option").first()).toContainText("ふわっと表示する");
  await input.dispatchEvent("compositionstart");
  await input.dispatchEvent("keydown", { key: "Enter", isComposing: true });
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await input.dispatchEvent("compositionend", { data: "ふ" });
  await input.press("ArrowDown");
  await expect(input).toHaveAttribute("aria-activedescendant", "catalog-suggestion-0");
  await input.press("Enter");
  await expect(input).toHaveValue("ふわっと表示する");
  await expect(page.locator(".parts-grid h3").first()).toContainText("opacity");
  await expect(page).toHaveURL(/#parts\?q=/);
});

test("言語フィルター・理由・検索条件を戻る操作と再読み込みで復元", async ({ page }) => {
  await page.goto("/#parts");
  await waitForApp(page);
  await page.getByRole("button", { name: "CSS", exact: true }).click();
  const search = page.getByRole("combobox", { name: "Webパーツを検索" });
  await search.fill("画像の上に文字を置きたい");
  await expect(page.locator(".parts-grid article").first()).toHaveAttribute("data-part-slug", "css-image-overlay");
  await expect(page.locator(".match-reason").first()).toBeVisible();
  await page.reload();
  await expect(search).toHaveValue("画像の上に文字を置きたい");
  await page.locator(".parts-grid .code-link").first().click();
  await expect(page).toHaveURL(/#parts\/css-image-overlay$/);
  await page.getByRole("link", { name: /一覧へ戻る/ }).click();
  await expect(search).toHaveValue("画像の上に文字を置きたい");
  await expect(page.getByRole("button", { name: "CSS", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("新規のタブ幅切替・サンプル・修正例・運営方針", async ({ page }) => {
  await openPart(page, "html-details");
  const detail = previewFrame(page, "<details>");
  await detail.locator("summary").click();
  await expect(detail.locator("details")).toHaveAttribute("open", "");
  await page.getByRole("button", { name: "狭い画面", exact: true }).click();
  await expect(page.locator(".playground-frame")).toHaveClass(/narrow-preview/);
  await openPart(page, "fix-horizontal-overflow");
  await expect(page.locator(".comparison-code")).toContainText("box-sizing: border-box");
  await expect(page.locator(".interactive-panel iframe")).toHaveCount(0);
  await page.goto("/policy");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("データの取り扱い");
});

test("通常操作の外部リクエストがなく、配信ヘッダーと隔離が有効", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-write"]);
  const requested: string[] = [];
  page.on("request", (request) => requested.push(request.url()));
  const response = await page.goto("/");
  const headers = await response!.allHeaders();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("no-referrer");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["strict-transport-security"]).toContain("max-age");
  await waitForApp(page);
  const search = page.getByRole("combobox", { name: "Webパーツを検索" });
  await search.fill("押したら");
  await expect(page.getByRole("option").first()).toBeVisible();
  await openPart(page, "js-fetch");
  const frame = previewFrame(page, "Fetch API / Response.json()");
  await expect(frame.locator("#result")).toHaveText("基本");
  await expect(page.locator(".playground-frame")).toHaveAttribute("sandbox", "allow-scripts");
  await expect(frame.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute("content", /default-src 'none'/);
  await expect(frame.locator("body").evaluate(() => window.origin)).resolves.toBe("null");
  await page.getByRole("button", { name: "すべてコピー" }).click();
  await expect(page.locator(".toast-notice")).toContainText("すべてのコードをコピーしました");
  const origin = new URL(baseURL!).origin;
  expect(requested.filter((url) => /^https?:/.test(url) && new URL(url).origin !== origin)).toEqual([]);
  expect(requested.some((url) => url.includes("押したら") || url.includes("%E6%8A%BC"))).toBe(false);
});

test("新規サンプルの読み込みとJavaScriptの出力を照合", async ({ page }) => {
  test.setTimeout(120_000);
  for (const entry of newEntries) {
    if (entry.kind !== "sample") continue;
    await openPart(page, entry.slug);
    await expect(page.locator(".detail-heading h2")).toContainText(entry.nameJa);
    const frame = previewFrame(page, entry.name);
    await expect(frame.locator("body")).toBeAttached();
    if (entry.code.html?.includes("id='result'")) {
      await expect(frame.locator("#result")).toHaveText(entry.expected.replaceAll(" / ", " "), { timeout: 3000 });
    }
    await expect(frame.locator("#preview-error")).not.toBeVisible();
  }
});
