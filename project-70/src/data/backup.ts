import type { Profile, Session, SetDown } from "@/engine";
import type { Store } from "./types";

/** Everything, in a file a person can open, read and keep. */
export interface Backup {
  app: "project-70";
  version: 1;
  savedAt: string;
  profile: (Profile & { id: "me"; updatedAt: number }) | null;
  sessions: Session[];
  setDowns: SetDown[];
}

export async function makeBackup(store: Store): Promise<Backup> {
  const live = <T,>(rows: { body: T | null }[]) => rows.flatMap((r) => (r.body ? [r.body] : []));
  const [sessions, setDowns, profiles] = await Promise.all([store.all("session"), store.all("set_down"), store.all("profile")]);
  return {
    app: "project-70",
    version: 1,
    savedAt: new Date().toISOString(),
    profile: live(profiles)[0] ?? null,
    sessions: live(sessions).filter((s) => s.status !== "open").sort((a, b) => a.startedAt - b.startedAt),
    setDowns: live(setDowns).sort((a, b) => a.createdAt - b.createdAt),
  };
}
