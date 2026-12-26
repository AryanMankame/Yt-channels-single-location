import type { SupabaseClient } from "@supabase/supabase-js";
import type { Domain, EntryKey, Outcome, Profile, Run, Session, SetDown, StateKey } from "@/engine";
import type { Remote, StoredRecord } from "./types";

/**
 * Supabase as the second copy. The device sends whole records; two database
 * functions (see supabase/migrations) unpack them into proper tables and pack
 * them up again. Row level security decides whose they are, not this file.
 */
export function supabaseRemote(client: SupabaseClient, account: string): Remote {
  return {
    name: "supabase",
    account,
    async push(records) {
      const batch: { sessions: unknown[]; set_downs: unknown[]; profile: unknown } = { sessions: [], set_downs: [], profile: null };
      for (const r of records) {
        const head = { id: r.id, updatedAt: r.updatedAt, deleted: r.deleted };
        if (r.kind === "session") batch.sessions.push(r.deleted || !r.body ? { ...head, deleted: true } : { ...head, ...sendable(r.body) });
        else if (r.kind === "set_down") batch.set_downs.push(r.deleted || !r.body ? { ...head, deleted: true } : { ...r.body, ...head });
        else if (r.body) batch.profile = { ...r.body, updatedAt: r.updatedAt };
      }
      const { error } = await client.rpc("save_records", { batch });
      if (error) throw new Error(error.message);
    },
    async pull(cursor) {
      const { data, error } = await client.rpc("changes_since", { since: cursor });
      if (error) throw new Error(error.message);
      const page = data as Page;
      const records: StoredRecord[] = [...page.sessions.map(toSession), ...page.set_downs.map(toSetDown)];
      if (page.profile) records.push(toProfile(page.profile));
      return { records, cursor: page.cursor, more: page.more };
    },
    async erase() {
      const { error } = await client.rpc("erase_my_data");
      if (error) throw new Error(error.message);
    },
  };
}

/** What a finished session needs to be useful again. The screen it ended on is not part of it. */
function sendable(s: Session) {
  const { entry, status, domain, beliefs, note, startedAt, endedAt, runs } = s;
  return { entry, status: status === "open" ? "left" : status, domain, beliefs, note, startedAt, endedAt, runs };
}

interface Page {
  cursor: string;
  more: boolean;
  profile: { name: string | null; region: string | null; activities: string[]; about: string | null; share_about: boolean; updated_at: string } | null;
  sessions: SessionRow[];
  set_downs: SetDownRow[];
}
interface SessionRow {
  id: string;
  entry: EntryKey | null;
  status: "done" | "left" | null;
  domain: Domain | null;
  beliefs: Record<StateKey, number> | null;
  note: string | null;
  started_at: string | null;
  ended_at: string | null;
  updated_at: string;
  deleted_at: string | null;
  runs: { id: string; key: string; kind: Run["kind"]; state: StateKey; outcome: Outcome | null; started_at: string; ended_at: string | null; steps: { step: string; answer: string; text: string | null; said: string | null; at: string }[] }[];
}
interface SetDownRow {
  id: string;
  session_id: string | null;
  text: string | null;
  status: SetDown["status"] | null;
  created_at: string | null;
  returns_at: string | null;
  updated_at: string;
  deleted_at: string | null;
}

const ms = (t: string) => new Date(t).getTime();
const maybe = (t: string | null) => (t === null ? undefined : ms(t));

function toSession(row: SessionRow): StoredRecord<"session"> {
  const head = { kind: "session" as const, id: row.id, updatedAt: ms(row.updated_at) };
  if (row.deleted_at || !row.entry || !row.status || !row.domain || !row.beliefs || !row.started_at) return { ...head, deleted: true, body: null };
  const runs: Run[] = row.runs.map((r) => ({
    id: r.id,
    key: r.key,
    kind: r.kind,
    state: r.state,
    startedAt: ms(r.started_at),
    endedAt: maybe(r.ended_at),
    outcome: r.outcome ?? undefined,
    steps: r.steps.map((s) => ({ step: s.step, answer: s.answer, at: ms(s.at), text: s.text ?? undefined, said: s.said ?? undefined })),
  }));
  const body: Session = {
    id: row.id,
    entry: row.entry,
    status: row.status,
    startedAt: ms(row.started_at),
    updatedAt: head.updatedAt,
    endedAt: maybe(row.ended_at),
    beliefs: row.beliefs,
    domain: row.domain,
    slots: {},
    runs,
    view: { kind: "gone" },
    cap: 3,
    turns: 0,
    tick: 0,
    note: row.note ?? undefined,
  };
  return { ...head, deleted: false, body };
}

function toSetDown(row: SetDownRow): StoredRecord<"set_down"> {
  const head = { kind: "set_down" as const, id: row.id, updatedAt: ms(row.updated_at) };
  if (row.deleted_at || row.text === null || !row.status || !row.created_at) return { ...head, deleted: true, body: null };
  return {
    ...head,
    deleted: false,
    body: { id: row.id, text: row.text, status: row.status, createdAt: ms(row.created_at), returnsAt: maybe(row.returns_at) ?? null, updatedAt: head.updatedAt, sessionId: row.session_id ?? undefined },
  };
}

function toProfile(p: NonNullable<Page["profile"]>): StoredRecord<"profile"> {
  const updatedAt = ms(p.updated_at);
  const body: Profile & { id: "me"; updatedAt: number } = {
    id: "me",
    updatedAt,
    name: p.name ?? undefined,
    region: p.region ?? undefined,
    activities: p.activities,
    about: p.about ?? undefined,
    shareAbout: p.share_about,
  };
  return { kind: "profile", id: "me", updatedAt, deleted: false, body };
}
