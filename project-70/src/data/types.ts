import type { Profile, Session, SetDown } from "@/engine";

/** What is stored. One record per thing, newest version wins. */
export interface Kinds {
  session: Session;
  set_down: SetDown;
  profile: Profile & { id: "me"; updatedAt: number };
}
export type Kind = keyof Kinds;
export const KINDS: readonly Kind[] = ["session", "set_down", "profile"];

export type StoredRecord<K extends Kind = Kind> = {
  [P in K]: {
    kind: P;
    id: string;
    /** Milliseconds, set by the device that made the change. */
    updatedAt: number;
    /** A deleted record keeps its id and nothing else. */
    deleted: boolean;
    body: Kinds[P] | null;
  };
}[K];

/** Storage on this device. The app only ever reads from here. */
export interface Store {
  /** False when the browser refuses to keep anything (some private modes). */
  readonly durable: boolean;
  all<K extends Kind>(kind: K): Promise<StoredRecord<K>[]>;
  /** Write and mark for sync. */
  put(record: StoredRecord): Promise<void>;
  /** Write something that came from elsewhere. Ignored if this device has something newer. */
  merge(records: StoredRecord[]): Promise<number>;
  /** Changes not yet sent anywhere. */
  pending(): Promise<StoredRecord[]>;
  /** Clear the mark, unless the record changed again while it was being sent. */
  sent(records: StoredRecord[]): Promise<void>;
  getMeta<T>(key: string): Promise<T | undefined>;
  setMeta(key: string, value: unknown): Promise<void>;
  erase(): Promise<void>;
}

/** Somewhere else to keep a copy: Supabase, or a private artifact database. */
export interface Remote {
  /** Shown in Settings, so it is clear where the data is. */
  readonly name: string;
  /** Separates accounts, so one person's cursor is never used for another. */
  readonly account: string;
  push(records: StoredRecord[]): Promise<void>;
  /** Everything changed since the cursor. The same record may come twice; `more` means ask again. */
  pull(cursor: string | null): Promise<{ records: StoredRecord[]; cursor: string | null; more: boolean }>;
  erase(): Promise<void>;
}

export const record = <K extends Kind>(kind: K, body: Kinds[K] & { id: string; updatedAt: number }): StoredRecord<K> =>
  ({ kind, id: body.id, updatedAt: body.updatedAt, deleted: false, body }) as unknown as StoredRecord<K>;
