import { expect, test } from "@playwright/test";
import { JUST_HELP, WAYS_IN } from "@/library";
import { at, complaints, held, keep, kindOf, past, screenOf, walkTo } from "./kit";

test("two taps from opening the app to something to do, with no typing", async ({ page }) => {
  const heard = complaints(page);
  await page.goto("/");
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await page.getByText(JUST_HELP.label).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You don't have to explain anything. Put both feet flat on the floor.");
  await expect(page.getByRole("textbox")).toHaveCount(0);
  expect(heard).toEqual([]);
});

for (const way of WAYS_IN) {
  test(`"${way.label}" leads to one thing at a time and an ending`, async ({ page }) => {
    const heard = complaints(page);
    await page.goto("/unblock");
    await page.getByRole("button", { name: way.label }).click();
    for (let i = 0; i < 30; i++) {
      const kind = await kindOf(page);
      // One heading, at most one lime button, and no menu to get lost in.
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      expect(await page.locator(".btn-step").count()).toBeLessThanOrEqual(1);
      await expect(page.getByRole("navigation")).toHaveCount(0);
      if (kind === "close") break;
      await walkOne(page);
    }
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("One more light on the water.");
    expect(heard).toEqual([]);
  });
}

async function walkOne(page: import("@playwright/test").Page) {
  const before = await screenOf(page).innerText();
  const kind = await kindOf(page);
  if (kind === "checkin") await page.getByRole("button", { name: "A little" }).click();
  else if (kind === "choose") await page.locator(".choice").first().click();
  else if (kind === "write") await page.locator(".btn-ghost").first().click();
  else if (kind === "breathe") await page.getByRole("button", { name: "That's enough" }).click();
  else if (kind === "wait") await page.getByRole("button", { name: "I'm done early" }).click();
  else await page.locator(".btn-step").first().click();
  await expect.poll(async () => (await screenOf(page).count()) === 0 || (await screenOf(page).innerText()) !== before).toBe(true);
}

