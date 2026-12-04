import { expect, test } from "@playwright/test";

test("ホバーの装飾とマウス進入を契機にする処理を区別する", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("ボタンにマウスを乗せたら矢印を動かしたい");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "css-transition-duration");
  await input.fill("マウスを乗せたタイミングで関数を実行したい");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "js-event-mouse-enter");
});

test("組み合わせ検索で追加条件の分からない完成例を断定しない", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  const combination = page.getByRole("region", { name: "組み合わせて使う技術" });
  await input.fill("固定ヘッダーでページ内リンクの移動先が隠れる。さらに音の鳴る案内を表示したい");
  await input.press("Enter");
  await expect(combination).toContainText("追加の条件に対応する完成例は特定できませんでした");
  await expect(combination.getByText("条件を満たす実装例")).toHaveCount(0);
  await expect(combination.locator('a[href="#parts/css-scroll-margin"]')).toBeVisible();

  await input.fill("入力するたびに文字数を数え、その後、入力欄から離れたときに検証したい");
  await input.press("Enter");
  await expect(combination.locator('a[href="#parts/js-event-input"]')).toBeVisible();
  await expect(combination.locator('a[href="#parts/js-event-blur"]')).toBeVisible();
  await expect(combination.locator('a[href="#parts/html-maxlength"]')).toHaveCount(0);
});

test("曖昧な入力と矛盾した条件を区別し、掲載済みのAPIを案内する", async ({ page }) => {
  await page.goto("/");
  const input = page.getByRole("combobox", { name: "Webパーツを検索" });
  await input.fill("いい感じ");
  await input.press("Enter");
  await expect(page.getByText("作りたいものや困っている状況をもう少し教えてください。")).toBeVisible();
  await expect(page.locator(".part-card")).toHaveCount(0);

  await input.fill("同じ状態でメニューを表示したいし同時に非表示にしたい");
  await input.press("Enter");
  await expect(page.getByText("同じ対象と条件に対して相反する指定があります。")).toBeVisible();
  await expect(page.locator(".part-card")).toHaveCount(0);

  await input.fill("navigator.clipboard.writeText()を使いたい");
  await input.press("Enter");
  await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "term-clipboard");
});

test("検索Workerの読み込み前から途中入力の候補をキーで選べる", async ({ page }) => {
  let releaseWorker!: () => void;
  const delayWorker = new Promise<void>((resolve) => { releaseWorker = resolve; });
  await page.route(/\/(?:_next\/static\/)?workers\//, async (route) => {
    await delayWorker;
    await route.continue();
  });
  try {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const input = page.getByRole("combobox", { name: "Webパーツを検索" });
    await expect(page.locator('[data-app-ready="true"]')).toBeAttached();
    await input.fill("ふわ");
    const first = page.getByRole("option").first();
    await expect(first).toContainText("ふわっと表示する");
    await input.press("ArrowDown");
    await input.press("Enter");
    await expect(input).toHaveValue("ふわっと表示する");
    releaseWorker();
    await expect(page.locator(".part-card").first()).toHaveAttribute("data-part-slug", "css-fade-in");
  } finally {
    releaseWorker();
  }
});
