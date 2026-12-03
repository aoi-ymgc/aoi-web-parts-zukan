import { expect, test } from "@playwright/test";
import { openPart, previewFrame } from "../helpers/page";

const workScenarios = [
  ["PCだと横でスマホだと縦", "recipe-media-text"],
  ["サイズを揃えても写真を引き伸ばしたくない", "css-object-fit"],
  ["押したら下に開くやつ", "accordion"],
  ["スマホだけ下にボタンをつける", "recipe-mobile-consultation"],
  ["スマホで比べる表の最初の列を残す", "recipe-plan-comparison"],
  ["前にあったルールが勝ってしまう", "fix-specificity"],
  ["空欄のまま送ろうとするとエラーを出す", "recipe-contact-validation"],
  ["スマホでページが左右にぐらつく", "fix-horizontal-overflow"],
] as const;

test.use({ viewport: { width: 390, height: 844 } });

test("実務の困り事から各記事とコードにたどり着ける", async ({ page }, info) => {
  const attempts = [];
  for (const [query, slug] of workScenarios) {
    await page.goto("/");
    const input = page.getByRole("combobox", { name: "Webパーツを検索" });
    await input.fill(query);
    await input.press("Enter");

    const first = page.locator(".part-card").first();
    await expect(first).toHaveAttribute("data-part-slug", slug);
    await first.getByRole("link", { name: "詳細を見る" }).click();
    await expect(page.locator("#preview")).toHaveAttribute("data-detail-slug", slug);
    await expect(page.locator(".detail-heading h2")).toBeVisible();
    if (slug.startsWith("fix-")) {
      await expect(page.locator("#preview").getByText(/原因/).first()).toBeVisible();
    } else {
      await expect(page.locator(".playground-frame")).toBeVisible();
      await expect(page.getByRole("button", { name: "すべてコピー" })).toBeVisible();
    }
    attempts.push({ query, slug, rank: 1, retries: 0, actions: 3 });
  }
  await info.attach("scenario-attempts.json", { body: JSON.stringify(attempts, null, 2), contentType: "application/json" });
});

test("Web Workerで検索し、素早い入力変更から古い結果を出さない", async ({ page }) => {
  const workerDownload = page.waitForResponse((response) => response.url().includes("/_next/static/workers/") ||
    response.url().includes("/workers/catalog-search.ts"));
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("しゃしんを");
  await expect(page.getByRole("option").filter({ hasText: "画像をクリックして拡大する" })).toBeVisible();
  expect((await workerDownload).ok()).toBe(true);

  await input.fill("ボタンが画面についてくる");
  await input.fill("文字が長かったら点々にする");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "css-ellipsis");
  await expect(page.locator('[data-part-slug="css-position-fixed"]')).toHaveCount(0);
});

test("Workerを使えない時も同じ検索をブラウザ内で実行する", async ({ page }) => {
  await page.route(/\/(?:_next\/static\/)?workers\//, (route) => route.abort());
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("画像の下になぜか余白がある");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "fix-image-gap");
});

test("完成レシピと構成技術を分け、スクロール条件を案内する", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  const combination = page.getByRole("region", { name: "組み合わせて使う技術" });
  await input.fill("固定ヘッダーでページ内リンクの移動先が隠れる");
  await expect(combination.getByText("条件を満たす実装例")).toBeVisible();
  await expect(combination.locator('a[href="#parts/recipe-anchor-header"]')).toBeVisible();

  await input.fill("スマホだけ画面下にボタンを固定して、スクロールするとふわっと出したい");
  await expect(combination.locator('a[href="#parts/scroll-reveal"]')).toBeVisible();
  await expect(combination.locator('a[href="#parts/css-fade-in"]')).toBeVisible();
  await expect(combination.getByText("条件を満たす実装例")).toHaveCount(0);
});

test("実務用モーダルを狭い幅で開き、確定後に操作元へ戻れる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await openPart(page, "modal");
  await page.getByLabel("サンプル", { exact: true }).selectOption({ label: "実務版・予約変更の確認" });
  const preview = previewFrame(page, "Modal");
  const opener = preview.getByRole("button", { name: "変更内容を確認する" });
  await opener.click();
  const dialog = preview.getByRole("dialog", { name: "来店日時を変更しますか？" });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= window.innerWidth;
  })).toBe(true);
  await expect(dialog.getByRole("button", { name: "戻る" })).toBeFocused();
  await dialog.getByRole("button", { name: "変更する" }).click();
  await expect(preview.getByRole("status")).toContainText("変更を確定しました");
  await expect(opener).toBeFocused();
  await opener.press("Enter");
  await dialog.press("Escape");
  await expect(opener).toBeFocused();
  await expect(preview.getByRole("status")).toBeEmpty();
});
