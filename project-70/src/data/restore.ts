import { z } from "zod";
import { DOMAINS, ENTRIES, type Session, STATES } from "@/engine";
import { record, type Store, type StoredRecord } from "./types";

/** What a backup file has to look like. A file can come from anywhere, so all of it is checked. */
const time = z.number().int().positive();
const run = z.object({
  id: z.string().min(1),
  key: z.string().min(1).max(60),
  kind: z.enum(["help", "ask", "coach"]),
  state: z.enum(STATES),
  startedAt: time,
  endedAt: time.optional(),
  outcome: z.enum(["helped", "a_little", "no", "worse", "cant", "other", "left", "passed"]).optional(),
  steps: z.array(z.object({ step: z.string(), at: time, answer: z.string(), text: z.string().optional(), said: z.string().optional() })),
});
const session = z.object({
  id: z.uuid(),
  entry: z.enum(ENTRIES),
  status: z.enum(["done", "left"]),
  startedAt: time,
  updatedAt: time,
  endedAt: time.optional(),
  beliefs: z.record(z.enum(STATES), z.number()),
  domain: z.enum(DOMAINS),
  slots: z.record(z.string(), z.string()).default({}),
  runs: z.array(run),
  note: z.string().optional(),
});
const setDown = z.object({ id: z.uuid(), text: z.string(), createdAt: time, returnsAt: time.nullable(), status: z.enum(["held", "closed"]), sessionId: z.string().optional(), updatedAt: time });
const profile = z.object({
  id: z.literal("me").default("me"),
  name: z.string().max(80).optional(),
  activities: z.array(z.string().max(60)).max(20).default([]),
  region: z.string().regex(/^[A-Z]{2}$/).optional(),
  about: z.string().max(4000).optional(),
  shareAbout: z.boolean().default(false),
  updatedAt: time.optional(),
});
const backup = z.object({
  app: z.literal("project-70"),
  version: z.literal(1),
  profile: profile.nullish(),
  sessions: z.array(session).default([]),
  setDowns: z.array(setDown).default([]),
});

/** Adds what is missing and updates what is older. Never removes anything. */
export async function readBackup(store: Store, text: string, now: number): Promise<{ ok: true; added: number } | { ok: false }> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false };
  }
  const parsed = backup.safeParse(raw);
  if (!parsed.success) return { ok: false };
  const b = parsed.data;
  const incoming: StoredRecord[] = [
    ...b.sessions.map((s) => record("session", { ...s, beliefs: s.beliefs as Session["beliefs"], view: { kind: "gone" }, cap: 3, turns: 0, tick: 0 })),
    ...b.setDowns.map((s) => record("set_down", s)),
  ];
  // A profile file without a date was written by hand, just now.
  if (b.profile) incoming.push(record("profile", { ...b.profile, updatedAt: b.profile.updatedAt ?? now }));

  const have = new Map((await Promise.all([store.all("session"), store.all("set_down"), store.all("profile")])).flat().map((r) => [`${r.kind}/${r.id}`, r.updatedAt]));
  let added = 0;
  for (const r of incoming) {
    if ((have.get(`${r.kind}/${r.id}`) ?? 0) >= r.updatedAt) continue;
    await store.put(r);
    added++;
  }
  return { ok: true, added };
}
