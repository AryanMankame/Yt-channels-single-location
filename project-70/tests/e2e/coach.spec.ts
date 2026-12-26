import { expect, test } from "@playwright/test";
import { at, keep } from "./kit";
import { record } from "@/data/types";

const turn = (next: object, risk = "none") => ({ turn: { risk, states: [{ state: "decisions", weight: 0.7 }], domain: "work", task: "", next } });

test("the coach reads what was written, asks one thing, then offers one thing to do", async ({ page }) => {
  const sent: { said: { answered: string }[]; about?: string }[] = [];
  await keep(page, [record("profile", { id: "me", name: "Sam", activities: [], about: "A private note.", shareAbout: false, updatedAt: Date.now() })]);
  await page.route("/api/coach", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { ready: true } });
    sent.push(route.request().postDataJSON());
    await route.fulfill({
      json:
        sent.length === 1
          ? turn({ kind: "question", reflection: "Two offers, and you keep going round them.", say: "Which one would you regret not trying?", options: ["The first", "The second"] })
          : turn({ kind: "action", reflection: "", say: "Write the first one's name on paper and put it by your keyboard.", options: [] }),
    });
  });
  await at(page, 15);
  await page.goto("/settings");
  await expect(page.getByRole("switch", { name: "Use the coach" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await page.getByRole("button", { name: "I just need help thinking" }).click();
  await page.getByRole("textbox").fill("I have two offers and keep going round and round");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Let me think. One slow breath out while I do.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which one would you regret not trying?");
  await page.getByRole("button", { name: "The first" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Write the first one's name on paper and put it by your keyboard.");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Did that help?");

  // Only what Settings promises: no name, and no private note that wasn't shared.
  expect(JSON.stringify(sent)).not.toContain("Sam");
  expect(JSON.stringify(sent)).not.toContain("A private note.");
  expect(sent[0]!.said.at(-1)!.answered).toBe("I have two offers and keep going round and round");
});

test("a coach that fails is not something the person has to deal with", async ({ page }) => {
  await page.route("/api/coach", (route) => (route.request().method() === "GET" ? route.fulfill({ json: { ready: true } }) : route.fulfill({ status: 503, json: {} })));
  await page.goto("/settings");
  await expect(page.getByRole("switch", { name: "Use the coach" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await page.getByRole("button", { name: "I just need help thinking" }).click();
  await page.getByRole("textbox").fill("It's all a bit much");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is it more of a decision, a worry or a task?");
  await expect(page.getByText(/error|failed|wrong/i)).toHaveCount(0);
});

test("the coach noticing danger brings up people", async ({ page }) => {
  await page.route("/api/coach", (route) => route.fulfill({ json: route.request().method() === "GET" ? { ready: true } : turn({ kind: "action", reflection: "", say: "Breathe.", options: [] }, "crisis") }));
  await page.goto("/settings");
  await expect(page.getByRole("switch", { name: "Use the coach" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await page.getByRole("button", { name: "I just need help thinking" }).click();
  await page.getByRole("textbox").fill("I've put my things in order and said my goodbyes");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This needs a person, not an app. Please talk to someone now.");
});

test("the coach can be switched off, and stays off", async ({ page }) => {
  let turns = 0;
  await page.route("/api/coach", (route) => (route.request().method() === "GET" ? route.fulfill({ json: { ready: true } }) : (turns++, route.fulfill({ status: 500 }))));
  await page.goto("/settings");
  await page.getByRole("switch", { name: "Use the coach" }).click();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Use the coach" })).toHaveAttribute("aria-checked", "false");
  await page.goto("/unblock?with=think_with_me");
  await page.getByRole("textbox").fill("Too many things at once");
  await page.getByRole("button", { name: "Go on" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is it more of a decision, a worry or a task?");
  expect(turns).toBe(0);
});
