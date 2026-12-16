import { expect, test } from "@playwright/test";
import { openPart, previewFrame } from "../helpers/page";

test("下書きをコピー・リセットでき、登録済みプレビューと分離される", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openPart(page, "accordion");
  const preview = previewFrame(page, "Accordion");
  const iframe = page.locator(".interactive-panel iframe");
  const originalSource = await iframe.getAttribute("srcdoc");
  await page.getByRole("button", { name: "コピー用下書きを編集", exact: true }).click();
  const editor = page.locator("#code-editor");
  await editor.fill("<p>コピー用の下書き</p>");
  await expect(iframe).toHaveAttribute("srcdoc", originalSource!);
  await expect(preview.getByRole("button", { name: "料金について" })).toBeVisible();
  await page.getByRole("button", { name: "コピー", exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("<p>コピー用の下書き</p>");
  await page.getByRole("button", { name: "編集中のコードを初期コードへ戻す" }).click();
  await expect(editor).toHaveValue(/accordion-trigger/);

  await page.getByRole("tab", { name: "JavaScript" }).click();
  await editor.fill("console.log('draft');");
  await expect(iframe).toHaveAttribute("srcdoc", originalSource!);
  await expect(iframe).toHaveAttribute("sandbox", "allow-scripts");
});

test("実務版の余白設定がプレビューと単独HTMLの両方に反映される", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openPart(page, "accordion");
  await page.getByLabel("サンプル", { exact: true }).selectOption({ label: "実務版・来店予約のFAQ" });
  await page.getByLabel("項目の上下余白").selectOption("20px");
  const summary = previewFrame(page, "Accordion").getByText("予約を変更するには？");
  await expect(summary).toHaveCSS("padding-top", "20px");
  await summary.press("Enter");
  await expect(previewFrame(page, "Accordion").getByText(/前日までは確認メール/)).toBeVisible();
  await page.getByRole("button", { name: "すべてコピー" }).click();
  const exported = await page.evaluate(() => navigator.clipboard.readText());
  expect(exported).toMatch(/^<!doctype html>/);
  expect(exported).toContain("--faq-space: 20px");
  const standalone = await context.newPage();
  await standalone.setContent(exported);
  await expect(standalone.getByText("予約を変更するには？")).toHaveCSS("padding-top", "20px");
});

test("実務版フォームは隔離したままクリックとEnterで入力を確認する", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPart(page, "validation");
  await page.getByLabel("サンプル", { exact: true }).selectOption({ label: "実務版・相談予約の入力" });
  const form = previewFrame(page, "Form Validation");
  const email = form.getByRole("textbox", { name: /メールアドレス/ });
  await form.getByRole("button", { name: "入力内容を確認する" }).click();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();
  await expect(form.getByText("メールアドレスを入力してください。")).toBeVisible();
  await email.fill("example@example.com");
  await email.press("Enter");
  await expect(form.getByRole("status")).toContainText("例のデータは送信されません");
  await expect(page.locator(".playground-frame")).toHaveAttribute("sandbox", "allow-scripts");
});
