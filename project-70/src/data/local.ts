import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import type { Kind, Store, StoredRecord } from "./types";

interface Schema extends DBSchema {
  records: { key: [string, string]; value: StoredRecord & { dirty: 0 | 1 }; indexes: { kind: string; dirty: number } };
  meta: { key: string; value: unknown };
}

const strip = ({ dirty: _, ...rest }: StoredRecord & { dirty: 0 | 1 }): StoredRecord => rest as StoredRecord;
const newer = (a: { updatedAt: number }, b: { updatedAt: number } | undefined) => !b || a.updatedAt > b.updatedAt;

/** Longer than this and the browser's storage is stuck. Nobody waits for a database in a bad moment. */
const STUCK = 4000;

/** IndexedDB on this device. Falls back to memory so the help still works. */
export async function openStore(name = "project-70", patience = STUCK): Promise<Store> {
  if (typeof indexedDB === "undefined") return memoryStore();
  let db: IDBPDatabase<Schema>;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const opening = openDB<Schema>(name, 1, {
      upgrade(d) {
        const records = d.createObjectStore("records", { keyPath: ["kind", "id"] });
        records.createIndex("kind", "kind");
        records.createIndex("dirty", "dirty");
        d.createObjectStore("meta");
      },
      // Another tab is upgrading. Let go so it isn't stuck.
      blocking: () => db?.close(),
    });
    const late = new Promise<null>((ok) => (timer = setTimeout(() => ok(null), patience)));
    const first = await Promise.race([opening, late]);
    if (!first) {
      void opening.then((d) => d.close(), () => {});
      return memoryStore();
    }
    db = first;
  } catch {
    return memoryStore();
  } finally {
    clearTimeout(timer);
  }

  return {
    durable: true,
    async all(kind) {
      const found = await db.getAllFromIndex("records", "kind", kind);
      return found.map(strip) as never;
    },
    async put(r) {
      await db.put("records", { ...r, dirty: 1 });
    },
    async merge(incoming) {
      const tx = db.transaction("records", "readwrite");
      let changed = 0;
      for (const r of incoming) {
        if (!newer(r, await tx.store.get([r.kind, r.id]))) continue;
        await tx.store.put({ ...r, dirty: 0 });
        changed++;
      }
      await tx.done;
      return changed;
    },
    async pending() {
      return (await db.getAllFromIndex("records", "dirty", 1)).map(strip);
    },
    async sent(records) {
      const tx = db.transaction("records", "readwrite");
      for (const r of records) {
        const now = await tx.store.get([r.kind, r.id]);
        if (now && now.updatedAt === r.updatedAt) await tx.store.put({ ...now, dirty: 0 });
      }
      await tx.done;
    },
    getMeta: async (key) => (await db.get("meta", key)) as never,
    async setMeta(key, value) {
      await db.put("meta", value, key);
    },
    async erase() {
      const tx = db.transaction(["records", "meta"], "readwrite");
      await Promise.all([tx.objectStore("records").clear(), tx.objectStore("meta").clear(), tx.done]);
    },
  };
}

export function memoryStore(): Store {
  const records = new Map<string, StoredRecord & { dirty: 0 | 1 }>();
  const meta = new Map<string, unknown>();
  const key = (r: { kind: Kind; id: string }) => `${r.kind}/${r.id}`;
  return {
    durable: false,
    all: async (kind) => [...records.values()].filter((r) => r.kind === kind).map(strip) as never,
    async put(r) {
      records.set(key(r), { ...r, dirty: 1 });
    },
    async merge(incoming) {
      let changed = 0;
      for (const r of incoming) {
        if (!newer(r, records.get(key(r)))) continue;
        records.set(key(r), { ...r, dirty: 0 });
        changed++;
      }
      return changed;
    },
    pending: async () => [...records.values()].filter((r) => r.dirty).map(strip),
    async sent(sent) {
      for (const r of sent) {
        const now = records.get(key(r));
        if (now && now.updatedAt === r.updatedAt) now.dirty = 0;
      }
    },
    getMeta: async (k) => meta.get(k) as never,
    async setMeta(k, v) {
      meta.set(k, v);
    },
    async erase() {
      records.clear();
      meta.clear();
    },
  };
}
