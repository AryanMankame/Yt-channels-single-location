import { expect, test } from "@playwright/test";
import { walkTo } from "./kit";

test.use({ serviceWorkers: "allow" });

test("after one visit, all of it works with no connection", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await (await caches.open("project-70/1")).keys()).filter((r) => !r.url.includes("_next")).length)).toBeGreaterThanOrEqual(9);

  await context.setOffline(true);
  await page.goto("/unblock");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What is happening right now?");
  await page.getByRole("button", { name: "I'm anxious or overwhelmed" }).click();
  await walkTo(page, ["close"]);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("One more light on the water.");
  await page.goto("/archive");
  await expect(page.getByRole("button", { name: /I'm anxious or overwhelmed/ })).toBeVisible();
  // Fonts and the picture came along too.
  expect(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('20px "Newsreader Variable"', "Everything")))).toBe(true);
  const failed: string[] = [];
  page.on("requestfailed", (r) => failed.push(r.url()));
  await page.reload();
  await page.waitForTimeout(500);
  expect(failed.filter((u) => /\.(webp|woff2|js|css)/.test(u))).toEqual([]);
});
