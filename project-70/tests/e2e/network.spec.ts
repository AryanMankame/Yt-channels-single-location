import { expect, test } from "@playwright/test";
import { complaints } from "./kit";

// Plain http and not localhost, as on a phone that opens this from a computer
// on the same network. The browser holds several things back there.
test.use({ launchOptions: { args: ["--host-resolver-rules=MAP home.computer 127.0.0.1"] } });

test("opened over plain http from another device, it helps and remembers", async ({ page }) => {
  const heard = complaints(page);
  await page.goto("http://home.computer:3071/unblock");
  expect(await page.evaluate(() => isSecureContext)).toBe(false);
  await page.getByRole("button", { name: "I can't explain it. Just help me." }).click();
  await page.locator(".btn-step").first().click();
  await page.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Pick it up" })).toBeVisible();
  expect(heard).toEqual([]);
});
