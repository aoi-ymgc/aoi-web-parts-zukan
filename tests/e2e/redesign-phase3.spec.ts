import { expect, test, type Page } from "@playwright/test";
import { expectNoHorizontalPageScroll, openPart, previewFrame, waitForApp, waitForPreviewScript } from "../helpers/page";
import { partCatalog } from "../../data/catalog";
import { getLegacySample } from "../../samples/legacy";
import { variants, variantCode } from "../../samples/variants";

const favoritesKey = "web-parts-zukan:favorites";
const queryInput = (page: Page) => page.getByRole("combobox", { name: "Webパーツを検索" });

test("配布する全サンプルと別版でボタンの種類を省略しない", async ({ page }) => {
  const samples = partCatalog.flatMap((part) => {
    if (!part.entry) return [{ slug: part.slug, html: getLegacySample(part) }];
    return part.entry.kind === "sample" ? [{ slug: part.slug, html: part.entry.code.html ?? "" }] : [];
  });
  for (const [slug, list] of Object.entries(variants)) {
    list.forEach((variant, index) => samples.push({
      slug: slug + ":" + index, html: variantCode(variant, "").html,
    }));
  }
  // Inert fragments: do not run sample scripts or mount examples in the host page.
  const missing = await page.evaluate((fixtures) => {
    const fragment = document.createElement("template");
    return fixtures.flatMap(({ slug, html }) => {
      fragment.innerHTML = html;
      return [...fragment.content.querySelectorAll("button")].flatMap(button =>
        /^(button|submit|reset)$/i.test(button.getAttribute("type") ?? "") ? [] : [slug + " " + button.outerHTML]);
    });
  }, samples);
  expect(missing).toEqual([]);
});

test("保存した名前を引き継ぎ、検索・再読込でもお気に入りの範囲から出ない", async ({ page }) => {
  await page.goto("/#parts?saved=1");
  await waitForApp(page);
  await expect(page.locator(".empty-result")).toContainText("まだありません");
  await page.evaluate((key) => localStorage.setItem(key, '["Accordion"]'), favoritesKey);
  await page.reload();
  const saved = page.locator('.parts-grid [data-part-slug="accordion"]');
  await expect(saved).toBeVisible();
  const input = queryInput(page);
  await input.fill("モーダル");
  await input.press("Enter");
  await expect(page.getByText("お気に入り内を検索中", { exact: false }).first()).toBeVisible();
  await expect(page.locator(".empty-result")).toContainText("一致するお気に入り");
  await expect(page.locator(".parts-grid article, .suggestion-links button")).toHaveCount(0);
  await expect(page).toHaveURL(/#parts\?.*saved=1/);
  await input.fill("Accordion");
  await input.press("Enter");
  await expect(saved).toBeVisible();
  await expect(page.locator(".parts-grid article")).toHaveCount(1);
  await page.reload();
  await waitForApp(page);
  await expect(input).toHaveValue("Accordion");
  await expect(saved).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), favoritesKey)).toEqual('["Accordion"]');
  await page.locator(".active-filters .clear-filters").click();
  await input.fill("お気に入り");
  await input.press("Enter");
  await expect(page.locator(".catalog-scope")).toBeVisible();
  await input.fill("モーダル");
  await input.press("Enter");
  await expect(page.locator(".empty-result")).toContainText("一致するお気に入り");
  await expect(page).toHaveURL(/#parts\?.*saved=1/);
});

