import { expect, test } from "@playwright/test";
import { openPart, waitForApp } from "../helpers/page";

const DEFAULT_TITLE = "Webパーツ図鑑｜Web制作の逆引き辞典";
const DEFAULT_DESCRIPTION =
  "作りたい見た目や動き、困っている症状から、HTML・CSS・JavaScriptと実装例を探すWeb制作の逆引き辞典。";

test.describe("Phase 4.1 検索の耐障害性", () => {
  test("Workerが無応答でもタイムアウト後にメインスレッド代替へ1回だけ切替えて検索を完了する", async ({ page }) => {
    test.setTimeout(25_000);
    await page.addInitScript(() => {
      let constructed = 0;
      window.Worker = class SilentHangWorker {
        constructor() {
          constructed += 1;
          (window as unknown as { __workerConstructed: number }).__workerConstructed = constructed;
        }
        addEventListener() {}
        removeEventListener() {}
        postMessage() {}
        terminate() {
          (window as unknown as { __workerTerminated: boolean }).__workerTerminated = true;
        }
      } as unknown as typeof window.Worker;
    });

    await page.goto("/");
    await waitForApp(page);
    const input = page.getByRole("combobox", { name: "Webパーツを検索" });
    await input.fill("なんか横にはみ出る");
    await input.press("Enter");
    await expect(page.locator(".result-count")).toContainText("検索中");

    // Falls back once after the cold worker timeout (~6s) and resolves normally
    await expect(page.locator(".result-count")).toContainText("件", { timeout: 12_000 });
    await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "fix-horizontal-overflow");
    const stats = await page.evaluate(() => ({
      constructed: (window as unknown as { __workerConstructed?: number }).__workerConstructed ?? 0,
      terminated: (window as unknown as { __workerTerminated?: boolean }).__workerTerminated ?? false,
    }));
    expect(stats.constructed).toBe(1);
    expect(stats.terminated).toBe(true);
  });

  test("Workerと代替検索の両方が失敗した場合は有限時間でエラー表示し、復旧後に再試行できる", async ({ page }) => {
    let blockWorker = true;
    let blockFallback = false;
    await page.route("**/_next/static/workers/**", (route) => (blockWorker ? route.abort("failed") : route.continue()));
    await page.route("**/_next/static/chunks/**", (route) => (blockFallback ? route.abort("failed") : route.continue()));

    await page.goto("/");
    await waitForApp(page);
    blockFallback = true;
    const input = page.getByRole("combobox", { name: "Webパーツを検索" });
    await input.fill("なんか横にはみ出る");
    await input.press("Enter");

    await expect(page.locator(".result-count")).toContainText("検索を読み込めませんでした", { timeout: 10_000 });
    const alertBox = page.locator(".search-error[role='alert']");
    await expect(alertBox).toBeVisible();
    await expect(page.locator(".empty-result:not(.search-error)")).toHaveCount(0);

    blockWorker = false;
    blockFallback = false;
    await alertBox.getByRole("button", { name: "もう一度試す" }).click();
    await expect(page.locator(".result-count")).toContainText("件", { timeout: 10_000 });
    await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "fix-horizontal-overflow");
  });

  test("速い連続入力時に古いWorker応答が新しい検索結果を上書きしない", async ({ page }) => {
    await page.addInitScript(() => {
      window.Worker = class OutOfOrderWorker {
        private listeners = new Set<(event: MessageEvent) => void>();
        addEventListener(type: string, cb: EventListenerOrEventListenerObject) {
          if (type === "message" && typeof cb === "function") this.listeners.add(cb as (event: MessageEvent) => void);
        }
        removeEventListener(type: string, cb: EventListenerOrEventListenerObject) {
          if (type === "message" && typeof cb === "function") this.listeners.delete(cb as (event: MessageEvent) => void);
        }
        postMessage(msg: { kind: string; id?: number; query?: string }) {
          if (msg.kind !== "query") return;
          const isOld = msg.query === "モーダル";
          const delay = isOld ? 350 : 30;
          const slug = isOld ? "modal" : "accordion";
          window.setTimeout(() => {
            const event = new MessageEvent("message", {
              data: {
                id: msg.id,
                results: [{ slug, score: 100, reason: "テスト", relevance: "exact" }],
                suggestions: [],
                alternatives: [],
                combination: undefined,
              },
            });
            for (const fn of this.listeners) fn(event);
          }, delay);
        }
        terminate() {}
      } as unknown as typeof window.Worker;
    });

    await page.goto("/");
    await waitForApp(page);
    const input = page.getByRole("combobox", { name: "Webパーツを検索" });
    await input.fill("モーダル");
    await input.fill("アコーディオン");
    await input.press("Enter");

    await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "accordion");
    await page.waitForTimeout(500);
    await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "accordion");
  });
});

