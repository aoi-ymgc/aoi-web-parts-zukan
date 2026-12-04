import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const roots = process.argv.slice(2);
if (!roots.length) throw new Error("Pass one or more build URLs.");
const directory = process.env.ZUKAN_EVIDENCE_DIR ?? "outputs/quality/v26/browser";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const samples = [];
const throttle = Number(process.env.ZUKAN_CPU_THROTTLE ?? 4);
const widths = process.env.ZUKAN_CAPTURE_WIDTHS?.split(",").map(Number) ?? [1440, 390];
try {
  for (const [index, root] of roots.entries()) {
    const url = new URL(root);
    for (const width of widths) {
      const context = await browser.newContext({ viewport: { width, height: 844 } });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
      const start = performance.now();
      const origins = new Set();
      const errors = [];
      let workerCreatedMs = null;
      page.on("worker", () => { workerCreatedMs ??= performance.now() - start; });
      page.on("request", (request) => {
        const target = new URL(request.url());
        if (["http:", "https:"].includes(target.protocol)) origins.add(target.origin);
      });
      page.on("pageerror", (error) => errors.push(error.message));
      const response = await page.goto(url.href, { waitUntil: "domcontentloaded" });
      const domReadyMs = performance.now() - start;
      await page.locator('[data-app-ready="true"]').waitFor({ timeout: 90_000 });
      const appReadyMs = performance.now() - start;
      const search = page.getByRole("combobox", { name: "Webパーツを検索" });
      const inputAt = performance.now();
      await search.fill("ふわ");
      await page.getByRole("option").first().waitFor({ timeout: 90_000 });
      const firstSuggestionMs = performance.now() - inputAt;
      const metrics = await page.evaluate(() => {
        const navigation = performance.getEntriesByType("navigation")[0];
        const resources = performance.getEntriesByType("resource");
        return { initialBytes: navigation.transferSize + resources.reduce((sum, entry) => sum + entry.transferSize, 0),
          workerFetch: resources.filter((entry) => entry.name.includes("/workers/")).map((entry) => ({
            durationMs: entry.duration >= 0 ? entry.duration : null, bytes: entry.transferSize,
          })),
          overflow: document.documentElement.scrollWidth > innerWidth };
      });
      samples.push({ version: response.headers()["x-web-parts-version"], width, browser: browser.version(), throttle,
        domReadyMs: Math.round(domReadyMs), appReadyMs: Math.round(appReadyMs), workerCreatedMs: workerCreatedMs === null ? null : Math.round(workerCreatedMs),
        firstSuggestionMs: Math.round(firstSuggestionMs), external: [...origins].filter((origin) => origin !== url.origin), errors, ...metrics });
      await page.screenshot({ path: directory + "/" + index + "-" + width + "-suggest.png", animations: "disabled" });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile(directory + "/browser-timing.json", JSON.stringify(samples, null, 2) + "\n");
console.log(JSON.stringify(samples, null, 2));
