import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { partCatalog } from "../data/catalog.ts";
import { getLegacySample } from "../samples/legacy.ts";
import { createSafePreviewDocument } from "../samples/preview.ts";
import { variants, variantCode } from "../samples/variants.ts";

const directory = process.env.ZUKAN_EVIDENCE_DIR ?? "outputs/quality/samples";
const browser = await chromium.launch();
const samples = partCatalog.flatMap((part) => {
  if (!part.entry) return [{ id: part.slug, source: getLegacySample(part), legacy: true }];
  if (part.entry.kind === "sample") return [{ id: part.slug, source: compiled(part.entry.code), legacy: false, expected: part.entry.expected }];
  return [];
});
for (const [slug, choices] of Object.entries(variants)) {
  choices.forEach((choice, index) => samples.push({ id: slug + "-variant-" + (index + 1), source: compiled(variantCode(choice)), legacy: false }));
}

function compiled({ html = "", css = "", javascript = "" }) {
  return html + (css ? "<style>" + css + "</style>" : "") + (javascript ? "<script>" + javascript + "</script>" : "");
}

const escape = (value) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const filters = process.argv.slice(2);
const selected = filters.length ? samples.filter((sample) => filters.includes(sample.id)) : samples;
const report = [];
try {
  for (const width of [355, 700]) {
    const destination = directory + "/" + width;
    await mkdir(destination, { recursive: true });
    const context = await browser.newContext({ viewport: { width, height: 335 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const failures = [];
    const requests = [];
    page.on("pageerror", (error) => failures.push(error.message));
    await page.route(/^https?:/, (route) => {
      requests.push(new URL(route.request().url()).origin);
      return route.abort();
    });
    for (const item of selected) {
      failures.length = 0;
      requests.length = 0;
      const source = createSafePreviewDocument(item.source, item.legacy);
      await page.setContent('<body style="margin:0"><iframe aria-label="Sample" sandbox="allow-scripts" style="width:100%;height:331px;border:0" srcdoc="' + escape(source) + '"></iframe>', { waitUntil: "load" });
      const frame = page.frames()[1];
      await frame.locator("body").waitFor();
      const result = frame.locator("output:is(#example-result,#result)").first();
      const expectsOutput = item.expected && await result.count();
      if (expectsOutput) {
        await result.filter({ hasText: /\S/ }).waitFor({ timeout: 1500 }).catch(() => {});
      }
      const rendered = await frame.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth || document.body.scrollWidth > innerWidth,
        output: document.querySelector("output:is(#example-result,#result)")?.textContent ?? null,
        heading: document.querySelector("h1,h2,h3")?.textContent ?? null,
      }));
      const path = destination + "/" + item.id + ".png";
      await page.locator("iframe").screenshot({ path, animations: "disabled", timeout: 8000 });
      report.push({ width, id: item.id, ...rendered, errors: [...failures], requests: [...requests],
        expectedOutput: expectsOutput ? item.expected : null,
        outputMatches: expectsOutput ? rendered.output?.replaceAll("\n", " / ") === item.expected : null });
    }
    await context.close();
    const sheet = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
    for (let offset = 0; offset < selected.length; offset += 24) {
      const batch = selected.slice(offset, offset + 24);
      const items = await Promise.all(batch.map(async ({ id }) => {
        const bytes = await readFile(destination + "/" + id + ".png");
        return '<figure><img alt="" src="data:image/png;base64,' + bytes.toString("base64") + '"><figcaption>' + escape(id) + '</figcaption></figure>';
      }));
      await sheet.setContent('<style>body{margin:12px;display:grid;grid-template-columns:repeat(6,1fr);gap:10px;font:13px system-ui;background:#eef1ee}figure{margin:0;background:white;border:1px solid #c8d0c8;min-width:0}img{width:100%;height:190px;object-fit:contain;object-position:top}figcaption{padding:4px 8px;overflow-wrap:anywhere}</style>' + items.join(""));
      await sheet.screenshot({ path: directory + "/contact-" + width + "-" + String(1 + offset / 24).padStart(2, "0") + ".png", fullPage: true });
    }
    await sheet.close();
  }
  await writeFile(directory + "/report.json", JSON.stringify(report, null, 2) + "\n");
  const flagged = report.filter((row) => row.overflow || row.errors.length || row.requests.length || row.outputMatches === false);
  console.log(JSON.stringify({ browser: browser.version(), samples: selected.length, renders: report.length, flagged }, null, 2));
} finally {
  await browser.close();
}
