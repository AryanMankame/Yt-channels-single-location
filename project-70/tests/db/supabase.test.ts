import "fake-indexeddb/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";
import { openStore } from "@/data/local";
import { supabaseRemote } from "@/data/supabase";
import { Sync } from "@/data/sync";
import { record, type Remote, type StoredRecord } from "@/data/types";
import { advance, begin, type Ctx, type Event, present, type Profile, type Session, type SetDown } from "@/engine";
import { key } from "./gateway";

const URL = "http://127.0.0.1:54321";
const id = () => crypto.randomUUID();
const make = () => createClient(URL, key(), { auth: { persistSession: false, autoRefreshToken: false } });

async function person(name: string): Promise<{ client: SupabaseClient; uid: string; remote: Remote }> {
  const client = make();
  const { data, error } = await client.auth.signUp({ email: `${name}-${id()}@example.com`, password: "a-long-test-password" });
  if (error) throw error;
  const uid = data.user!.id;
  return { client, uid, remote: supabaseRemote(client, uid) };
}

/** A real session, played through the engine: one refusal, one smaller step, help that worked. */
function lived(note = "Water first."): Session {
  const c: Ctx = { now: Date.now() - 60_000, hour: 14, history: [], profile: { activities: [], shareAbout: false }, coach: false, newId: id };
  let { session } = begin("overthinking", c);
  session = advance(session, { type: "choose", key: "might" }, c).session;
  for (let i = 0; i < 30 && session.status === "open"; i++) {
    const s = present(session, c);
    const e: Event =
      s.kind === "checkin" ? { type: "rate", rating: "helped" } : s.kind === "close" ? { type: "enough", note } : s.choices ? { type: "choose", key: s.choices[0]!.key } : s.kind === "write" ? { type: "done", text: "The talk on Friday" } : { type: "done" };
    session = advance(session, e, c).session;
  }
  return session;
}
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

let a: Awaited<ReturnType<typeof person>>;
let b: Awaited<ReturnType<typeof person>>;
beforeAll(async () => {
  [a, b] = await Promise.all([person("a"), person("b")]);
});

describe("round trip", () => {
  it("brings back exactly what was lived", async () => {
    const s = lived();
    expect(s.status).toBe("done");
    await a.remote.push([record("session", s)]);
    const { records, cursor } = await a.remote.pull(null);
    const back = records.find((r) => r.id === s.id)!.body as Session;
    expect(clean(back)).toEqual(clean({ ...s, slots: {}, view: { kind: "gone" }, cap: 3, turns: 0, tick: 0 }));
    expect(cursor).toBeTruthy();
  });

  it("keeps what was set down, with its return date", async () => {
    const now = Date.now();
    const item: SetDown = { id: id(), text: "The talk on Friday", createdAt: now, returnsAt: now + 3_600_000, status: "held", updatedAt: now };
    const forGood: SetDown = { id: id(), text: "What they think", createdAt: now, returnsAt: null, status: "held", updatedAt: now };
    await a.remote.push([record("set_down", item), record("set_down", forGood)]);
    const { records } = await a.remote.pull(null);
    expect(clean(records.find((r) => r.id === item.id)!.body)).toEqual(item);
    expect(clean(records.find((r) => r.id === forGood.id)!.body)).toEqual(forGood);
  });

  it("keeps the profile, one per person", async () => {
    const me: Profile & { id: "me"; updatedAt: number } = { id: "me", activities: ["Badminton"], shareAbout: true, name: "Sam", region: "IN", about: "Likes to know why.", updatedAt: Date.now() };
    await a.remote.push([record("profile", me)]);
    const { records } = await a.remote.pull(null);
    expect(clean(records.find((r) => r.kind === "profile")!.body)).toEqual(me);
    expect((await b.remote.pull(null)).records.find((r) => r.kind === "profile")).toBeUndefined();
  });
});

