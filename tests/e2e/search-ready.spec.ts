import { expect, test } from "@playwright/test";

test("検索の初期化前に入力やネイティブ送信が発生しない", async ({ page }) => {
  let releaseScripts!: () => void;
  const scriptsReady = new Promise<void>((resolve) => { releaseScripts = resolve; });
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() === "script") await scriptsReady;
    await route.continue();
  });
  let navigations = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigations++;
  });
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  const button = page.getByRole("button", { name: "探す", exact: true });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(input).toBeVisible();
    await expect(input).toBeDisabled({ timeout: 1500 });
    await expect(button).toBeDisabled();
    await page.keyboard.press("Enter");
    expect(navigations).toBe(1);
  } finally {
    releaseScripts();
  }

  await expect(input).toBeEnabled();
  await expect(button).toBeEnabled();
  await input.fill("サイズを揃えても写真を引き伸ばしたくない");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "css-object-fit");
  expect(navigations).toBe(1);
});
