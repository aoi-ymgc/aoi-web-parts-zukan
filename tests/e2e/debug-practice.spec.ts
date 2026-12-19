import { expect, test } from "@playwright/test";

test("debug practice works by keyboard at 320px and loads no third-party resources", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 790 });
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", request => { if (new URL(request.url()).origin !== new URL(baseURL!).origin) requests.push(request.url()); });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/debug");
  await expect(page.getByRole("heading", { name: "実務デバッグ練習", exact: true })).toBeVisible();
  const add = page.getByRole("button", { name: "数量を追加" });
  await expect(add).toBeEnabled();
  await add.focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#trace-count")).toHaveText("1");

  const broken = page.getByRole("button", { name: "調査対象を押す" });
  const fixed = page.getByRole("button", { name: "修正例を押す" });
  for (let i = 1; i <= 3; i++) {
    await broken.click();
    await fixed.click();
    await expect(page.locator("#duplicate-count")).toHaveText(String(i * 2));
    await expect(page.locator("#stable-count")).toHaveText(String(i));
  }
  const answer = page.getByText("初期化のたびに", { exact: false });
  await expect(answer).toBeHidden();
  await page.getByText("解答と修正後の検証").click();
  await expect(answer).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.reload();
  await expect(page.locator("#duplicate-count")).toHaveText("0");
  await expect(page.locator("#stable-count")).toHaveText("0");
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test("practice and searchable DevTools entries link both ways", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "デバッグ練習", exact: true }).click();
  await expect(page).toHaveURL(/\/debug$/);
  await page.getByRole("link", { name: "Call Stack の読み方" }).click();
  await expect(page).toHaveURL(/\/parts\/js-devtools-call-stack$/);
  await expect(page.getByRole("heading", { name: /どの関数から呼ばれたかをたどる.*DevTools Call Stack/ })).toBeVisible();
  await page.getByRole("link", { name: "実際に操作できるデバッグ練習へ" }).click();
  await expect(page).toHaveURL(/\/debug$/);
  await expect(page.getByRole("button", { name: "数量を追加" })).toBeEnabled();
});

test("the Sources debugger can read the count and the actual synchronous call stack", async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send("Debugger.enable");
  let actualUrl = "";
  session.on("Debugger.scriptParsed", event => {
    if (event.url.endsWith("/practice-debug.js")) actualUrl = event.url;
  });
  await page.goto("/debug");
  const add = page.getByRole("button", { name: "数量を追加" });
  await expect(add).toBeEnabled();
  expect(actualUrl).toContain("/practice-debug.js");
  const body = await (await page.request.get(actualUrl)).text();
  const lineNumber = body.split(/\r?\n/).findIndex(line => line.includes("traceCount.textContent = String(next)"));
  expect(lineNumber).toBeGreaterThan(0);
  const pause = new Promise<{ names: string[]; value: unknown }>((resolve, reject) => {
    session.once("Debugger.paused", async event => {
      try {
        const value = await session.send("Debugger.evaluateOnCallFrame", { callFrameId: event.callFrames[0].callFrameId, expression: "next", throwOnSideEffect: true, returnByValue: true });
        resolve({ names: event.callFrames.slice(0, 2).map(frame => frame.functionName), value: value.result.value });
      } catch (error) { reject(error); }
      finally { await session.send("Debugger.resume"); }
    });
  });
  const breakpoint = await session.send("Debugger.setBreakpointByUrl", { url: actualUrl, lineNumber });
  expect(breakpoint.locations.length).toBeGreaterThan(0);
  const [actual] = await Promise.all([pause, add.click()]);
  expect(actual).toEqual({ names: ["showQuantity", "onQuantityClick"], value: 1 });
  await expect(page.locator("#trace-count")).toHaveText("1");
  await session.detach();
});
