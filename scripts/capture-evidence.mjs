import fs from "node:fs/promises";
import { chromium } from "playwright";

const url = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3162").origin;
const directory = process.env.ZUKAN_EVIDENCE_DIR ?? "outputs/quality";
await fs.mkdir(directory, { recursive: true });
const browser = await chromium.launch();
const metrics = [];
try {
  for (const [name, viewport] of [["wide", { width: 1920, height: 1080 }], ["desktop", { width: 1440, height: 1000 }], ["laptop", { width: 1280, height: 900 }], ["tablet", { width: 768, height: 1024 }], ["mobile", { width: 390, height: 844 }], ["compact", { width: 320, height: 740 }]]) {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const requests = new Set();
    const errors = [];
    page.on("request", (request) => {
      const target = new URL(request.url());
      if (target.protocol === "http:" || target.protocol === "https:") requests.add(target.origin + target.pathname);
    });
    page.on("pageerror", (error) => errors.push(error.message));
    const started = performance.now();
    await page.goto(url);
    await page.locator('[data-app-ready="true"]').waitFor();
    const readyMs = Math.round(performance.now() - started);
    await page.screenshot({ path: directory + "/" + name + "-home.png", animations: "disabled" });
    const search = page.getByRole("combobox", { name: "Webパーツを検索" });
    await search.fill("ふわ");
    await page.getByRole("option").first().waitFor();
    await page.screenshot({ path: directory + "/" + name + "-suggest.png", animations: "disabled" });
    await search.fill("なんか横にはみ出る");
    await search.press("Enter");
    await page.locator('[data-part-slug="fix-horizontal-overflow"]').waitFor();
    await page.waitForFunction(() => {
      const title = document.getElementById("parts-title");
      return title && title.getBoundingClientRect().top < 160;
    });
    await page.screenshot({ path: directory + "/" + name + "-results.png", animations: "disabled" });
    await page.goto(url + "/#parts/css-image-overlay");
    await page.locator(".detail-heading h2").filter({ hasText: "画像の上に文字を重ねる" }).waitFor();
    await page.locator("#detail-title").scrollIntoViewIfNeeded();
    await page.screenshot({ path: directory + "/" + name + "-detail.png", animations: "disabled" });
    metrics.push({
      name, viewport, readyMs, browser: browser.version(), errors,
      requests: [...requests], external: [...requests].filter((request) => new URL(request).origin !== new URL(url).origin),
      navigation: await page.evaluate(() => {
        const [entry] = performance.getEntriesByType("navigation");
        return { responseStartMs: Math.round(entry.responseStart), domContentLoadedMs: Math.round(entry.domContentLoadedEventEnd), documentTransferBytes: entry.transferSize, documentDecodedBytes: entry.decodedBodySize };
      }),
      horizontalOverflow: await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
    });
    await context.close();
  }
  await fs.writeFile(directory + "/browser.json", JSON.stringify(metrics, null, 2) + "\n");
  console.log(JSON.stringify(metrics.map(({ requests, ...row }) => ({ ...row, uniqueRequestCount: requests.length })), null, 2));
} finally {
  await browser.close();
}