test("見本の起動・終了・詳細から戻る操作は元のパーツと操作にフォーカスを返す", async ({ page }) => {
  await page.goto("/");
  await waitForApp(page);
  const card = page.locator('#zukan-showcase article[data-showcase-slug="accordion"]');
  const start = card.locator('[data-showcase-action="try"]');
  const stop = card.locator('[data-showcase-action="stop"]');
  const title = card.locator('[data-showcase-action="title"]');
  await expect(page.locator("iframe")).toHaveCount(0);
  await start.press("Enter");
  await expect(stop).toBeFocused();
  await expect(page.locator("iframe")).toHaveCount(1);
  await expect(card.locator("iframe")).toHaveAttribute("sandbox", "allow-scripts");
  await page.keyboard.press("Enter");
  await expect(start).toBeFocused();
  await expect(page.locator("iframe")).toHaveCount(0);
  await title.press("Enter");
  await expect(page).toHaveURL(/#parts\/accordion$/);
  await expect(page.locator("#detail-title")).toBeFocused();
  await page.locator(".detail-breadcrumb a").press("Enter");
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
  await expect(page.locator("iframe")).toHaveCount(0);
  const code = card.locator('[data-showcase-action="code"]');
  await code.press("Enter");
  await expect(page.locator("#code-tab-html")).toBeFocused();
  await page.goBack();
  await expect(code).toBeFocused();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("見本を替えても同時実行は1つ。ブラウザで戻ると同じ一覧の詳細リンクへ戻る", async ({ page }) => {
  await page.goto("/#parts");
  await waitForApp(page);
  const previewMode = page.getByRole("button", { name: "プレビュー付き", exact: true });
  if ((await previewMode.getAttribute("aria-pressed")) !== "true") {
    await previewMode.press("Enter");
  }
  const toggles = page.locator(".parts-grid .catalog-live-toggle");
  for (const toggle of [toggles.first(), toggles.nth(1)]) {
    await toggle.press("Enter");
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("iframe")).toHaveCount(1);
    await expect(page.locator(".card-playground-frame")).toHaveAttribute("sandbox", "allow-scripts");
  }
  await page.keyboard.press("Enter");
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(toggles.nth(1)).toBeFocused();
  const link = page.locator('.parts-grid a.code-link[href="#parts/button"]');
  await link.press("Enter");
  await expect(page.locator("#detail-title")).toBeFocused();
  await page.goBack();
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await expect(toggles.first()).toBeVisible();
});

for (const width of [320, 390, 768, 1440]) {
  test(`${width}px：表紙・行検索・個別記事で横にはみ出さない`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
    await page.goto("/");
    await waitForApp(page);
    await expect(page.locator("#zukan-showcase")).toBeVisible();
    await expect.poll(() => page.evaluate(() => {
      const search = document.querySelector(".header-search")!.getBoundingClientRect();
      const title = document.querySelector("#zukan-showcase h1")!.getBoundingClientRect();
      return search.bottom <= title.top;
    })).toBe(true);
    await expectNoHorizontalPageScroll(page);
    await page.keyboard.press("/");
    const input = queryInput(page);
    await expect(input).toBeFocused();
    await input.fill("Accordion");
    await input.press("Enter");
    await expect(page.locator("#parts-title")).toBeFocused();
    await expect(page.locator(".parts-grid article").first()).toHaveAttribute("data-part-slug", "accordion");
    await expect(page.locator(".parts-grid .catalog-live-toggle")).toHaveCount(0);
    await expectNoHorizontalPageScroll(page);
    const link = page.locator('.parts-grid a.code-link[href="#parts/accordion"]');
    await link.press("Enter");
    await expect(page.locator("#detail-title")).toBeFocused();
    await expect(page.locator(".detail-guide")).toBeVisible();
    await expectNoHorizontalPageScroll(page);
    await page.locator(".detail-breadcrumb a").press("Enter");
    await expect(input).toHaveValue("Accordion");
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
    expect(errors).toEqual([]);
  });
}

test("解説にライブ状態を反映し、監視コードを含まない見本の該当行へ移動する", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openPart(page, "accordion");
  const preview = previewFrame(page, "Accordion");
  await waitForPreviewScript(preview, ".accordion-trigger");
  const state = page.locator(".detail-guide .detail-state");
  await expect(state).toContainText("false");
  await preview.locator(".accordion-trigger").press("Space");
  await expect(state).toContainText("true");
  await page.locator(".detail-guide button[data-line]").first().press("Enter");
  await expect(page.getByRole("tab", { name: "JavaScript" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".code-line.detail-current-line")).toBeFocused();
  await page.getByRole("button", { name: "すべてコピー", exact: true }).click();
  const code = await page.evaluate(() => navigator.clipboard.readText());
  expect(code).toContain("accordion-trigger");
  expect(code).not.toMatch(/postMessage|MutationObserver|preview-error|data-showcase-action|detail-guide/);
});

test("動きで選んだ全見本を1つずつ開き、終了後に操作した表紙へ戻る", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await waitForApp(page);
  const shelf = page.getByRole("group", { name: "動きで選ぶ" }).getByRole("button");
  const cards = page.locator("#zukan-showcase article[data-showcase-slug]");
  const seen = new Set<string>();
  for (const tab of await shelf.all()) {
    await tab.press("Enter");
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expectNoHorizontalPageScroll(page);
    for (const card of await cards.all()) {
      const slug = (await card.getAttribute("data-showcase-slug"))!;
      if (seen.has(slug)) continue;
      seen.add(slug);
      const stage = card.locator('[data-showcase-action="stage"]');
      await stage.press("Enter");
      await expect(page.locator("iframe")).toHaveCount(1);
      await expect(card.locator("iframe")).toHaveAttribute("sandbox", "allow-scripts");
      await expect(card.frameLocator("iframe").locator("#preview-error")).toBeHidden();
      await expectNoHorizontalPageScroll(page);
      await card.locator('[data-showcase-action="stop"]').press("Enter");
      await expect(stage).toBeFocused();
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(["accordion", "tabs", "modal", "dropdown", "toggle", "html-details"]));
});

test("JavaScript解説の動作と掲載コードをキーボードで行き来できる", async ({ page }) => {
  const lesson = page.locator(".detail-concept");
  await openPart(page, "js-event-click");
  await lesson.locator("[data-example]").press("Space");
  await expect(lesson.locator("output")).toContainText("1回");
  await lesson.locator("button[data-line]").first().press("Enter");
  await expect(page.locator(".detail-static-line.detail-current-line")).toBeFocused();
  await openPart(page, "js-practice-accordion");
  await lesson.locator("summary").press("Enter");
  await expect(lesson.locator("output")).toContainText("true");
  await openPart(page, "js-practice-modal");
  const opener = lesson.getByRole("button", { name: "案内を開く" });
  await opener.press("Enter");
  await expect(lesson.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});

test("Dropdown：フォーム内で意図しない送信をせず、矢印で選択、Escapeで中断できる", async ({ page }) => {
  await openPart(page, "dropdown");
  const frame = previewFrame(page, "Dropdown");
  await waitForPreviewScript(frame, ".demo-trigger");
  const trigger = frame.locator(".demo-trigger");
  const items = frame.locator("#dropdown-menu button");
  await expect(frame.locator('.menu-demo button:not([type="button"])')).toHaveCount(0);
  await frame.locator(".menu-demo").evaluate(menu => {
    const form = document.createElement("form");
    form.addEventListener("submit", event => { event.preventDefault(); form.dataset.submitted = "yes"; });
    menu.replaceWith(form);
    form.appendChild(menu);
  });
  await trigger.press("ArrowDown");
  await expect(items.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(items.last()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText("コーディング");
  await expect(frame.locator("form[data-submitted]")).toHaveCount(0);
});

for (const slug of ["fix-horizontal-overflow", "fix-flex-min-width"]) {
  test(`${slug}：幅と修正前後でラボの実測結果が変わり、ページ幅は変わらない`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await openPart(page, slug);
    const lab = page.locator(".detail-lab");
    const output = lab.locator(".detail-lab-result");
    const select = async (name: string) => lab.getByRole("button", { name, exact: true }).press("Enter");
    await select("320px");
    await select("修正前");
    await expect(output).toContainText(/右に\s*[1-9]\d*px/);
    await expectNoHorizontalPageScroll(page);
    await select("修正後");
    await expect(output).toContainText("はみ出しなし");
    await select("600px");
    await select("修正前");
    await expect(output).toContainText("はみ出しなし");
    await expectNoHorizontalPageScroll(page);
  });
}

test("Phase 3.6：全画面の紙色統一・動的件数・Escape閉鎖・比較ラボ二重下線なし・サブページ狭幅", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await waitForApp(page);
  const input = queryInput(page);
  await input.fill("横スクロール");
  await page.getByRole("button", { name: "探す" }).click();
  await expect(page.locator(".parts-grid [data-part-slug]").first()).toBeVisible();
  const styles = await page.evaluate(() => ({
    bodyBg: getComputedStyle(document.body).backgroundColor,
    partsBg: getComputedStyle(document.getElementById("parts")!).backgroundColor,
    sidebarAll: document.querySelector(".topic-buttons button.active span")?.textContent?.trim(),
  }));
  expect(styles.bodyBg).toBe("rgb(250, 249, 245)");
  expect(styles.partsBg).toBe("rgb(250, 249, 245)");
  expect(Number(styles.sidebarAll)).toBeGreaterThan(0);
  expect(Number(styles.sidebarAll)).toBeLessThan(100);

  // Clicking a category during search must preserve the dynamic hit count for "すべて" (not revert to 1054)
  await page.locator(".topic-buttons button", { hasText: "CSS" }).first().click();
  const allAfterCatClick = await page.locator(".topic-buttons button", { hasText: "すべて" }).locator("span").textContent();
  expect(Number(allAfterCatClick?.trim())).toBe(Number(styles.sidebarAll));

  // Comparison lab: rapid toggle + hover active tab has no double underline and exact 0px match
  await page.setViewportSize({ width: 390, height: 844 });
  await openPart(page, "fix-horizontal-overflow");
  const lab = page.locator(".detail-lab");
  const btnAfter = lab.getByRole("button", { name: "修正後", exact: true });
  const btnBefore = lab.getByRole("button", { name: "修正前", exact: true });
  await btnAfter.click();
  await btnBefore.click();
  await btnAfter.click();
  await btnAfter.hover();
  await expect(lab).toHaveAttribute("data-overflow", "0");
  await expect(lab.locator(".detail-lab-result")).toContainText("はみ出しなし");
  await expect(lab.locator(".detail-lab-status-badge")).toHaveText("0px OK");
  const deco = await btnAfter.evaluate((el) => getComputedStyle(el).textDecorationLine);
  expect(deco).toBe("none");

  // Mobile menu & filter drawer Escape handling + focus restore
  await page.goto("/");
  await waitForApp(page);
  const menuBtn = page.locator(".menu-button");
  await menuBtn.click();
  await expect(menuBtn).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(menuBtn).toHaveAttribute("aria-expanded", "false");
  await expect(menuBtn).toBeFocused();

  const filterToggle = page.locator(".catalog-filter-toggle");
  await filterToggle.click();
  await expect(filterToggle).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(filterToggle).toHaveAttribute("aria-expanded", "false");
  await expect(filterToggle).toBeFocused();

  // Subpage header layout check on 390px (brand must stay single-line and not overlap nav)
  for (const path of ["/debug", "/policy"]) {
    await page.goto(path);
    const brandBox = await page.locator(".header-subpage .brand").boundingBox();
    const navBox = await page.locator(".header-subpage .subpage-nav").boundingBox();
    expect(brandBox).not.toBeNull();
    expect(navBox).not.toBeNull();
    expect(brandBox!.height).toBeLessThan(65);
    expect(brandBox!.y + brandBox!.height).toBeLessThanOrEqual(navBox!.y + 2);
    await expectNoHorizontalPageScroll(page);
  }
});
