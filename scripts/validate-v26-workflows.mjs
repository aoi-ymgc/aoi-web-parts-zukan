import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const scenarios = [
  ["開いた直後に表示を動かす", "ページを開いたときにアニメーションさせたい", "js-event-dom-ready"],
  ["カードのホバー", "カードにマウスを乗せたら強調したい", "css-selector-hover"],
  ["マウス離脱", "マウスを離したら元に戻したい", "js-event-mouse-leave"],
  ["カードから下へ移動", "カードを押したら下まで移動したい", "js-scroll-into-view"],
  ["カードの選択状態", "選んだカードだけ色を変えたい", "js-practice-state"],
  ["選択内容でCTA更新", "選んだカードによってボタンを変えたい", "js-practice-cta"],
  ["CTAの矢印", "ボタンにマウスを乗せたら矢印を動かしたい", "css-transition-duration"],
  ["案内の小窓を開く", "クリックしたらポップアップを出したい", "js-practice-modal"],
  ["案内の小窓を閉じる", "バツを押したら閉じたい", "js-practice-modal"],
  ["説明パネルを切り替える", "タブで説明を切り替えたい", "js-practice-tab"],
  ["追従CTAの表示", "途中までスクロールしたらボタンを固定したい", "js-practice-cta"],
  ["注意の開閉記号", "プラスの色を変えたい", "js-practice-accordion"],
  ["注意の開閉", "プラスを押したら注意事項を開きたい", "js-practice-accordion"],
  ["現在のセクションを知る", "スクロールで閲覧中の見出しを判定", "js-practice-scrollspy"],
  ["右側の目次から移動", "右側のメニューから指定位置に移動したい", "scroll-linked-page"],
  ["上部ナビの同期", "スクロールに合わせて上のタブを変えたい", "scroll-linked-page"],
  ["上部ナビから移動", "離れた見出しへなめらかに飛びたい", "js-scroll-into-view"],
  ["閲覧位置で配色を変更", "ページの場所に応じて背景色を変えたい", "scroll-linked-page"],
  ["背景色の遷移", "背景色をゆっくり切り替えたい", "js-practice-theme"],
  ["一括同期", "ナビと背景色とボタンをまとめて変えたい", "style-selection-lp"],
  ["独自のdata属性", "data-activeの使い方を知りたい", "js-practice-data"],
  ["テーマのキー", "data-themeとは何か", "js-practice-theme"],
  ["データ読み取り", "datasetで値を取得したい", "js-practice-data"],
  ["状態を管理", "currentStyleを管理したい", "js-practice-state"],
  ["共通関数の意味", "複数の処理を一つの関数にまとめたい", "js-practice-sync"],
  ["独自の開く関数", "openModalという関数は何をしているのか", "js-practice-modal"],
  ["CTA更新関数", "updateCTAの作り方を知りたい", "js-practice-cta"],
  ["スクロールとクリックの競合", "スクロールとクリックの処理が競合する", "js-practice-sync"],
  ["二重初期化", "JavaScriptが二重に動く", "fix-double-event"],
  ["企業向け紹介LP", "企業向けの案内に比較表とよくある質問と固定ボタン", "service-introduction-lp"],
  ["確認画面つきフォーム", "戻ると前の入力が残るステップフォーム", "multi-step-application"],
  ["メガメニュー", "ナビを押すと横長の面に全分類が出る", "mega-menu"],
  ["フレックスの余白", "ボタンの外側には余白を足さず隣同士の間だけ空ける", "css-gap"],
  ["固定ヘッダーと移動先", "固定ヘッダーにリンク先が隠れる", "css-scroll-margin"],
  ["スマートフォンのホバー", "スマホでHover状態が残る", "fix-touch-hover"],
  ["data属性のfalse", "データ属性のfalseが効かない", "fix-dataset-string"],
  ["本文の追従がちらつく", "固定ボタンの出現で本文がずれる", "fix-hidden-cta"],
  ["DOMがない場合", "ページによってボタンが無く同じJSが失敗する", "fix-null"],
].map(([scenario, query, expected]) => ({ scenario, query, expected }));

const directory = process.env.ZUKAN_EVIDENCE_DIR ?? "outputs/quality/v26";
const base = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3165";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport:{ width:1440, height:1000 }, permissions:["clipboard-read","clipboard-write"] });
const page = await context.newPage();
const result = [];
try {
  for (const task of scenarios) {
    const started = performance.now();
    let actions = 0;
    let rank = 0;
    let detail = false;
    let code = false;
    let copied = false;
    let issue = null;
    try {
      await page.goto(base);
      await page.locator('[data-app-ready="true"]').waitFor({ timeout: 15000 });
      const query = page.getByRole("combobox", { name: "Webパーツを検索" });
      await query.fill(task.query); actions++;
      await query.press("Enter"); actions++;
      await page.getByRole("heading", { name: "検索結果", exact: true }).waitFor({ timeout: 15000 });
      await page.locator(".result-count b").waitFor({ timeout: 15000 });
      const expected = page.locator('[data-part-slug="' + task.expected + '"]');
      const more = page.getByRole("button", { name: /さらに表示/ });
      if (!(await expected.count()) && await more.count()) {
        await more.click(); actions++;
      }
      await expected.waitFor({ timeout: 4500 });
      rank = await page.locator("[data-part-slug]").evaluateAll((hits, slug) =>
        hits.findIndex((hit) => hit.getAttribute("data-part-slug") === slug) + 1, task.expected);
      await expected.getByRole("link", { name: /詳細を見る/ }).click(); actions++;
      await page.locator("#preview").filter({ has: page.locator(".detail-heading h2") }).waitFor();
      detail = new URL(page.url()).hash === "#parts/" + task.expected;
      await page.locator(".static-example, .playground-frame").first().waitFor({ timeout: 15000 });
      if (await page.locator(".static-example").count()) {
        code = await page.locator(".static-example pre code").first().isVisible();
      } else {
        await page.locator(".playground-frame").waitFor({ timeout: 5000 });
        await page.getByRole("button", { name: "すべてコピー", exact: true }).click(); actions++;
        const html = await page.evaluate(() => navigator.clipboard.readText());
        copied = /^<!doctype html>/i.test(html);
        code = copied;
      }
    } catch (error) {
      issue = error.message.split("\n")[0];
    }
    result.push({ ...task, rank, detail, code, copied, actions, reSearches: 0, durationMs: Math.round(performance.now() - started), issue });
  }
} finally {
  await writeFile(join(directory, "workflows.json"), JSON.stringify(result, null, 2) + "\n");
  await browser.close();
}
console.log(JSON.stringify({ scenarios: result.length, reachedTop5: result.filter(({ rank }) => rank && rank <= 5).length,
  openedAndGotCode: result.filter(({ detail, code }) => detail && code).length }));
