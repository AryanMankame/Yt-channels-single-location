import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { at, keep, past, held, screenOf, walkTo } from "./kit";

const SKIES = { night: 23, dawn: 6.5, day: 13, dusk: 18.5 };
const history = () => [
  past("comparing", "theirs-and-yours", "comparison", "helped", 1),
  past("cant_start", "shoes-on", "initiation", "a_little", 3),
  past("eating", "after-eating", "guilt", "no", 5),
  held("Whether to answer that message", Date.now() + 3 * 86_400_000),
];

test("no accessibility problems on any page", async ({ page }) => {
  await keep(page, history());
  for (const path of ["/", "/unblock", "/training", "/observatory", "/arena", "/archive", "/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForTimeout(700);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${path}: ${v.id} ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  }
});

test("no accessibility problems on any kind of screen in a session", async ({ page }) => {
  const check = async (name: string) => {
    await page.waitForTimeout(700);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${name}: ${v.id} ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  };
  await page.goto("/unblock?with=just_help");
  await expect(screenOf(page)).toBeVisible();
  await check("do");
  await walkTo(page, ["breathe"]);
  await check("breathe");
  await walkTo(page, ["checkin"]);
  await check("checkin");
  await walkTo(page, ["close"]);
  await check("close");
  await page.goto("/unblock?with=think_with_me");
  await expect(screenOf(page)).toBeVisible();
  await check("write");
  await page.getByRole("button", { name: "I need a person" }).click();
  await check("support");
});

/** Compares every piece of text with the pixels that are really behind it. */
async function faint(page: Page): Promise<string[]> {
  await page.waitForTimeout(700);
  const texts = await page.evaluate(() => {
    const found: { text: string; color: number[]; need: number; box: number[] }[] = [];
    const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const rgb = (css: string) => {
      paint.clearRect(0, 0, 1, 1);
      paint.fillStyle = css;
      paint.fillRect(0, 0, 1, 1);
      return [...paint.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const el = node.parentElement!;
      const style = getComputedStyle(el);
      if (!node.textContent!.trim() || style.visibility !== "visible" || el.closest("[aria-hidden=true],script,style,option,:disabled")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const b of range.getClientRects()) {
        const [x, y, x2, y2] = [Math.max(0, b.left), Math.max(0, b.top), Math.min(innerWidth, b.right), Math.min(innerHeight, b.bottom)];
        if (x2 - x < 4 || y2 - y < 6) continue;
        // Text on its way under the bottom bar is meant to fade.
        const bar = document.querySelector(".bar");
        if (bar && !bar.contains(el) && y2 > bar.getBoundingClientRect().top) continue;
        const top = document.elementFromPoint((x + x2) / 2, (y + y2) / 2);
        if (!top || !(top.contains(el) || el.contains(top))) continue;
        found.push({ text: node.textContent!.trim().slice(0, 40), color: rgb(style.color), need: parseFloat(style.fontSize) >= 24 ? 3 : 4.5, box: [x, y, x2, y2].map(Math.round) });
      }
    }
    return found;
  });
  const hide = await page.addStyleTag({ content: "*,::placeholder{color:transparent!important;fill:transparent!important;transition:none!important;animation-play-state:paused!important}svg *{stroke:transparent!important}" });
  const picture = (await page.screenshot({ scale: "css" })).toString("base64");
  await hide.evaluate((s) => (s as Element).remove());
  return page.evaluate(
    async ({ texts, picture }) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
      const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      canvas.drawImage(image, 0, 0);
      const light = (p: ArrayLike<number>) => [0.2126, 0.7152, 0.0722].reduce((sum, w, i) => sum + w * (p[i]! / 255 <= 0.03928 ? p[i]! / 255 / 12.92 : ((p[i]! / 255 + 0.055) / 1.055) ** 2.4), 0);
      return texts.flatMap(({ text, color, need, box: [x, y, x2, y2] }) => {
        const { data } = canvas.getImageData(x!, y!, x2! - x!, y2! - y!);
        const own = light(color);
        const ratios: number[] = [];
        for (let i = 0; i < data.length; i += 4 * 5) {
          const behind = light([data[i]!, data[i + 1]!, data[i + 2]!]);
          ratios.push((Math.max(own, behind) + 0.05) / (Math.min(own, behind) + 0.05));
        }
        ratios.sort((a, b) => a - b);
        const worst = ratios[Math.floor(ratios.length / 20)]!;
        return worst < need ? [`"${text}" ${worst.toFixed(2)} of ${need}`] : [];
      });
    },
    { texts, picture },
  );
}

for (const [sky, hour] of Object.entries(SKIES)) {
  test(`words stay readable over the picture: ${sky}`, async ({ page }) => {
    // The page's own policy forbids data: requests. This is only a measuring tool.
    await page.route("**/*", async (route) => {
      if (route.request().resourceType() !== "document") return route.continue();
      const response = await route.fetch();
      const headers = { ...response.headers() };
      delete headers["content-security-policy"];
      await route.fulfill({ response, headers });
    });
    await keep(page, history());
    await at(page, hour);
    for (const path of ["/", "/unblock", "/archive", "/observatory", "/settings"]) {
      await page.goto(path);
      expect(await faint(page), path).toEqual([]);
    }
    await page.goto("/archive");
    await page.waitForTimeout(300);
    await page.evaluate(() => scrollTo(0, 380));
    expect(await faint(page), "archive, scrolled").toEqual([]);
    await page.goto("/unblock?with=just_help");
    await expect(screenOf(page)).toBeVisible();
    expect(await faint(page), "a step").toEqual([]);
  });
}

test("works with a keyboard alone", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Unblock", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("What is happening right now?");
  await page.keyboard.press("0");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You don't have to explain anything. Put both feet flat on the floor.");
  // The new words get the focus, so a screen reader reads them.
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Breathe in.");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("You were in the middle of something.");
});

test("calm motion is respected from the first paint", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/unblock");
  await expect(page.locator("html")).toHaveAttribute("data-calm", "1");
  const beating = await page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations === Infinity).length);
  expect(beating).toBe(0);
});

test("everything important fits on a small, old phone", async ({ page }, info) => {
  test.skip(info.project.name !== "phone");
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/unblock");
  await expect(page.getByText("I can't explain it. Just help me.")).toBeInViewport();
  await page.getByText("I can't explain it. Just help me.").click();
  await expect(page.getByRole("button", { name: "They're down" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport({ ratio: 1 });
  for (const path of ["/", "/archive", "/settings", "/training"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});
