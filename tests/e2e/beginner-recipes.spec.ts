import { expect, test } from "@playwright/test";

test("beginner recipes are reachable at 320px and Git instructions copy without executing", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#quickstart");
  const link = page.getByRole("link", { name: "Gitで変更されたファイルだけを確認する" });
  await expect(link).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await link.click();
  await expect(page.getByText("git status --short", { exact: true }).last()).toBeVisible();
  await page.getByRole("button", { name: "コード例をコピー" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("git status --short");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("FAQ and form samples distinguish native disclosure and form button actions", async ({ page }) => {
  await page.goto("/#parts/beginner-details-faq");
  const faq = page.frameLocator("iframe.playground-frame");
  const question = faq.getByText("見積もりは無料ですか？");
  const answer = faq.getByText("はい。ご依頼の前に費用をご案内します。");
  await expect(answer).toBeHidden();
  await question.press("Enter");
  await expect(answer).toBeVisible();
  await page.goto("/#parts/beginner-form-button-type");
  const form = page.frameLocator("iframe.playground-frame");
  await form.getByRole("button", { name: "送信", exact: true }).click();
  await expect(form.getByRole("status")).toBeEmpty();
  await form.getByRole("button", { name: "例を入れる" }).click();
  await expect(form.getByRole("textbox", { name: "名前" })).toHaveValue("サンプル");
  await expect(form.getByRole("status")).toContainText("未送信");
  await form.getByRole("button", { name: "送信", exact: true }).click();
  await expect(form.getByRole("status")).toContainText("送信ボタンが押されました");
});

test("CSS matches both classes on one element and JS keeps pressed state in sync", async ({ page }) => {
  await page.goto("/#parts/beginner-css-state-class");
  const css = page.frameLocator("iframe.playground-frame");
  await expect(css.getByRole("link", { name: "概要" })).toHaveCSS("font-weight", "700");
  await expect(css.getByRole("link", { name: "手順" })).not.toHaveCSS("font-weight", "700");
  await page.goto("/#parts/beginner-js-class-toggle-state");
  const toggle = page.frameLocator("iframe.playground-frame").getByRole("button", { name: "強調表示" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.press("Space");
  await expect(toggle).toHaveClass(/is-active/);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.press("Space");
  await expect(toggle).not.toHaveClass(/is-active/);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});
