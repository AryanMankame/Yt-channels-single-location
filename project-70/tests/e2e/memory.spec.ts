import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { keep, past, walkTo } from "./kit";

test("a finished session is remembered, can be opened, and can be deleted", async ({ page }) => {
  await page.goto("/unblock?with=just_help");
  await walkTo(page, ["close"]);
  await page.getByRole("button", { name: "Leave a line for next time" }).click();
  await page.getByRole("textbox").fill("Water first.");
  await page.getByRole("button", { name: "Keep it" }).click();
  await page.goto("/archive");
  await expect(page.getByText("Helped the one time")).toBeVisible();
  await page.getByRole("button", { name: /I can't explain it/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("Water first.")).toBeVisible();
  await expect(sheet.getByText("You don't have to explain anything. Put both feet flat on the floor.")).toBeVisible();
  await expect(sheet.getByText("It helped.")).toBeVisible();
  await sheet.getByRole("button", { name: "Delete this memory" }).click();
  await sheet.getByRole("button", { name: "Delete it" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText("Nothing here yet. That's fine.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nothing here yet. That's fine.")).toBeVisible();
});

test("a last line that needs a person brings up people instead of going home", async ({ page }) => {
  await page.goto("/unblock?with=just_help");
  await walkTo(page, ["close"]);
  await page.getByRole("button", { name: "Leave a line for next time" }).click();
  await page.getByRole("textbox").fill("I want to end it all");
  await page.getByRole("button", { name: "Keep it" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This needs a person, not an app. Please talk to someone now.");
  await expect(page).toHaveURL(/\/unblock/);
});

test("everything can be saved, erased and brought back", async ({ page }) => {
  await keep(page, [past("cant_start", "shoes-on", "initiation", "helped", 3, "The door was the hard part."), past("eating", "after-eating", "guilt", "a_little", 2)]);
  await page.goto("/settings");
  await page.getByLabel("Name").fill("Sam");
  await page.getByRole("button", { name: "Badminton" }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a copy to a file" }).click()]);
  const file = await download.path();
  const saved = JSON.parse(readFileSync(file, "utf8"));
  expect(saved.sessions).toHaveLength(2);
  expect(saved.profile).toMatchObject({ name: "Sam", activities: ["badminton"] });

  await page.getByRole("button", { name: "Erase everything" }).click();
  await page.getByRole("button", { name: "Erase it all" }).click();
  await expect(page.getByText("Erased. Nothing is left.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("");
  await page.reload();
  await expect(page.getByLabel("Name")).toHaveValue("");

  await page.getByLabel("Choose a Project 70 file").setInputFiles(file);
  await expect(page.getByText("Added. 3 things were new.")).toBeVisible();
  await expect(page.getByLabel("Name")).toHaveValue("Sam");
  await page.getByRole("link", { name: "Archive" }).click();
  await expect(page.getByText("Shoes on").first()).toBeVisible();

  await page.goto("/settings");
  await page.getByLabel("Choose a Project 70 file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"app":"other"}') });
  await expect(page.getByText("That file isn't from Project 70, or it's damaged. Nothing was changed.")).toBeVisible();
});

test("a private window still helps, and says it won't remember", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "indexedDB", { value: undefined }));
  await page.goto("/");
  await expect(page.getByText("This browser isn't keeping anything")).toBeVisible();
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await page.getByText("I can't explain it. Just help me.").click();
  await walkTo(page, ["close"]);
});
