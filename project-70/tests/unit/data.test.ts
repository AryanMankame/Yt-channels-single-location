import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeBackup } from "@/data/backup";
import { memoryStore, openStore } from "@/data/local";
import { readBackup } from "@/data/restore";
import { Sync, type SyncState } from "@/data/sync";
import { record, type Remote, type Store, type StoredRecord } from "@/data/types";
import type { Session, SetDown } from "@/engine";
import { past } from "./kit";

let n = 0;
const thought = (text: string, updatedAt = 1000, id = `t${++n}`): StoredRecord<"set_down"> =>
  record("set_down", { id, text, createdAt: 1000, returnsAt: null, status: "held", updatedAt } satisfies SetDown);
const session = (over: Partial<Session> = {}) => record("session", { ...past("anxious", "arrive", "overwhelm", "helped"), ...over });

/** A server that remembers, and can be told to fail. */
function fakeRemote() {
  const rows = new Map<string, StoredRecord & { seq: number }>();
  let seq = 0;
  const r = {
    name: "fake",
    account: "one",
    failing: false,
    pushes: [] as StoredRecord[][],
    during: undefined as undefined | (() => Promise<void>),
    async push(records: StoredRecord[]) {
      if (r.failing) throw new Error("no signal");
      r.pushes.push(records);
      for (const x of records) {
        const have = rows.get(x.id);
        if (!have || have.updatedAt < x.updatedAt) rows.set(x.id, { ...x, seq: ++seq });
      }
      await r.during?.();
    },
    async pull(cursor: string | null) {
      if (r.failing) throw new Error("no signal");
      const after = Number(cursor ?? 0);
      const found = [...rows.values()].filter((x) => x.seq > after).sort((a, b) => a.seq - b.seq);
      const page = found.slice(0, 3);
      return { records: page.map(({ seq: _, ...x }) => x as StoredRecord), cursor: String(page.at(-1)?.seq ?? after), more: found.length > 3 };
    },
    async erase() {
      rows.clear();
    },
  };
  return r satisfies Remote;
}

describe.each([
  ["on this device", () => openStore(`t-${++n}`)],
  ["in memory", async () => memoryStore()],
])("store %s", (_name, open: () => Promise<Store>) => {
  it("keeps what it is given, by kind", async () => {
    const s = await open();
    const t = thought("one");
    await s.put(t);
    await s.put(session());
    expect(await s.all("set_down")).toEqual([t]);
    expect(await s.all("session")).toHaveLength(1);
  });

  it("only takes something from elsewhere if it is newer", async () => {
    const s = await open();
    await s.put(thought("mine", 2000, "x"));
    expect(await s.merge([thought("older", 1000, "x")])).toBe(0);
    expect(await s.merge([thought("same", 2000, "x")])).toBe(0);
    expect((await s.all("set_down"))[0]!.body!.text).toBe("mine");
    expect(await s.merge([thought("newer", 3000, "x")])).toBe(1);
    expect((await s.all("set_down"))[0]!.body!.text).toBe("newer");
    expect(await s.pending()).toEqual([]);
  });

  it("still remembers to send a change made while the last one was being sent", async () => {
    const s = await open();
    const before = thought("before", 1000, "x");
    await s.put(before);
    await s.put(thought("after", 2000, "x"));
    await s.sent([before]);
    expect((await s.pending()).map((r) => (r.body as SetDown).text)).toEqual(["after"]);
  });

  it("forgets everything when asked", async () => {
    const s = await open();
    await s.put(thought("one"));
    await s.setMeta("cursor", "9");
    await s.erase();
    expect(await s.all("set_down")).toEqual([]);
    expect(await s.getMeta("cursor")).toBeUndefined();
  });
});

