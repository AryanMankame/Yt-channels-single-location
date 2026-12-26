import { expect, type Page, test } from "@playwright/test";
import { at, keep, past } from "./kit";

test.describe.configure({ timeout: 90_000 });
const live = (page: Page) => expect(page.locator("html")).toHaveAttribute("data-world", "live", { timeout: 45_000 });

test("without a graphics chip the still picture is used, and the 3D code is never fetched", async ({ page }) => {
  let bytes = 0;
  page.on("response", async (r) => {
    if (r.url().includes("/_next/static/chunks/")) bytes += (await r.body().catch(() => Buffer.alloc(0))).length;
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("Sanctuary");
  await page.waitForTimeout(2500);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-world", "still");
  expect(bytes).toBeLessThan(900_000);
});

test("the world draws, answers a touch on the first stone, and follows the session", async ({ page }) => {
  await at(page, 22);
  await keep(page, [], { quality: "low" });
  await page.goto("/");
  await live(page);
  // The first stone stands just above the words. It is the same button as the one below them.
  const box = (await page.locator("canvas").boundingBox())!;
  const words = (await page.locator("main").boundingBox())!;
  await page.waitForTimeout(4000);
  await page.touchscreen.tap(box.width / 2, words.y - 0.1 * box.height);
  await expect(page).toHaveURL(/\/unblock$/, { timeout: 15_000 });
  await page.getByText("I can't explain it. Just help me.").click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Put both feet flat");
  await expect(page.locator("canvas")).toHaveCount(1);
});

test("if the graphics are lost, the help carries on over the still picture", async ({ page }) => {
  await keep(page, [past("anxious", "long-exhale", "overwhelm", "helped", 1)], { quality: "low" });
  await page.goto("/unblock?with=just_help");
  await live(page);
  await page.evaluate(() => (document.querySelector("canvas")!.getContext("webgl2") as WebGL2RenderingContext).getExtension("WEBGL_lose_context")!.loseContext());
  await expect(page.locator("html")).toHaveAttribute("data-world", "still");
  await page.getByRole("button", { name: "They're down" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Breathe in.");
});
