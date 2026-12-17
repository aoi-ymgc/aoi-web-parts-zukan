import { expect, test } from "@playwright/test";
import { EXPECTED_PART_COUNT, naturalLanguageQueries } from "../helpers/catalog";
import { waitForApp } from "../helpers/page";

test.describe("自然語検索とフィルター", () => {
  test("初心者表現から目的のパーツを上位表示する", async ({ page }) => {
    const search = page.getByRole("combobox", { name: "Webパーツを検索" });
    for (const [query, expected] of naturalLanguageQueries) {
      await page.goto("/#parts");
      await waitForApp(page);
      await search.fill(query);
      await expect(
        page.getByRole("button", { name: "検索キーワードをクリア" }),
      ).toBeVisible();
      await expect(page.locator(".parts-grid h3").first()).toContainText(
        expected,
      );
    }
  });

  test("検索クリアで検索語を解除し、Escapeで候補を閉じる", async ({ page }) => {
    await page.goto("/#parts");
    await waitForApp(page);
    await page.locator(".catalog-refinements summary").click();
    const search = page.getByRole("combobox", { name: "Webパーツを検索" });
    await page
      .getByRole("button", { name: "フォーム・入力", exact: true })
      .click();
    await search.fill("ボタ");
    await expect(
      page.getByRole("button", { name: "検索キーワードをクリア" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "検索キーワードをクリア" }).click();
    await expect(search).toHaveValue("");
    await expect(
      page.getByRole("button", { name: "フォーム・入力", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");

    await search.fill("ボタ");
    await search.press("Escape");
    await expect(search).toBeFocused();
    await expect(search).toHaveValue("ボタ");
    await expect(search).toHaveAttribute("aria-expanded", "false");
  });

  test("複数条件の表示・個別解除・全解除が正しい", async ({ page }) => {
    await page.goto("/#parts");
    await waitForApp(page);
    await page.locator(".catalog-refinements summary").click();
    const search = page.getByRole("combobox", { name: "Webパーツを検索" });
    await search.fill("フォーム");
    await page
      .getByRole("button", { name: "フォーム・入力", exact: true })
      .click();
    await page.getByRole("button", { name: "初級", exact: true }).click();
    await page.getByRole("button", { name: "不要", exact: true }).click();
    const filters = page.locator(".active-filters");
    await expect(filters).toContainText("検索：");
    await expect(filters).toContainText("カテゴリ：フォーム・入力");
    await expect(filters).toContainText("難易度：初級");
    await expect(filters).toContainText("JavaScript：不要");

    await page.getByRole("button", { name: /難易度：初級 を解除/ }).click();
    await expect(filters).not.toContainText("難易度：初級");
    await expect(search).toHaveValue("フォーム");
    await page
      .getByRole("button", { name: "すべてクリア", exact: true })
      .click();
    await expect(search).toHaveValue("");
    await expect(page.locator(".result-count")).toContainText(EXPECTED_PART_COUNT.toLocaleString("ja-JP"));
  });

  test("0件時に空状態と復帰手段を表示する", async ({ page }) => {
    await page.goto("/#parts");
    await waitForApp(page);
    await page
      .getByRole("combobox", { name: "Webパーツを検索" })
      .fill("abcdefxyz");
    await expect(page.locator(".empty-result")).toContainText(
      "見つかりませんでした",
    );
    await expect(
      page.getByRole("button", { name: "検索キーワードをクリア" }),
    ).toBeVisible();
    await page.locator(".active-filters").getByRole("button", { name: "すべてクリア", exact: true }).click();
    await expect(page.locator(".empty-result")).toHaveCount(0);
    await expect(page.locator(".result-count")).toContainText(EXPECTED_PART_COUNT.toLocaleString("ja-JP"));
  });
});

test("同じ件数でお気に入りが別タブから変わると、検索カテゴリの旧件数を残さない", async ({ page, context }) => {
  const savedKey = "web-parts-zukan:favorites";
  const other = await context.newPage();
  await other.goto("/");
  await waitForApp(other);
  await other.evaluate((key) => localStorage.setItem(key, JSON.stringify(["Accordion"])), savedKey);
  await page.goto("/#parts?saved=1&q=Accordion");
  await waitForApp(page);
  await expect(page.getByRole("button", { name: "お気に入りのみ", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".parts-grid h3").first()).toContainText("Accordion", { ignoreCase: true });
  // Use the existing topic container: its aria-label does not add a generic group role.
  const allBadge = page.locator(".topic-buttons").getByRole("button", { name: "すべて", exact: true }).locator("span");
  await expect(allBadge).toHaveText("1");
  await page.getByRole("button", { name: "HTML", exact: true }).click();
  await expect(allBadge).toHaveText("1");
  await other.evaluate((key) => localStorage.setItem(key, JSON.stringify(["Header"])), savedKey);
  await expect(page.locator(".result-count b")).toHaveText("0");
  await expect(allBadge).toHaveCount(0);
  await other.close();
});
