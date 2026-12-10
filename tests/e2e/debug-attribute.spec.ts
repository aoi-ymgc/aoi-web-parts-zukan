import { expect, test } from "@playwright/test";

test("attribute exercise stops at the mutation and provides a local TSV", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Debugger.enable");
  await cdp.send("DOM.enable");
  await page.goto("/debug");
  const button = page.getByRole("button", { name: "補足を切り替える" });
  await expect(button).toBeEnabled();
  const panel = page.locator("#attribute-panel");
  await expect(panel).toBeHidden();
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#attribute-panel" });
  expect(nodeId).not.toBe(0);
  await cdp.send("DOMDebugger.setDOMBreakpoint", { nodeId, type: "attribute-modified" });
  const pause = new Promise<string[]>((resolve, reject) => {
    cdp.once("Debugger.paused", async event => {
      const answer = [event.reason, ...event.callFrames.slice(0, 2).map(frame => frame.functionName)];
      try {
        await cdp.send("DOMDebugger.removeDOMBreakpoint", { nodeId, type: "attribute-modified" });
        await cdp.send("Debugger.resume");
        resolve(answer);
      } catch (error) { reject(error); }
    });
  });
  const [frames] = await Promise.all([pause, button.press("Enter")]);
  expect(frames).toEqual(["DOM", "applyPanelVisibility", "toggleAttributePanel"]);
  await expect(panel).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await button.press("Space");
  await expect(panel).toBeHidden();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await cdp.detach();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /Excel用の動作確認/ }).click()]);
  expect(download.suggestedFilename()).toBe("debug-checklist.tsv");
  const tsv = await page.request.get("/debug-checklist.tsv");
  expect(tsv.ok()).toBe(true);
  const lines = (await tsv.text()).trim().split(/\r?\n/);
  expect(lines.map(line => line.split("\t").length)).toEqual([8, 8]);
  expect(lines[0]).toContain("期待結果\t実際の結果");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