describe("newest wins", () => {
  it("ignores an older copy and accepts a newer one", async () => {
    const s = lived("First");
    await a.remote.push([record("session", s)]);
    await a.remote.push([record("session", { ...s, note: "Stale", updatedAt: s.updatedAt - 1000 })]);
    const read = async () => ((await a.remote.pull(null)).records.find((r) => r.id === s.id)!.body as Session).note;
    expect(await read()).toBe("First");
    await a.remote.push([record("session", { ...s, note: "Newer", updatedAt: s.updatedAt + 1000 })]);
    expect(await read()).toBe("Newer");
  });

  it("can be sent the same thing twice", async () => {
    const s = lived();
    await a.remote.push([record("session", s)]);
    await a.remote.push([record("session", s)]);
    const { count } = await a.client.from("intervention_runs").select("*", { count: "exact", head: true }).eq("session_id", s.id);
    expect(count).toBe(s.runs.length);
  });

  it("doesn't let a clock set to next year win forever", async () => {
    const now = Date.now();
    const item: SetDown = { id: id(), text: "From the future", createdAt: now, returnsAt: null, status: "held", updatedAt: now + 365 * 86_400_000 };
    await a.remote.push([record("set_down", item)]);
    const back = (await a.remote.pull(null)).records.find((r) => r.id === item.id)!;
    expect(back.updatedAt).toBeLessThan(now + 6 * 60_000);
  });

  it("saves all of a batch or none of it", async () => {
    const good = lived();
    const bad = { ...lived(), entry: "nonsense" } as unknown as Session;
    await expect(a.remote.push([record("session", good), record("session", bad)])).rejects.toThrow();
    expect((await a.remote.pull(null)).records.some((r) => r.id === good.id)).toBe(false);
  });
});

describe("deleting", () => {
  it("removes the content everywhere and says so to other devices", async () => {
    const s = lived("Private words");
    await a.remote.push([record("session", s)]);
    await a.remote.push([{ kind: "session", id: s.id, updatedAt: s.updatedAt + 1000, deleted: true, body: null }]);
    const back = (await a.remote.pull(null)).records.find((r) => r.id === s.id)!;
    expect(back.deleted).toBe(true);
    const row = await a.client.from("unblock_sessions").select("*").eq("id", s.id).single();
    expect(row.data).toMatchObject({ note: null, entry: null, beliefs: null });
    const { count } = await a.client.from("intervention_runs").select("*", { count: "exact", head: true }).eq("session_id", s.id);
    expect(count).toBe(0);
  });

  it("erases one person completely and nobody else", async () => {
    const c = await person("c");
    await c.remote.push([record("session", lived()), record("profile", { id: "me", activities: [], shareAbout: false, updatedAt: Date.now() })]);
    await c.client.from("ai_calls").insert({ purpose: "unblock", model: "m", prompt_version: "v", outcome: "ok", latency_ms: 1 });
    const before = (await a.remote.pull(null)).records.length;
    await c.remote.erase();
    expect((await c.remote.pull(null)).records).toEqual([]);
    expect((await c.client.from("ai_calls").select("id")).data).toEqual([]);
    expect((await a.remote.pull(null)).records.length).toBe(before);
  });
});

