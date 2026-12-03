import { expect, test } from "@playwright/test";
import { partCatalog } from "../../data/catalog";
import { EXPECTED_PART_COUNT } from "../helpers/catalog";
import { openPart, waitForApp } from "../helpers/page";

test("辞典の総件数と段階的な一覧表示", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  await expect(page.locator(".parts-grid")).toHaveAttribute("data-parts-total", String(EXPECTED_PART_COUNT));
  await expect(page.locator("[data-part-slug]")).toHaveCount(24);
  await page.getByRole("button", { name: /さらに表示/ }).click();
  await expect(page.locator("[data-part-slug]")).toHaveCount(48);
  await expect(page.locator(".result-count")).toContainText(EXPECTED_PART_COUNT.toLocaleString("ja-JP"));
});

test("既存と新規すべての個別URLを表示できる", async ({ page }) => {
  test.setTimeout(180_000);
  for (const part of partCatalog) {
    await openPart(page, part.slug);
    await expect(page.locator(".detail-heading h2")).toContainText(part.name);
    if (!part.entry || part.entry.kind === "sample") {
      await expect(page.locator(".interactive-panel iframe")).toBeVisible();
      await expect(page.getByRole("tablist", { name: "コードの種類" })).toBeVisible();
    } else {
      await expect(page.locator(".static-example")).toBeVisible();
    }
  }
});