test.describe("Phase 4.1 コピー・修正後コピー・下書き保護", () => {
  test("空タブと空白のみの下書きはコピー不可で既存クリップボードを壊さず、非空と拒否時も正しく扱う", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openPart(page, "toggle");
    await page.evaluate(() => navigator.clipboard.writeText("SENTINEL_KEEP_ME"));

    // Empty JS tab on toggle
    await page.getByRole("tab", { name: "JavaScript" }).click();
    const copyBtn = page.locator(".code-tab-actions button", { hasText: "コピー" });
    await expect(copyBtn).toBeDisabled();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("SENTINEL_KEEP_ME");

    // Whitespace-only draft is also blocked from copying
    await page.getByRole("button", { name: "コピー用下書きを編集", exact: true }).click();
    await page.locator("#code-editor").fill("   \n\t  ");
    await expect(copyBtn).toBeDisabled();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("SENTINEL_KEEP_ME");

    // Non-empty HTML tab copies verbatim with indentation preserved
    await page.getByRole("tab", { name: "HTML" }).click();
    await expect(copyBtn).toBeEnabled();
    await copyBtn.click();
    const copiedHtml = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedHtml).toContain('role="switch"');

    // Copy all copies full standalone HTML document
    await page.getByRole("button", { name: "すべてコピー", exact: true }).click();
    const copiedAll = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedAll).toMatch(/^<!doctype html>/);
    expect(copiedAll).toContain('role="switch"');

    // Clipboard rejection does not show success toast
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error("permission denied")) },
      });
    });
    await copyBtn.click();
    await expect(page.locator(".toast-notice")).toContainText("コピーできませんでした");
    await expect(page.locator(".toast-notice")).not.toContainText("HTMLをコピーしました");
  });

  test("トラブル解決記事の「修正後をコピー」は表示中のentry.afterと完全一致し記事間で混同しない", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const normalizeLf = (s: string) => s.replace(/\r\n/g, "\n");
    const copiedBySlug: Record<string, string> = {};

    for (const slug of ["fix-horizontal-overflow", "fix-flex-min-width"]) {
      await openPart(page, slug);
      const afterDisplayed = await page.locator(".comparison-code > div").nth(1).locator("pre code").textContent();
      expect(afterDisplayed?.trim().length).toBeGreaterThan(0);

      const btn = page.getByRole("button", { name: "修正後をコピー", exact: true });
      await expect(btn).toBeEnabled();
      await btn.click();
      await expect(page.locator(".toast-notice")).toContainText("修正後のコードをコピーしました");

      const clipboard = await page.evaluate(() => navigator.clipboard.readText());
      expect(normalizeLf(clipboard)).toBe(normalizeLf(afterDisplayed!));
      expect(clipboard).not.toMatch(/postMessage|MutationObserver|preview-error|detail-lab/);
      copiedBySlug[slug] = clipboard;
    }
    expect(copiedBySlug["fix-horizontal-overflow"]).not.toBe(copiedBySlug["fix-flex-min-width"]);
  });

  test("コピー用下書きは入口で説明され、終了→再編集・プレビューリセット・切替キャンセルで失われない", async ({ page }) => {
    await openPart(page, "accordion");
    await expect(page.locator(".sample-copy-note")).toContainText("コピー用下書き");
    await expect(page.locator(".sample-copy-note")).toContainText("見本は元のサンプル");

    const editBtn = page.getByRole("button", { name: "コピー用下書きを編集", exact: true });
    await expect(editBtn).toBeVisible();
    const iframe = page.locator(".interactive-panel iframe");
    const originalSrcDoc = await iframe.getAttribute("srcdoc");

    await editBtn.click();
    const editor = page.locator("#code-editor");
    const customDraft = "  <div class=\"my-draft\">残る下書き</div>";
    await editor.fill(customDraft);
    await expect(iframe).toHaveAttribute("srcdoc", originalSrcDoc!);

    // Close editor and reopen: draft must be preserved!
    await page.getByRole("button", { name: "下書き編集を閉じる", exact: true }).click();
    await expect(page.locator(".code-editor-label")).toContainText("コピー用下書きを保持中");
    await page.getByRole("button", { name: "コピー用下書きを再開", exact: true }).click();
    await expect(editor).toHaveValue(customDraft);

    // Preview reset must NOT wipe the draft!
    await page.getByRole("button", { name: /プレビューを初期状態に戻す/ }).click();
    await expect(editor).toHaveValue(customDraft);

    // Tab reset can be undone with 1 click
    await page.getByRole("button", { name: "編集中のコードを初期コードへ戻す" }).click();
    await expect(editor).toHaveValue(/accordion-trigger/);
    await page.getByRole("button", { name: "戻した下書きを復元", exact: true }).click();
    await expect(editor).toHaveValue(customDraft);

    // Switching variant while dirty prompts confirm; dismissing keeps draft & variant
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByLabel("サンプル", { exact: true }).selectOption({ label: "実務版・来店予約のFAQ" });
    await expect(page.getByLabel("サンプル", { exact: true })).toHaveValue("-1");
    await expect(editor).toHaveValue(customDraft);

    // Accepting confirm switches variant cleanly
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByLabel("サンプル", { exact: true }).selectOption({ label: "実務版・来店予約のFAQ" });
    await expect(page.getByLabel("サンプル", { exact: true })).toHaveValue("1");
  });
});

