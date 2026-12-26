import { existsSync } from "node:fs";
import { join } from "node:path";
import { type BrowserContext, expect, test } from "@playwright/test";
import { complaints, walkTo } from "./kit";

const DIST = join(import.meta.dirname, "../../hosted/dist");
const HOME = "https://page.example/";
/** As strict as the frame it will run in: its own files, and nothing from anywhere else. */
const POLICY = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; base-uri 'none'";
const TYPES: Record<string, string> = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", woff2: "font/woff2" };

interface Claude {
  docs?: Map<string, Record<string, unknown>>;
  /** What Claude answers. A string is an error code. Absent: Claude isn't offered at all. */
  sample?: (input: { content: string }[], options: Record<string, unknown>) => unknown;
  saved?: { filename: string; data: string }[];
}

/** The page as Claude would serve it, with a stand-in for the parts of its runtime we use. */
async function serve(context: BrowserContext, claude: Claude | null): Promise<void> {
  await context.route(`${HOME}**`, async (route) => {
    const file = new URL(route.request().url()).pathname.slice(1) || "index.html";
    const path = join(DIST, file);
    if (!existsSync(path)) return route.fulfill({ status: 404 });
    await route.fulfill({ path, contentType: TYPES[file.split(".").pop()!], headers: file === "index.html" ? { "content-security-policy": POLICY } : {} });
  });
  if (!claude) return;
  const { docs, sample, saved } = claude;
  await context.exposeFunction("__db", (op: string, path: string, arg: { data?: Record<string, unknown>; after?: number; max?: number }) => {
    if (op === "get") return docs!.get(path) ?? null;
    if (op === "set") return void docs!.set(path, arg.data!);
    if (op === "delete") return void docs!.delete(path);
    return [...docs!]
      .filter(([k, d]) => k.startsWith(`${path}/`) && (arg.after === undefined || (d.sentAt as number) > arg.after))
      .sort((a, b) => (a[1].sentAt as number) - (b[1].sentAt as number))
      .slice(0, arg.max ?? 1000)
      .map(([k, d]) => [k.slice(path.length + 1), d]);
  });
  await context.exposeFunction("__sample", async (input: { content: string }[], options: Record<string, unknown>) => {
    const answer = sample!(input, options);
    return typeof answer === "string" ? { code: answer } : { value: answer };
  });
  await context.exposeFunction("__save", (file: { filename: string; data: string }) => void saved?.push(file));
  await context.addInitScript(
    (has) => {
      type Call = (...a: unknown[]) => Promise<never>;
      const w = window as unknown as Record<"__db" | "__sample" | "__save", Call> & { claude: unknown };
      const query = (path: string, after?: number, max?: number): object => ({
        where: (_f: string, _op: string, v: number) => query(path, v, max),
        orderBy: () => query(path, after, max),
        limit: (n: number) => query(path, after, n),
        get: async () => ({ docs: ((await w.__db("query", path, { after, max })) as [string, object][]).map(([id, d]) => ({ id, data: () => Object.freeze(d) })) }),
        doc: (id: string) => ({
          get: async () => {
            const d = (await w.__db("get", `${path}/${id}`, {})) as object | null;
            return { exists: !!d, data: () => d ?? undefined };
          },
          set: (data: object) => w.__db("set", `${path}/${id}`, { data }),
          delete: () => w.__db("delete", `${path}/${id}`, {}),
        }),
      });
      const parts: Record<string, unknown> = {
        db: has.db && { collection: (path: string) => query(path) },
        user: has.db && { id: async () => "u-1" },
        sample: has.sample && {
          json: async (input: unknown, { signal: _, ...options }: Record<string, unknown>) => {
            const r = (await w.__sample(input, options)) as { code?: string; value: unknown };
            if (r.code) throw r;
            return r.value;
          },
        },
        downloads: { save: (file: unknown) => w.__save(file) },
      };
      w.claude = { use: async (name: string) => parts[name] || null };
    },
    { db: !!docs, sample: !!sample },
  );
}

test.skip(!existsSync(join(DIST, "index.html")), "Build it first: npm run hosted:build");

test("the first screen is in the page itself, and a tap before the scripts is kept", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  await serve(context, null);
  const page = await context.newPage();
  await page.goto(HOME);
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await expect(page).toHaveURL(`${HOME}#unblock`);
  await context.close();
});

