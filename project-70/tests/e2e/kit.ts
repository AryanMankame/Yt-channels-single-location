import { expect, type Page } from "@playwright/test";
import { record, type StoredRecord } from "@/data/types";
import { type EntryKey, type Outcome, type Session, type SetDown, STATES, type StateKey } from "@/engine";

const HOUR = 3_600_000;

/** Moves the browser's clock to a local hour today, or some days ahead. Time still passes. */
export async function at(page: Page, hour: number, days = 0): Promise<void> {
  await page.addInitScript(
    ({ hour, days }) => {
      const Real = Date;
      const want = new Real();
      want.setDate(want.getDate() + days);
      want.setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0);
      const off = want.getTime() - Real.now();
      window.Date = class extends Real {
        constructor(...a: []) {
          if (a.length) super(...a);
          else super(Real.now() + off);
        }
        static override now() {
          return Real.now() + off;
        }
      } as DateConstructor;
    },
    { hour, days },
  );
}

/** Puts records on the device before the app opens. */
export async function keep(page: Page, records: StoredRecord[], prefs?: Record<string, unknown>): Promise<void> {
  await page.goto("/icon-192.png");
  await page.evaluate(
    async ({ records, prefs }) => {
      const request = indexedDB.open("project-70", 1);
      request.onupgradeneeded = () => {
        const r = request.result.createObjectStore("records", { keyPath: ["kind", "id"] });
        r.createIndex("kind", "kind");
        r.createIndex("dirty", "dirty");
        request.result.createObjectStore("meta");
      };
      const db = await new Promise<IDBDatabase>((ok, no) => {
        request.onsuccess = () => ok(request.result);
        request.onerror = () => no(request.error);
      });
      const tx = db.transaction(["records", "meta"], "readwrite");
      for (const r of records) tx.objectStore("records").put({ ...r, dirty: 1 });
      if (prefs) tx.objectStore("meta").put(prefs, "prefs");
      await new Promise((ok) => (tx.oncomplete = ok));
      db.close();
    },
    { records, prefs },
  );
}

/** A finished session in which one thing was tried. */
export function past(entry: EntryKey, key: string, state: StateKey, outcome: Outcome, daysAgo: number, note?: string): StoredRecord {
  const t = Date.now() - daysAgo * 24 * HOUR;
  const session: Session = {
    id: crypto.randomUUID(),
    entry,
    status: "done",
    startedAt: t,
    updatedAt: t + HOUR / 20,
    endedAt: t + HOUR / 20,
    beliefs: Object.fromEntries(STATES.map((s) => [s, 0.1])) as Session["beliefs"],
    domain: "general",
    slots: {},
    runs: [{ id: crypto.randomUUID(), key, kind: "help", state, startedAt: t, endedAt: t + HOUR / 20, outcome, steps: [{ step: "x", at: t, answer: "done" }] }],
    view: { kind: "gone" },
    cap: 3,
    turns: 0,
    tick: 3,
    note,
  };
  return record("session", session);
}

export function held(text: string, returnsAt: number | null): StoredRecord {
  const t = Date.now() - 20 * HOUR;
  const body: SetDown = { id: crypto.randomUUID(), text, createdAt: t, returnsAt, status: "held", updatedAt: t };
  return record("set_down", body);
}

export const screenOf = (page: Page) => page.locator("[data-screen]");
export const kindOf = (page: Page) => screenOf(page).getAttribute("data-screen");

/** Answers screens one after another until a certain kind appears. */
export async function walkTo(page: Page, stop: string[], rate = "Yes"): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const kind = (await kindOf(page))!;
    if (stop.includes(kind)) return kind;
    const before = await page.locator("h1").first().textContent();
    if (kind === "checkin") await page.getByRole("button", { name: rate, exact: true }).click();
    else if (kind === "choose") await page.locator(".choice").first().click();
    else if (kind === "write") await page.locator(".btn-ghost").first().click();
    else if (kind === "breathe") await page.getByRole("button", { name: "That's enough" }).click();
    else if (kind === "wait") await page.getByRole("button", { name: "I'm done early" }).click();
    else if (kind === "close") await page.getByRole("button", { name: "Keep going" }).click();
    else await page.locator(".btn-step").first().click();
    await expect(page.locator("h1").first()).not.toHaveText(before!);
  }
  throw new Error(`Never reached ${stop.join(" or ")}`);
}

/** Collects anything the page complained about. */
export function complaints(page: Page): string[] {
  const heard: string[] = [];
  page.on("pageerror", (e) => heard.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Service Worker|404/.test(m.text())) heard.push(m.text());
  });
  return heard;
}
