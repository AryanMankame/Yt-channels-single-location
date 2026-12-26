import { afterEach, describe, expect, it, vi } from "vitest";
import { artifactRemote, type PageDb, type PageQuery } from "@/data/artifact";
import { memoryStore } from "@/data/local";
import { Sync } from "@/data/sync";
import { record, type StoredRecord } from "@/data/types";

/** The page's storage, as its documentation describes it: whole documents, frozen reads, plain-object errors. */
function pageDb() {
  const docs = new Map<string, Record<string, unknown>>();
  const state = { docs, writes: 0, busy: new Set<string>(), broken: false as boolean | "silent" };
  const answer = async () => {
    if (state.broken === "silent") await new Promise(() => {});
    if (state.broken) throw { code: "unavailable", message: "try later" };
    await Promise.resolve();
  };
  const query = (path: string, tests: ((d: Record<string, unknown>) => boolean)[] = [], order?: string, max = 1000): PageQuery => ({
    where: (f, op, v) => {
      if (op !== ">") throw new Error("not needed here");
      return query(path, [...tests, (d) => (d[f] as number) > (v as number)], order, max);
    },
    orderBy: (f) => query(path, tests, f, max),
    limit: (n) => query(path, tests, order, n),
    async get() {
      await answer();
      const found = [...docs].filter(([k, d]) => k.startsWith(`${path}/`) && tests.every((t) => t(d)));
      if (order) found.sort((a, b) => (a[1][order] as number) - (b[1][order] as number));
      return { docs: found.slice(0, max).map(([k, d]) => ({ id: k.slice(path.length + 1), data: () => Object.freeze(d) })) };
    },
  });
  const db: PageDb = {
    collection: (path) => {
      expect(path.split("/").length % 2).toBe(1);
      return Object.assign(query(path), {
        doc: (id: string) => {
          expect(id).toMatch(/^[\w.~:@+-]{1,200}$/);
          const key = `${path}/${id}`;
          return {
            get: async () => (await answer(), { exists: docs.has(key), data: () => docs.get(key) }),
            async set(d: Record<string, unknown>) {
              expect(state.busy.has(key)).toBe(false);
              state.busy.add(key);
              await answer();
              docs.set(key, d);
              state.writes++;
              state.busy.delete(key);
            },
            delete: async () => (await answer(), void docs.delete(key)),
          };
        },
      });
    },
  };
  return { db, state };
}

const note = (id: string, updatedAt: number, text = id): StoredRecord => record("set_down", { id, text, createdAt: 1, returnsAt: null, status: "held", updatedAt });

afterEach(() => vi.useRealTimers());

describe("the private storage of a page inside Claude", () => {
  it("keeps everything under this person's own path", async () => {
    const { db, state } = pageDb();
    await artifactRemote(db, "u1").push([note("a", 10), note("b", 20)]);
    expect([...state.docs.keys()].sort()).toEqual(["data/users/u1/set_down~a", "data/users/u1/set_down~b"]);
    expect((await artifactRemote(db, "u2").pull(null)).records).toEqual([]);
  });

  it("never lets an older change overwrite a newer one", async () => {
    const { db } = pageDb();
    const remote = artifactRemote(db, "u1");
    await remote.push([note("a", 20, "new")]);
    await remote.push([note("a", 10, "old")]);
    const { records } = await remote.pull(null);
    expect(records).toEqual([note("a", 20, "new")]);
    // What comes back can be changed. What the storage hands out can't.
    expect(() => ((records[0]!.body as { text: string }).text = "mine")).not.toThrow();
  });

  it("brings everything, however many there are, and later only what is recent", async () => {
    const { db } = pageDb();
    const remote = artifactRemote(db, "u1");
    await remote.push(Array.from({ length: 1203 }, (_, i) => note(`n${i}`, i + 1)));
    const all = await remote.pull(null);
    expect(new Set(all.records.map((r) => r.id)).size).toBe(1203);
    vi.useFakeTimers({ now: Date.now() + 5 * 86_400_000, toFake: ["Date"] });
    await remote.push([note("late", 5)]);
    const cursor = (await remote.pull(all.cursor)).cursor!;
    vi.setSystemTime(Date.now() + 5 * 86_400_000);
    await remote.push([note("later", 6)]);
    // The newest are read twice in case clocks disagree. The 1203 old ones are not.
    expect((await remote.pull(cursor)).records.map((r) => r.id)).toEqual(["late", "later"]);
  });

  it("carries deletions between devices, and ignores rubbish", async () => {
    const { db, state } = pageDb();
    const [phone, laptop] = [memoryStore(), memoryStore()];
    const sync = (store: typeof phone) => new Sync(store, artifactRemote(db, "u1"), () => {}, () => {}).run();
    await phone.put(note("a", 10));
    await sync(phone);
    state.docs.set("data/users/u1/odd", { kind: "other", id: 4, sentAt: 5 });
    await sync(laptop);
    expect((await laptop.all("set_down")).map((r) => r.id)).toEqual(["a"]);
    await laptop.put({ kind: "set_down", id: "a", updatedAt: 11, deleted: true, body: null });
    await sync(laptop);
    await sync(phone);
    expect((await phone.all("set_down")).filter((r) => !r.deleted)).toEqual([]);
  });

  it("erases all of it", async () => {
    const { db, state } = pageDb();
    const remote = artifactRemote(db, "u1");
    await remote.push(Array.from({ length: 620 }, (_, i) => note(`n${i}`, i + 1)));
    await artifactRemote(db, "u2").push([note("theirs", 1)]);
    await remote.erase();
    expect([...state.docs.keys()]).toEqual(["data/users/u2/set_down~theirs"]);
  });

  it("turns refusals and silence into ordinary errors, so sync can try again", async () => {
    const { db, state } = pageDb();
    const remote = artifactRemote(db, "u1");
    state.broken = true;
    await expect(remote.pull(null)).rejects.toThrow("unavailable");
    state.broken = "silent";
    vi.useFakeTimers();
    const waiting = expect(remote.pull(null)).rejects.toThrow("no answer");
    await vi.advanceTimersByTimeAsync(26_000);
    await waiting;
  });
});
