import { expect, test } from "@playwright/test";
import { record } from "@/data/types";
import type { Session } from "@/engine";
import { complaints, keep, past, screenOf } from "./kit";

/** What happens when something is wrong, because it will be, and probably on a bad day. */

test("an update in the middle of a session doesn't lose the person", async ({ page }) => {
  const heard = complaints(page);
  const now = Date.now();
  const was = past("cant_start", "open-it", "initiation", "left", 0).body as Session;
  const open: Session = { ...was, status: "open", startedAt: now - 60_000, updatedAt: now - 30_000, endedAt: undefined, view: { kind: "step", script: "open-it", step: "a-step-from-last-month" } };
  await keep(page, [record("session", open)]);
  await page.goto("/");
  await page.getByRole("button", { name: "Pick it up" }).click();
  await expect(screenOf(page)).toContainText("Let's go on from here.");
  await expect(page.locator(".btn-step, .choice").first()).toBeVisible();
  expect(heard).toEqual([]);
});

test("history from a newer version on another device is shown, and never in the way", async ({ page }) => {
  const heard = complaints(page);
  await keep(page, [past("anxious", "breathing-with-a-cat", "overwhelm", "helped", 1)]);
  await page.goto("/archive");
  await expect(page.getByText("Breathing with a cat").first()).toBeVisible();
  await page.goto("/unblock");
  await page.getByRole("button", { name: "I'm anxious or overwhelmed" }).click();
  await expect(screenOf(page)).toBeVisible();
  expect(heard).toEqual([]);
});

test("if the app itself breaks, what is left still helps", async ({ page }) => {
  await keep(page, [past("anxious", "long-exhale", "overwhelm", "helped", 9)]);
  // Something every browser has, failing in the middle of drawing a page.
  await page.addInitScript(() => {
    Object.defineProperty(Intl.DateTimeFormat.prototype, "format", {
      get() {
        throw new Error("broken on purpose");
      },
    });
  });
  await page.goto("/archive");
  await expect(page.getByRole("heading", { name: "Something in the app broke. It wasn't you." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Call 116 123" })).toBeVisible();
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(page.getByRole("link", { name: "Unblock", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});
