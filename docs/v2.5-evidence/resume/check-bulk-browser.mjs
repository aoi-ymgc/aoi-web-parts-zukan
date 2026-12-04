import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { chromium } from "playwright";
import { partCatalog } from "../../../data/catalog.ts";

const site = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3162");
const evidencePath = process.argv[2] ?? "bulk-browser.json";
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const started = performance.now();
const checked = [];
const previewChecks = [];
const failures = [];
try {
  const page = await browser.newPage();
  await page.goto(site.href);
  await page.locator('[data-app-ready="true"]').waitFor();
  for (const { name, slug, entry } of partCatalog) {
    const sample = !entry || entry.kind === "sample";
    await page.evaluate((target) => { location.hash = "#parts/" + target; }, slug);
    await page.waitForFunction(({ name, slug, sample }) => {
      const detail = document.querySelector("#preview");
      const visible = (node) => !!node?.getClientRects().length;
      if (detail?.dataset.detailSlug !== slug || !visible(detail) ||
          !detail.querySelector(".detail-heading h2")?.textContent.includes(name)) return false;
      return sample
        ? visible(detail.querySelector(".interactive-panel iframe")) &&
          visible(detail.querySelector('[role="tablist"][aria-label="コードの種類"]'))
        : visible(detail.querySelector(".static-example"));
    }, { name, slug, sample }, { timeout: 10_000 });
    checked.push(slug);
    if (entry?.kind !== "sample") continue;
    const requiresOutput = entry.code.html?.includes("id='result'") ?? false;
    const frame = page.locator('#preview iframe').first().contentFrame();
    try {
      await frame.locator("body").waitFor({ state: "attached", timeout: 5000 });
      if (requiresOutput) {
        const expected = entry.expected.replaceAll(" / ", " ");
        await frame.locator("#result").filter({ hasText: expected }).waitFor({ timeout: 5000 });
        const normalize = (value) => value.replace(/\s+/gu, " ").trim();
        assert.equal(normalize(await frame.locator("#result").innerText()), normalize(expected));
      }
      assert.equal(await frame.locator("#preview-error").isVisible(), false, slug);
      previewChecks.push({ slug, requiresOutput });
    } catch (error) {
      failures.push({ slug, message: error.message });
    }
  }
} finally {
  const summary = {
    browser: browser.version(), expectedRoutes: partCatalog.length, checkedRoutes: checked.length,
    previewChecks: previewChecks.length, assertedOutputs: previewChecks.filter(({ requiresOutput }) => requiresOutput).length,
    totalMs: Math.round(performance.now() - started), failures,
  };
  console.log(JSON.stringify(summary));
  await mkdir(dirname(evidencePath), { recursive: true });
  await writeFile(evidencePath, JSON.stringify({
    ...summary, routeSlugs: checked, previewSlugs: previewChecks.map(({ slug }) => slug),
  }, null, 2) + "\n");
  await browser.close();
}
if (failures.length) process.exitCode = 1;
