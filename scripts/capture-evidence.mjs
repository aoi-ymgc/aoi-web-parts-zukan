import fs from "node:fs/promises";
import { chromium } from "playwright";

const url = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3162").origin;
const directory = process.env.ZUKAN_EVIDENCE_DIR ?? "outputs/quality";
await fs.mkdir(directory, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const metrics = [];
const slowdown = Number(process.env.ZUKAN_CPU_THROTTLE ?? 1);
const viewports = [["wide", { width: 1920, height: 1080 }], ["desktop", { width: 1440, height: 1000 }], ["laptop", { width: 1280, height: 900 }], ["desktop-1024", { width: 1024, height: 768 }], ["tablet", { width: 768, height: 1024 }], ["mobile", { width: 390, height: 844 }], ["mobile-360", { width: 360, height: 780 }], ["compact", { width: 320, height: 740 }]];
try {
  for (const [name, viewport] of viewports) {
    if (slowdown > 1 && !["desktop", "mobile"].includes(name)) continue;
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await context.newPage();
    if (slowdown > 1) {
      const devtools = await context.newCDPSession(page);
      await devtools.send("Emulation.setCPUThrottlingRate", { rate: slowdown });
    }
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
    const initialResources = await page.evaluate(() => {
      const [document] = performance.getEntriesByType("navigation");
      const resources = performance.getEntriesByType("resource");
      return {
        transfers: resources.length + 1,
        bytes: document.transferSize + resources.reduce((total, item) => total + item.transferSize, 0),
      };
    });
    await page.screenshot({ path: directory + "/" + name + "-home.png", animations: "disabled" });
    const search = page.getByRole("combobox", { name: "Webパーツを検索" });
    const firstInput = performance.now();
    await search.fill("ふわ");
    await page.getByRole("option").first().waitFor();
    const firstSuggestionsMs = Math.round(performance.now() - firstInput);
    await page.screenshot({ path: directory + "/" + name + "-suggest.png", animations: "disabled" });
    await search.fill("なんか横にはみ出る");
    await search.press("Enter");
    await page.locator('[data-part-slug="fix-horizontal-overflow"]').waitFor();
    await page.waitForFunction(() => {
      const title = document.getElementById("parts-title");
      return title && title.getBoundingClientRect().top < 160;
    });
    await page.screenshot({ path: directory + "/" + name + "-results.png", animations: "disabled" });
    if (["desktop", "mobile"].includes(name)) {
      await search.fill("スマホのときだけ下にふわっとボタンを出したい");
      const combination = page.getByRole("region", { name: "組み合わせて使う技術" });
      await combination.waitFor();
      await combination.screenshot({ path: directory + "/" + name + "-combination.png", animations: "disabled" });
    }
    await search.blur();
    await page.goto(url + "/#parts/css-image-overlay");
    await page.locator(".detail-heading h2").filter({ hasText: "画像の上に文字を重ねる" }).waitFor();
    await page.locator(".playground-frame").waitFor();
    await page.locator("#detail-title").scrollIntoViewIfNeeded();
    await page.screenshot({ path: directory + "/" + name + "-detail.png", animations: "disabled" });
    metrics.push({
      name, viewport, readyMs, firstSuggestionsMs, initialResources, cpuSlowdown: slowdown, browser: browser.version(), errors,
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
