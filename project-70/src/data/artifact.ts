import { type Kind, KINDS, type Remote, type StoredRecord } from "./types";

/** The few calls this file makes to the storage of a page inside Claude. */
export interface PageDoc {
  get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>;
  set(data: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
}
export interface PageQuery {
  where(field: string, op: string, value: unknown): PageQuery;
  orderBy(field: string, dir?: "asc" | "desc"): PageQuery;
  limit(n: number): PageQuery;
  get(): Promise<{ docs: { id: string; data(): Record<string, unknown> | undefined }[] }>;
}
export interface PageDb {
  collection(path: string): PageQuery & { doc(id: string): PageDoc };
}

/** Clocks on different devices disagree, so the last two days are always read again. */
const OVERLAP = 2 * 86_400_000;
const PAGE = 500;
const SLOW = 25_000;

/**
 * One person's private corner of the page's own database. Nobody else can read
 * it, not even other people the page is shared with. One document per record.
 */
export function artifactRemote(db: PageDb, me: string): Remote {
  const list = db.collection(`data/users/${me}`);
  let last = 0;
  /** When it was sent, by this device's clock. Never the same twice, so pages never split a tie. */
  const stamp = () => (last = Math.max(Date.now(), last + 1));

  return {
    name: "claude",
    account: me,

    async push(records) {
      await inFours(records, async (r) => {
        const doc = list.doc(`${r.kind}~${r.id}`);
        const there = (await within(doc.get())).data();
        // Another device may have sent something newer while this one was offline.
        if (there && Number(there.updatedAt) > r.updatedAt) return;
        const { kind, id, updatedAt, deleted, body } = r;
        await within(doc.set(JSON.parse(JSON.stringify({ kind, id, updatedAt, deleted, body, sentAt: stamp() }))));
      });
    },

    async pull(cursor) {
      const since = Number(cursor) || 0;
      const records: StoredRecord[] = [];
      let from = since ? since - OVERLAP : 0;
      for (;;) {
        const { docs } = await within(list.where("sentAt", ">", from).orderBy("sentAt").limit(PAGE).get());
        for (const d of docs) {
          const data = d.data() ?? {};
          from = Math.max(from, Number(data.sentAt) || 0);
          const r = read(data);
          if (r) records.push(r);
        }
        if (docs.length < PAGE) break;
      }
      const newest = Math.max(since, from);
      return { records, cursor: newest > 0 ? String(newest) : null, more: false };
    },

    async erase() {
      const gone = new Set<string>();
      for (;;) {
        const { docs } = await within(list.limit(PAGE).get());
        const left = docs.filter((d) => !gone.has(d.id));
        if (!left.length) return;
        await inFours(left, async (d) => {
          await within(list.doc(d.id).delete());
          gone.add(d.id);
        });
      }
    },
  };
}

function read(d: Record<string, unknown>): StoredRecord | null {
  const { kind, id, updatedAt, deleted, body } = d;
  if (!KINDS.includes(kind as Kind) || typeof id !== "string" || typeof updatedAt !== "number") return null;
  if (deleted !== true && (typeof body !== "object" || body === null)) return null;
  // What comes back is frozen. The app needs its own copy.
  return { kind, id, updatedAt, deleted: deleted === true, body: deleted === true ? null : structuredClone(body) } as StoredRecord;
}

/** Different documents may be written side by side, a few at a time. */
async function inFours<T>(items: readonly T[], work: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
    }),
  );
}

/** This storage can go quiet without an error when the connection drops, and it rejects with plain objects. */
async function within<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<never>((_, no) => (timer = setTimeout(() => no(new Error("no answer")), SLOW)));
  try {
    return await Promise.race([work, slow]);
  } catch (e) {
    throw e instanceof Error ? e : new Error((e as { code?: string })?.code ?? "unknown");
  } finally {
    clearTimeout(timer);
  }
}