test.describe("Phase 4.1 見出し・動的メタ・404・サイトマップ", () => {
  test("トップ・直リンク・一覧→詳細・関連記事・戻る・初回アコーディオンでh1と動的メタが同期する", async ({ page }) => {
    const getDesc = () => page.locator('meta[name="description"]').getAttribute("content");

    // Top view must keep general title & description (not Accordion)
    await page.goto("/");
    await waitForApp(page);
    await expect(page).toHaveTitle(DEFAULT_TITLE);
    expect(await getDesc()).toBe(DEFAULT_DESCRIPTION);

    // Direct link to default slug (accordion)
    await openPart(page, "accordion");
    await expect(page).toHaveTitle("Accordion（アコーディオン）とは？｜Webパーツ図鑑");
    expect(await getDesc()).toContain("Accordion（アコーディオン）");
    await expect(page.locator("#preview h1#detail-title")).toBeVisible();
    await expect(page.locator("h1:visible")).toHaveCount(1);

    // Navigate via related part
    await page.locator(".related-parts button").first().click();
    await expect(page).toHaveURL(/#parts\/(?!accordion$)/);
    const relatedTitle = await page.title();
    expect(relatedTitle).not.toBe(DEFAULT_TITLE);
    expect(relatedTitle).not.toContain("Accordion");
    expect(await getDesc()).not.toContain("Accordion（アコーディオン）");

    // Back to list restores general metadata
    await page.locator(".detail-breadcrumb a").click();
    await expect(page).toHaveTitle(DEFAULT_TITLE);
    expect(await getDesc()).toBe(DEFAULT_DESCRIPTION);

    // Direct link to modal -> back to list
    await openPart(page, "modal");
    await expect(page).toHaveTitle("Modal（モーダル）とは？｜Webパーツ図鑑");
    expect(await getDesc()).toContain("Modal（モーダル）");
    await expect(page.locator("#preview h1#detail-title")).toBeVisible();
    await page.locator(".detail-breadcrumb a").click();
    await expect(page).toHaveTitle(DEFAULT_TITLE);
    expect(await getDesc()).toBe(DEFAULT_DESCRIPTION);
  });

  test("404はHTTP 404・専用タイトル・トップへの誤canonicalなし、/debugは200・固有canonical・sitemap収録", async ({ request }) => {
    const res404 = await request.get("/non-existent-phase41-check");
    expect(res404.status()).toBe(404);
    const html404 = await res404.text();
    expect(html404).toContain("ページが見つかりませんでした");
    expect(html404).toMatch(/<title>[^<]*ページが見つかりませんでした[^<]*<\/title>/);
    expect(html404).not.toMatch(/<link[^>]+rel="canonical"[^>]*>/i);

    const resDebug = await request.get("/debug");
    expect(resDebug.status()).toBe(200);
    const htmlDebug = await resDebug.text();
    expect(htmlDebug).toMatch(/<link[^>]+rel="canonical"[^>]+href="https:\/\/aoi-web-parts-zukan\.aoiroymgc\.workers\.dev\/debug"/i);

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("<loc>https://aoi-web-parts-zukan.aoiroymgc.workers.dev/</loc>");
    expect(sitemap).toContain("<loc>https://aoi-web-parts-zukan.aoiroymgc.workers.dev/debug</loc>");
    expect(sitemap).toContain("<loc>https://aoi-web-parts-zukan.aoiroymgc.workers.dev/policy</loc>");
    expect(sitemap).not.toContain("#");
  });
});