test("what is done on one device is there on the next, under one private path", async ({ browser }) => {
  const docs = new Map<string, Record<string, unknown>>();
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await serve(phone, { docs });
  const page = await phone.newPage();
  const heard = complaints(page);
  await page.goto(HOME);
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await page.getByText("I can't explain it. Just help me.").click();
  await walkTo(page, ["close"]);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("One more light on the water.");
  await expect.poll(() => [...docs.values()].filter((d) => d.kind === "session").length).toBe(1);
  expect([...docs.keys()].every((k) => k.startsWith("data/users/u-1/"))).toBe(true);
  expect(heard).toEqual([]);

  const laptop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await serve(laptop, { docs });
  const other = await laptop.newPage();
  await other.goto(`${HOME}#archive`);
  await expect(other.getByText("Helped the one time")).toBeVisible();
  await other.getByRole("link", { name: "Settings" }).click();
  await expect(other).toHaveURL(`${HOME}#yours`);
  await expect(other.getByText("Everything is kept on this device, with a private copy in the private storage of this page.")).toBeVisible();
  await other.getByRole("button", { name: "Erase everything" }).click();
  await other.getByRole("button", { name: "Erase it all" }).click();
  await expect(other.getByText("Erased. Nothing is left.")).toBeVisible();
  expect(docs.size).toBe(0);
  await Promise.all([phone.close(), laptop.close()]);
});

test("the coach stays off until it is turned on, and then thinks along", async ({ browser }) => {
  const asked: string[] = [];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await serve(context, {
    docs: new Map(),
    sample: (input, options) => {
      asked.push(input.map((m) => m.content).join("\n"));
      expect(options.cache).toBe(false);
      if (options.modelTier === "quick") return { ok: true };
      return { risk: "none", states: [{ state: "decisions", weight: 0.8 }], domain: "work", task: "", next: { kind: "question", reflection: "", say: "Which one could you undo in a month?", options: ["The first", "The second"] } };
    },
  });
  const page = await context.newPage();
  const think = async () => {
    await page.getByRole("link", { name: "Unblock", exact: true }).click();
    await page.getByRole("button", { name: "I just need help thinking" }).click();
    await page.getByRole("textbox").fill("Two offers and I keep going round");
    await page.getByRole("button", { name: "Go on" }).click();
  };
  await page.goto(HOME);
  await think();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Is it more of a decision, a worry or a task?");
  expect(asked).toEqual([]);

  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.getByText("It runs on your own Claude account.")).toBeVisible();
  await page.getByRole("switch", { name: "Use the coach" }).click();
  await expect(page.getByRole("switch", { name: "Use the coach" })).toHaveAttribute("aria-checked", "true");
  await think();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which one could you undo in a month?", { timeout: 9000 });
  expect(asked).toHaveLength(2);
  expect(asked[1]).toContain("<words>Two offers and I keep going round</words>");
  await context.close();
});

test("saying no to Claude leaves everything else working", async ({ browser }) => {
  const saved: { filename: string; data: string }[] = [];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await serve(context, { docs: new Map(), sample: () => "not_granted", saved });
  const page = await context.newPage();
  await page.goto(`${HOME}#yours`);
  await page.getByRole("switch", { name: "Use the coach" }).click();
  await expect(page.getByText("the coach stays off", { exact: false })).toBeVisible();
  await expect(page.getByRole("switch", { name: "Use the coach" })).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Save a copy to a file" }).click();
  await expect(page.getByText("Saved to a file.", { exact: false })).toBeVisible();
  expect(saved[0]!.filename).toMatch(/^project-70-\d{4}-\d\d-\d\d\.json$/);
  await context.close();
});

test("with nothing from Claude at all it still helps and remembers", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await serve(context, null);
  const page = await context.newPage();
  await page.goto(HOME);
  await page.getByRole("link", { name: "Unblock", exact: true }).click();
  await page.getByRole("button", { name: "I'm comparing myself with someone" }).click();
  await walkTo(page, ["close"]);
  await page.goBack();
  await expect(page.getByRole("link", { name: "Unblock", exact: true })).toBeVisible();
  await page.goto("about:blank");
  await page.goto(`${HOME}#yours`);
  await expect(page.getByText("Everything is kept in this browser", { exact: false })).toBeVisible();
  await context.close();
});