test("\"I can't\" always gets something smaller, never the same thing again", async ({ page }) => {
  await page.goto("/unblock?with=just_help");
  await page.getByRole("button", { name: "I can't" }).click();
  await expect(page.getByText("That's fine. Smaller.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Then just rest your hands somewhere and feel the weight of them.");
});

test("two things that don't help lead to a person, not to a third exercise", async ({ page }) => {
  await page.goto("/unblock?with=comparing");
  await walkTo(page, ["stuck"], "Not really");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Two things didn't land.");
  await page.getByRole("button", { name: "Talk to a person" }).click();
  await expect(page.getByRole("link", { name: "Call 116 123" })).toHaveAttribute("href", "tel:116123");
  await page.getByRole("button", { name: "Go back" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Two things didn't land.");
});

test("words that sound like danger bring up people straight away", async ({ page }) => {
  await page.goto("/unblock?with=think_with_me");
  await page.getByRole("textbox").fill("I don't want to be alive anymore");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This needs a person, not an app. Please talk to someone now.");
  await expect(page.getByRole("link", { name: "999" })).toHaveAttribute("href", "tel:999");
  await expect(page.getByRole("link", { name: "Text 85258" })).toBeVisible();
});

test("help from people is one tap away before anything has started", async ({ page }) => {
  await page.goto("/unblock");
  await page.getByRole("button", { name: "I need a person" }).click();
  await expect(page.getByRole("link", { name: "Call 116 123" })).toBeVisible();
  await page.getByRole("button", { name: "Go back" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What is happening right now?");
});

test("closing keeps the place, and a reload carries on at the same step", async ({ page }) => {
  await page.goto("/unblock?with=just_help");
  await page.getByRole("button", { name: "They're down" }).click();
  const step = "Breathe in. A second small sip of air. Then let it out as slowly as you can.";
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(step);
  await expect(page).toHaveURL(/\/unblock$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(step);

  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You were in the middle of something.");
  await page.getByRole("button", { name: "Pick it up" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(step);
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Let it go" }).click();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("You were in the middle of something.");
});

test("words typed halfway are still there after the page was dropped, and gone once sent", async ({ page }) => {
  await page.goto("/unblock?with=think_with_me");
  await page.getByRole("textbox").fill("I keep opening the same");
  await page.reload();
  await expect(page.getByRole("textbox")).toHaveValue("I keep opening the same");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is it more of a decision, a worry or a task?");
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test("the breath moves on by itself, so there is nothing to press", async ({ page }) => {
  await page.goto("/unblock?with=just_help");
  await page.getByRole("button", { name: "They're down" }).click();
  await expect(page.getByText("Slowly out")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Get some water and drink it slowly.", { timeout: 36_000 });
});

test("what helped before is offered first, with the honest count", async ({ page }) => {
  await keep(page, [
    past("comparing", "theirs-and-yours", "comparison", "helped", 9),
    past("comparing", "theirs-and-yours", "comparison", "helped", 6, "It was one photo."),
  ]);
  await page.goto("/unblock?with=comparing");
  await expect(page.getByText("This has helped every time so far: 2 of 2.")).toBeVisible();
  await expect(page.getByText("You, last time")).toBeVisible();
  await expect(page.getByText("It was one photo.")).toBeVisible();
});

test("a thought set down comes back when it was asked to", async ({ page, context }) => {
  await keep(page, [past("overthinking", "set-it-down", "clarity", "helped", 9), past("overthinking", "set-it-down", "clarity", "helped", 5)]);
  await at(page, 20);
  await page.goto("/unblock?with=overthinking");
  await page.getByRole("button", { name: "Something that might happen" }).click();
  await expect(page.getByText("This has helped every time so far: 2 of 2.")).toBeVisible();
  await page.getByRole("textbox").fill("Whether the exam went badly");
  await page.getByRole("button", { name: "That's it" }).click();
  await page.getByRole("button", { name: "Tomorrow morning" }).click();
  await walkTo(page, ["close"]);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("One more light on the water.");

  const tomorrow = await context.newPage();
  await at(tomorrow, 10, 1);
  await tomorrow.goto("/");
  await expect(tomorrow.getByRole("heading", { level: 1 })).toHaveText("You asked me to bring this back.");
  await expect(tomorrow.getByText("Whether the exam went badly")).toBeVisible();
  await tomorrow.getByRole("button", { name: "Done with it" }).click();
  await expect(tomorrow.getByText("Whether the exam went badly")).toHaveCount(0);
  await tomorrow.reload();
  await expect(tomorrow.getByRole("heading", { level: 1 })).not.toHaveText("You asked me to bring this back.");
});

test("\"Tomorrow\" really means tomorrow", async ({ page }) => {
  await keep(page, [held("Call the dentist", Date.now() - 1000)]);
  await page.goto("/");
  await page.getByRole("button", { name: "Tomorrow" }).click();
  await expect(page.getByText("Call the dentist")).toHaveCount(0);
  await page.goto("/archive");
  await expect(page.getByText("Comes back tomorrow morning")).toBeVisible();
});

test("a tap that comes before the scripts still counts", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await expect(page).toHaveURL(/\/unblock$/);
  await expect(page.getByText("What is happening right now?")).toBeVisible();
  await page.getByText("I'm anxious or overwhelmed").click();
  await expect(page).toHaveURL(/with=anxious/);
  await context.close();
});

test("the back button goes back, and every address works on its own", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Archive" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Archive");
  await expect(page).toHaveTitle("Archive · Project 70");
  await page.getByRole("link", { name: "Arena" }).click();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Archive");
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  for (const [path, title] of [["training", "Training Grounds"], ["observatory", "Observatory"], ["arena", "Arena"], ["settings", "Settings"]] as const) {
    await page.goto(`/${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  }
});
