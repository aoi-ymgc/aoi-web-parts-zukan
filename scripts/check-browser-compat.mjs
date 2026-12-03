import { firefox, webkit } from "playwright";

const base = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3162");
const results = [];
for (const [name, runtime] of [["Firefox", firefox], ["WebKit", webkit]]) {
  let browser;
  try {
    browser = await runtime.launch();
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/#parts", base).href);
    await page.locator('[data-app-ready="true"]').waitFor();
    const input = page.getByRole("combobox");
    await input.fill("ふわ");
    await page.getByRole("option").first().waitFor();
    await input.press("ArrowDown");
    await input.press("Enter");
    await page.locator('[data-part-slug="css-fade-in"]').first().waitFor();
    await page.goto(new URL("/#parts/html-details", base).href);
    await page.locator('[data-detail-slug="html-details"]').waitFor();
    const frame = page.frameLocator(".playground-frame");
    await frame.locator("summary").click();
    const open = await frame.locator("details").getAttribute("open");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    if (open === null || overflow || errors.length) throw new Error(JSON.stringify({ open, overflow, errors }));
    results.push({ browser: name, version: browser.version(), result: "passed" });
  } catch (error) {
    results.push({ browser: name, result: "failed", message: error.message });
  } finally {
    await browser?.close();
  }
}
console.log(JSON.stringify(results, null, 2));
if (results.some(({ result }) => result !== "passed")) process.exitCode = 1;