describe("only ever your own", () => {
  const TABLES = ["profiles", "unblock_sessions", "intervention_runs", "unblock_steps", "set_downs", "ai_calls"];

  it("shows nothing of one person to another", async () => {
    await a.remote.push([record("session", lived("Only mine"))]);
    await a.client.from("ai_calls").insert({ purpose: "unblock", model: "m", prompt_version: "v", outcome: "ok", latency_ms: 1 });
    for (const t of TABLES) {
      const mine = await a.client.from(t).select("*");
      expect(mine.error, t).toBeNull();
      expect(mine.data!.length, t).toBeGreaterThan(0);
      const theirs = await b.client.from(t).select("*");
      expect(theirs.data, t).toEqual([]);
    }
  });

  it("shows nothing at all without signing in", async () => {
    const nobody = make();
    for (const t of TABLES) expect((await nobody.from(t).select("*")).error, t).not.toBeNull();
    expect((await nobody.rpc("save_records", { batch: {} })).error).not.toBeNull();
    expect((await nobody.rpc("changes_since", {})).error).not.toBeNull();
    expect((await nobody.rpc("erase_my_data")).error).not.toBeNull();
  });

  it("can't take over, change or attach to someone else's session", async () => {
    const s = lived("Mine");
    await a.remote.push([record("session", s)]);
    // Same id, sent by someone else, with a newer time.
    await expect(b.remote.push([record("session", { ...s, note: "Theirs now", updatedAt: s.updatedAt + 5000 })])).rejects.toThrow();
    await b.client.from("unblock_sessions").update({ note: "x" }).eq("id", s.id);
    await b.client.from("unblock_sessions").delete().eq("id", s.id);
    const run = await b.client.from("intervention_runs").insert({ id: id(), session_id: s.id, position: 90, key: "arrive", kind: "help", state: "clarity", started_at: new Date().toISOString() });
    expect(run.error).not.toBeNull();
    const forged = await b.client.from("unblock_sessions").insert({ id: id(), user_id: a.uid, entry: "eating", status: "done", domain: "eating", beliefs: {}, started_at: new Date().toISOString(), updated_at: new Date().toISOString() });
    expect(forged.error).not.toBeNull();
    expect(((await a.remote.pull(null)).records.find((r) => r.id === s.id)!.body as Session).note).toBe("Mine");
  });

  it("doesn't let the call log be rewritten to get round the limit", async () => {
    await a.client.from("ai_calls").insert({ purpose: "unblock", model: "m", prompt_version: "v", outcome: "ok", latency_ms: 1 });
    expect((await a.client.from("ai_calls").delete().eq("user_id", a.uid)).error).not.toBeNull();
    expect((await a.client.from("ai_calls").update({ created_at: "2001-01-01" }).eq("user_id", a.uid)).error).not.toBeNull();
  });
});

describe("two devices", () => {
  const device = async (name: string, remote: Remote) => {
    const store = await openStore(`${name}-${id()}`);
    const states: string[] = [];
    return { store, states, sync: new Sync(store, remote, (s) => states.push(s.status), () => {}) };
  };

  it("end up with the same history", async () => {
    const d = await person("d");
    const phone = await device("phone", d.remote);
    const laptop = await device("laptop", d.remote);
    const one = lived("On the phone");
    const two = lived("On the laptop");
    await phone.store.put(record("session", one));
    await laptop.store.put(record("session", two));
    await phone.sync.run();
    await laptop.sync.run();
    await phone.sync.run();
    const ids = async (s: typeof phone) => (await s.store.all("session")).map((r) => r.id).sort();
    expect(await ids(phone)).toEqual([one.id, two.id].sort());
    expect(await ids(laptop)).toEqual([one.id, two.id].sort());
    expect(await phone.store.pending()).toEqual([]);

    // Deleted on one, gone from the other.
    await laptop.store.put({ kind: "session", id: one.id, updatedAt: Date.now() + 1000, deleted: true, body: null } as StoredRecord);
    await laptop.sync.run();
    await phone.sync.run();
    expect((await phone.store.all("session")).find((r) => r.id === one.id)!.deleted).toBe(true);
  });

  it("pages through a long history without missing any", async () => {
    const e = await person("e");
    const now = Date.now();
    const items = Array.from({ length: 460 }, (_, i): SetDown => ({ id: id(), text: `Thought ${i}`, createdAt: now, returnsAt: null, status: "held", updatedAt: now + i }));
    const first = await device("first", e.remote);
    for (const item of items) await first.store.put(record("set_down", item));
    await first.sync.run();
    const fresh = await device("fresh", e.remote);
    await fresh.sync.run();
    expect((await fresh.store.all("set_down")).length).toBe(460);
    expect(fresh.states.at(-1)).toBe("synced");
  });
});
