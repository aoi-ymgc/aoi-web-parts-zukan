import { expect, test } from "@playwright/test";
import { seoCategories } from "../../data/seo";
import { openPart } from "../helpers/page";

const PUBLIC_ORIGIN = "https://aoi-web-parts-zukan.aoiroymgc.workers.dev";

function extractJsonLd(html: string): unknown[] {
  const matches = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  return matches.map((match) => JSON.parse(match[1]));
}

test.describe("SEO: サイトマップ・SSR個別ページ・カテゴリ・ガイド・構造化データ", () => {
  test("sitemap.xml がトップ・ガイド・デバッグ・運営方針・全13カテゴリ・全1,054記事を含む", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/xml/);
    const xml = await response.text();
    expect(xml).not.toContain("#");

    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs.length).toBeGreaterThanOrEqual(1070);

    expect(locs).toContain(`${PUBLIC_ORIGIN}/`);
    expect(locs).toContain(`${PUBLIC_ORIGIN}/guide`);
    expect(locs).toContain(`${PUBLIC_ORIGIN}/debug`);
    expect(locs).toContain(`${PUBLIC_ORIGIN}/policy`);
    for (const category of seoCategories) {
      expect(locs).toContain(`${PUBLIC_ORIGIN}/category/${category.slug}`);
    }
    for (const slug of ["accordion", "modal", "js-const", "fix-horizontal-overflow", "beginner-details-faq"]) {
      expect(locs).toContain(`${PUBLIC_ORIGIN}/parts/${slug}`);
    }
  });

  test("個別記事 /parts/[slug] が4種別すべてでSSR HTMLの<head>内に固有メタ・canonicalとJSON-LDを返す", async ({ request }) => {
    const cases = [
      { slug: "accordion", expectTitle: /アコーディオン.*作り方/, expectBody: "accordion-trigger" },
      { slug: "fix-horizontal-overflow", expectTitle: /横スクロールが発生するときの原因と修正方法/, expectBody: "確認すること" },
      { slug: "term-dom", expectTitle: /DOMとは？使い方/, expectBody: "querySelector" },
      { slug: "beginner-details-faq", expectTitle: /実装例・サンプルコード/, expectBody: "summary" },
    ];

    for (const item of cases) {
      const res = await request.get(`/parts/${item.slug}`, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
      });
      expect(res.status()).toBe(200);
      const html = await res.text();
      const head = html.split("</head>")[0] ?? "";
      expect(head).toMatch(new RegExp(`<title>[^<]*${item.expectTitle.source}[^<]*</title>`));
      expect(head).toMatch(new RegExp(`<link[^>]+rel="canonical"[^>]+href="${PUBLIC_ORIGIN}/parts/${item.slug}"`, "i"));
      expect(head).toMatch(/<meta[^>]+name="description"[^>]+content="[^"]{30,}"/i);
      expect(html).toContain(item.expectBody);

      const ldList = extractJsonLd(html);
      expect(ldList.length).toBeGreaterThanOrEqual(1);
      const graph = (ldList[0] as { "@graph"?: Array<{ "@type"?: string; mainEntityOfPage?: string }> })["@graph"] ?? [];
      expect(graph.some((node) => node["@type"] === "BreadcrumbList")).toBe(true);
      expect(graph.some((node) => node["@type"] === "TechArticle" && node.mainEntityOfPage === `${PUBLIC_ORIGIN}/parts/${item.slug}`)).toBe(true);
    }
  });

  test("存在しない /parts と /category は HTTP 404・noindex・誤canonicalなしを返す", async ({ request }) => {
    for (const path of ["/parts/not-a-real-slug-seo-test", "/category/not-a-real-category-seo-test"]) {
      const res = await request.get(path);
      expect(res.status()).toBe(404);
      const html = await res.text();
      expect(html).not.toMatch(/<link[^>]+rel="canonical"[^>]*>/i);
      expect(html).toMatch(/noindex/i);
    }
  });

  test("カテゴリハブ /category/[slug] がSSRで記事一覧・canonical・JSON-LDを返す", async ({ request }) => {
    for (const slug of ["ui-parts", "javascript", "troubleshooting"]) {
      const res = await request.get(`/category/${slug}`);
      expect(res.status()).toBe(200);
      const html = await res.text();
      expect(html).toMatch(new RegExp(`<link[^>]+rel="canonical"[^>]+href="${PUBLIC_ORIGIN}/category/${slug}"`, "i"));
      expect(html).toContain('href="/parts/');

      const ldList = extractJsonLd(html);
      const graph = (ldList[0] as { "@graph"?: Array<{ "@type"?: string }> })["@graph"] ?? [];
      expect(graph.some((node) => node["@type"] === "BreadcrumbList")).toBe(true);
      expect(graph.some((node) => node["@type"] === "CollectionPage")).toBe(true);
    }
  });

  test("初心者・実務ガイド /guide がSSRでFAQ・構造化データ・有効な内部リンクを返す", async ({ request }) => {
    const res = await request.get("/guide");
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toMatch(/<link[^>]+rel="canonical"[^>]+href="https:\/\/aoi-web-parts-zukan\.aoiroymgc\.workers\.dev\/guide"/i);
    expect(html).toContain("Webパーツ・JavaScript逆引きガイド");
    expect(html).toContain('href="/parts/accordion"');
    expect(html).toContain('href="/parts/js-const"');
    expect(html).toContain('href="/parts/fix-null"');
    expect(html).toContain('href="/debug"');

    const ldList = extractJsonLd(html);
    const graph = (ldList[0] as { "@graph"?: Array<{ "@type"?: string }> })["@graph"] ?? [];
    expect(graph.some((node) => node["@type"] === "BreadcrumbList")).toBe(true);
    expect(graph.some((node) => node["@type"] === "LearningResource")).toBe(true);
    expect(graph.some((node) => node["@type"] === "FAQPage")).toBe(true);
  });

  test("トップページ / がSSR HTMLにWebSite構造化データと全13カテゴリ・ガイド導線を持つ", async ({ request, page }) => {
    const res = await request.get("/");
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain('href="/guide"');
    for (const category of seoCategories) {
      expect(html).toContain(`href="/category/${category.slug}"`);
    }
    const ldList = extractJsonLd(html);
    const graph = (ldList[0] as { "@graph"?: Array<{ "@type"?: string; mainEntity?: { "@type"?: string; numberOfItems?: number } }> })["@graph"] ?? [];
    expect(graph.some((node) => node["@type"] === "WebSite")).toBe(true);
    expect(graph.some((node) => node["@type"] === "CollectionPage" && node.mainEntity?.["@type"] === "ItemList" && (node.mainEntity.numberOfItems ?? 0) >= 1054)).toBe(true);

    // トップのハイドレーション警告・Console Errorが出ないこと + SPA詳細パネルから個別ページへの導線
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    await openPart(page, "accordion");
    await expect(page.locator('#preview .detail-actions a[href="/parts/accordion"]')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("/parts/accordion でプレビュー操作・タブ切替・コピー・お気に入り同期・関連リンク遷移ができる", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/parts/accordion");
    await expect(page.locator("h1#detail-title")).toContainText("アコーディオン");
    await expect(page.locator("h1")).toHaveCount(1);

    // Live preview works
    const trigger = page.frameLocator(".playground-frame").locator(".accordion-trigger");
    await expect(trigger).toBeVisible();
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");

    // Copy canonical URL
    await page.getByRole("button", { name: "リンクをコピー" }).click();
    await expect(page.locator(".toast-notice")).toContainText("リンクをコピーしました");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${PUBLIC_ORIGIN}/parts/accordion`);

    // Favorite persists to shared localStorage key
    await page.getByRole("button", { name: "お気に入りに追加" }).click();
    await expect(page.getByRole("button", { name: "保存済み" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("web-parts-zukan:favorites"))).toContain("Accordion");

    // Switch code tab and copy CSS
    await page.getByRole("tab", { name: "CSS" }).click();
    await page.locator(".code-tab-actions button", { hasText: "コピー" }).click();
    await expect(page.locator(".toast-notice")).toContainText("CSSをコピーしました");

    // Related link navigates to another /parts/[slug] page
    const firstRelated = page.locator(".related-parts a.related-part-link").first();
    const nextHref = await firstRelated.getAttribute("href");
    expect(nextHref).toMatch(/^\/parts\/[a-z0-9-]+$/);
    await firstRelated.click();
    await expect(page).toHaveURL(new RegExp(`${nextHref}$`));
    await expect(page.locator("h1#detail-title")).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("トラブル解決の個別ページ /parts/fix-horizontal-overflow で修正後をコピーできる", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/parts/fix-horizontal-overflow");
    await expect(page.locator("h1#detail-title")).toContainText("横スクロールが発生する");
    const afterCode = await page.locator(".comparison-code > div").nth(1).locator("pre code").textContent();
    await page.getByRole("button", { name: "修正後をコピー", exact: true }).click();
    await expect(page.locator(".toast-notice")).toContainText("修正後のコードをコピーしました");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied.replace(/\r\n/g, "\n")).toBe((afterCode ?? "").replace(/\r\n/g, "\n"));
  });

  test("新規SEOページ群が320px・390px・1440px・展開コード・200%拡大・強制カラーで崩れない", async ({ page }) => {
    const paths = ["/guide", "/category/javascript", "/parts/accordion", "/parts/fix-horizontal-overflow", "/debug", "/policy"];
    const viewports = [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ];

    for (const path of paths) {
      const consoleErrors: string[] = [];
      const failedResponses: string[] = [];
      const onConsole = (msg: { type: () => string; text: () => string }) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      };
      const onResponse = (res: { status: () => number; url: () => string }) => {
        if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
      };
      page.on("console", onConsole);
      page.on("response", onResponse);

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await page.goto(path);
        await expect(page.locator("h1")).toBeVisible();
        await expect(page.locator("h1")).toHaveCount(1);
        if (path === "/parts/accordion") {
          const allCodeDetails = page.locator("details.seo-all-code");
          if (await allCodeDetails.count()) {
            await allCodeDetails.locator("summary").click();
            await expect(allCodeDetails).toHaveAttribute("open", "");
          }
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        expect(overflow, `${path} at ${viewport.width}px should not overflow`).toBe(false);
      }

      page.off("console", onConsole);
      page.off("response", onResponse);
      expect(consoleErrors, `${path} console errors`).toEqual([]);
      expect(failedResponses, `${path} failed responses`).toEqual([]);
    }

    // 200% zoom + forced-colors check on /guide and /parts/accordion
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const path of ["/guide", "/parts/accordion"]) {
      await page.goto(path);
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await expect(page.locator("h1")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(overflow, `${path} at 200% zoom should not overflow`).toBe(false);
    }
  });
});
