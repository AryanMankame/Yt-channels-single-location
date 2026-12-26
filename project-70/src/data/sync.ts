import type { Remote, Store, StoredRecord } from "./types";

export type SyncState =
  | { status: "off" }
  | { status: "working" }
  | { status: "synced"; at: number }
  | { status: "waiting"; reason: "offline" | "failed"; detail?: string };

/** A session still in progress belongs to the device it is on. It is sent once it ends. */
const ready = (r: StoredRecord) => r.deleted || r.kind !== "session" || r.body?.status !== "open";

/**
 * Sends what changed here, then fetches what changed elsewhere. The app never
 * waits for it: everything is already saved on this device. Runs one at a
 * time, and tries again with growing pauses when something is wrong.
 */
export class Sync {
  private running: Promise<void> | null = null;
  private again = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private misses = 0;
  private stopped = false;

  constructor(
    private store: Store,
    private remote: Remote,
    private onState: (state: SyncState) => void,
    private onChange: () => void,
  ) {}

  /** Ask for a sync soon. Many calls close together become one. */
  nudge(delay = 1200): void {
    if (this.stopped) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(), delay);
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  run(): Promise<void> {
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.once().finally(() => {
      this.running = null;
      if (this.again && !this.stopped) {
        this.again = false;
        this.nudge(200);
      }
    });
    return this.running;
  }

  private async once(): Promise<void> {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      this.onState({ status: "waiting", reason: "offline" });
      return;
    }
    this.onState({ status: "working" });
    try {
      const pending = (await this.store.pending()).filter(ready);
      for (let i = 0; i < pending.length; i += 50) {
        const batch = pending.slice(i, i + 50);
        await this.remote.push(batch);
        await this.store.sent(batch);
      }

      const key = `cursor/${this.remote.name}/${this.remote.account}`;
      let cursor = (await this.store.getMeta<string>(key)) ?? null;
      let changed = 0;
      for (;;) {
        const page = await this.remote.pull(cursor);
        if (this.stopped) return;
        changed += await this.store.merge(page.records);
        const moved = page.cursor !== null && page.cursor !== cursor;
        if (moved) await this.store.setMeta(key, (cursor = page.cursor));
        // The cursor trails the server's clock, so it moves on every call. Only
        // the server knows whether anything is left.
        if (!page.more || !moved) break;
      }
      this.misses = 0;
      if (changed) this.onChange();
      this.onState({ status: "synced", at: Date.now() });
    } catch (error) {
      if (this.stopped) return;
      this.misses++;
      this.onState({ status: "waiting", reason: "failed", detail: error instanceof Error ? error.message : String(error) });
      this.nudge(Math.min(5 * 60_000, 4000 * 2 ** this.misses));
    }
  }
}