describe("sync", () => {
  afterEach(() => vi.useRealTimers());

  const setup = async (remote = fakeRemote()) => {
    const store = await openStore(`s-${++n}`);
    const states: SyncState[] = [];
    let changes = 0;
    const sync = new Sync(store, remote, (s) => states.push(s), () => changes++);
    return { store, remote, states, sync, changes: () => changes };
  };

  it("sends and fetches until there is nothing left", async () => {
    const a = await setup();
    for (let i = 0; i < 8; i++) await a.store.put(thought(`t${i}`));
    await a.sync.run();
    expect(await a.store.pending()).toEqual([]);
    const b = await setup(a.remote);
    await b.sync.run();
    expect(await b.store.all("set_down")).toHaveLength(8);
    expect(b.changes()).toBe(1);
    expect(b.states.at(-1)!.status).toBe("synced");
  });

  it("keeps a session that is still going on this device", async () => {
    const a = await setup();
    await a.store.put(session({ status: "open", id: "open" }));
    await a.store.put(session({ id: "finished" }));
    await a.sync.run();
    expect(a.remote.pushes.flat().map((r) => r.id)).toEqual(["finished"]);
    expect((await a.store.pending()).map((r) => r.id)).toEqual(["open"]);
  });

  it("loses nothing when the connection fails, and tries again by itself", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const a = await setup();
    a.remote.failing = true;
    await a.store.put(thought("safe"));
    await a.sync.run();
    expect(a.states.at(-1)).toMatchObject({ status: "waiting", reason: "failed" });
    expect(await a.store.pending()).toHaveLength(1);
    a.remote.failing = false;
    await vi.advanceTimersByTimeAsync(9000);
    vi.useRealTimers();
    await vi.waitFor(() => expect(a.states.at(-1)!.status).toBe("synced"));
    expect(await a.store.pending()).toHaveLength(0);
    a.sync.stop();
  });

  it("never runs twice at once", async () => {
    const a = await setup();
    await a.store.put(thought("one"));
    let going = 0;
    let most = 0;
    a.remote.during = async () => {
      most = Math.max(most, ++going);
      await new Promise((r) => setTimeout(r, 5));
      going--;
    };
    await Promise.all([a.sync.run(), a.sync.run(), a.sync.run()]);
    expect(most).toBe(1);
    a.sync.stop();
  });

  it("stops completely when told to", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const a = await setup();
    await a.store.put(thought("one"));
    a.sync.nudge();
    a.sync.stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(a.remote.pushes).toEqual([]);
  });
});

describe("when the browser's storage is stuck", () => {
  it("stops waiting and helps anyway", async () => {
    vi.stubGlobal("indexedDB", { open: () => ({ addEventListener() {}, removeEventListener() {} }) });
    const s = await openStore("stuck", 30);
    vi.unstubAllGlobals();
    expect(s.durable).toBe(false);
    await s.put(thought("still here"));
    expect(await s.all("set_down")).toHaveLength(1);
  });
});

describe("a copy in a file", () => {
  it("brings back exactly what was there, and adding it twice changes nothing", async () => {
    const from = memoryStore();
    await from.put(session({ id: crypto.randomUUID() }));
    await from.put(thought("one", 1000, crypto.randomUUID()));
    await from.put(record("profile", { id: "me", name: "Sam", activities: ["running"], shareAbout: false, updatedAt: 5 }));
    await from.put({ kind: "set_down", id: crypto.randomUUID(), updatedAt: 7, deleted: true, body: null });
    const text = JSON.stringify(await makeBackup(from));
    const to = memoryStore();
    expect(await readBackup(to, text, 9000)).toEqual({ ok: true, added: 3 });
    for (const kind of ["session", "set_down", "profile"] as const) {
      // Which screen it was on is not kept: a finished session has none.
      const kept = (rows: StoredRecord[]) => rows.filter((r) => !r.deleted).map((r) => ({ ...r.body, tick: 0 }));
      expect(kept(await to.all(kind))).toEqual(kept(await from.all(kind)));
    }
    expect(await readBackup(to, text, 9500)).toEqual({ ok: true, added: 0 });
  });

  it("takes a file with only a profile in it", async () => {
    const to = memoryStore();
    const text = JSON.stringify({ app: "project-70", version: 1, profile: { name: "Sam", activities: ["cricket"], about: "Be direct.", shareAbout: true } });
    expect(await readBackup(to, text, 9000)).toEqual({ ok: true, added: 1 });
    expect((await to.all("profile"))[0]!.body).toMatchObject({ name: "Sam", about: "Be direct.", updatedAt: 9000 });
  });

  it.each(["", "{", "[]", '{"app":"other"}', '{"app":"project-70","version":1,"sessions":[{"id":4}]}'])("refuses %j and changes nothing", async (text) => {
    const to = memoryStore();
    expect(await readBackup(to, text, 9000)).toEqual({ ok: false });
    expect(await to.pending()).toEqual([]);
  });
});
