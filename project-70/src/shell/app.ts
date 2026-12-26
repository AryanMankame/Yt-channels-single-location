import { create } from "zustand";
import { type Brief, briefFor } from "@/coach/brief";
import { askCoach } from "@/coach/provider";
import { makeBackup } from "@/data/backup";
import { openStore } from "@/data/local";
import { Sync, type SyncState } from "@/data/sync";
import { record, type Store, type StoredRecord } from "@/data/types";
import { advance, begin, type Ctx, type Effect, type EntryKey, type Event, lights, mend, type Profile, RESUME_FOR, type Session, type SetDown } from "@/engine";
import { newId } from "@/lib/id";
import { useWorld } from "@/world/state";
import type { Dictation, Host, Who } from "./host";

/** Choices about this screen, not about the person. They stay on the device. */
export interface Prefs {
  world: "auto" | "still";
  motion: "auto" | "calm";
  quality: "auto" | "low" | "high";
  speak: boolean;
  /** The 3D world was too much for this device, so it was switched to the still picture. */
  slow?: boolean;
  /** The person's own choice about the coach. Unset: on, unless this host has to ask first. */
  coach?: boolean;
}

export interface AppState {
  phase: "loading" | "ready";
  /** False when the browser keeps nothing. The help works; the memory doesn't. */
  durable: boolean;
  history: Session[];
  open: Session | null;
  /** The open session was closed on purpose, so it waits instead of taking over the screen. */
  aside: boolean;
  setDowns: SetDown[];
  profile: Profile;
  prefs: Prefs;
  /** The coach can be used right now, and is wanted. */
  coach: boolean;
  /** It can be used right now, wanted or not. */
  coachHere: boolean;
  dictation: Dictation | null;
  sync: SyncState;
  who: Who | null;
  /** Someone asked for a person before starting anything. */
  person: boolean;
  /** Words typed but not sent, and the screen they belong to. They survive the page being dropped. */
  unsent: { on: string; text: string } | null;
  /** The light that was just lit. */
  lit: string | null;
  /** What was last sent to the coach, for anyone who wants to look. */
  lastBrief: Brief | null;
  host: Host | null;

  boot(host: Host): Promise<void>;
  /** Begin. `answers` are given straight away; `opener` goes to one script directly. */
  start(entry: EntryKey, answers?: Event[], opener?: string): void;
  send(event: Event): void;
  putAside(): void;
  pickUp(): void;
  type(on: string, text: string): void;
  /** False when this host asked the person, and they said no. */
  switchCoach(on: boolean): Promise<boolean>;
  needPerson(on: boolean): void;
  /** The new light has been noticed. */
  seen(): void;
  letGo(): void;
  saveProfile(patch: Partial<Profile>): void;
  savePrefs(patch: Partial<Prefs>): void;
  answerSetDown(id: string, answer: "later" | "close"): void;
  removeSession(id: string): void;
  exportAll(): Promise<void>;
  importAll(text: string): Promise<{ ok: true; added: number } | { ok: false }>;
  eraseAll(): Promise<{ ok: true } | { ok: false; why: string }>;
}

const EMPTY: Profile = { activities: [], shareAbout: false };
const CALM: Prefs = { world: "auto", motion: "auto", quality: "auto", speak: false };
/** An answer that arrives in a blink feels like it wasn't thought about, and cuts the breath short. */
const LEAST_WAIT = 2600;

/** Only for this tab, and gone as soon as they are sent. */
const UNSENT = "project-70/unsent";
function unsentWas(): AppState["unsent"] {
  try {
    const was = JSON.parse(sessionStorage.getItem(UNSENT) ?? "null") as AppState["unsent"];
    return typeof was?.on === "string" && typeof was.text === "string" ? was : null;
  } catch {
    return null;
  }
}
function keepUnsent(unsent: AppState["unsent"]): AppState["unsent"] {
  try {
    if (unsent) sessionStorage.setItem(UNSENT, JSON.stringify(unsent));
    else sessionStorage.removeItem(UNSENT);
  } catch {
    // Some private windows refuse. The words are still on the screen.
  }
  return unsent;
}

const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
export const hourOf = (t: number) => {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60;
};

/** What the engine needs to know about this moment. */
export function contextNow(): Ctx {
  const { history, profile, coach } = useApp.getState();
  const now = Date.now();
  return { now, hour: hourOf(now), history, profile, coach: coach && navigator.onLine !== false, newId };
}

export const useApp = create<AppState>((set, get) => {
  let store: Store;
  let sync: Sync | null = null;
  let booted = false;
  let opened!: () => void;
  /** Every write waits for the one before it, and the first waits for the store itself. */
  let writing: Promise<unknown> = new Promise<void>((ok) => (opened = ok));
  let asking: AbortController | null = null;

  /** Writes happen in order, and a failed one never stops the person. */
  const keep = (r: StoredRecord) => {
    writing = writing.then(() => store.put(r)).catch(() => set({ durable: false }));
    if (r.deleted || r.kind !== "session" || r.body?.status !== "open") sync?.nudge();
  };

  const adopt = (session: Session, effects: Effect[], aside = false) => {
    keep(record("session", session));
    set({ unsent: keepUnsent(null) });
    if (session.status === "open") set({ open: session, aside });
    else {
      const history = [...get().history.filter((s) => s.id !== session.id), session];
      set({ open: null, aside: false, history, lit: lights([session]).length ? session.id : null });
    }
    for (const e of effects) {
      if (e.type === "ask_coach") void ask(session);
      else {
        const now = Date.now();
        const item: SetDown = { id: newId(), text: e.text, createdAt: now, returnsAt: e.returnsAt, status: "held", sessionId: session.id, updatedAt: now };
        keep(record("set_down", item));
        set({ setDowns: [...get().setDowns, item] });
        useWorld.getState().show({ setDownAt: performance.now() });
      }
    }
  };

  /** The answer only counts if the person is still waiting for it. */
  const ask = async (session: Session) => {
    const provider = get().host?.coach;
    asking?.abort();
    asking = new AbortController();
    const brief = briefFor(session, contextNow());
    set({ lastBrief: brief });
    const [turn] = await Promise.all([provider ? askCoach(provider, brief, asking.signal) : null, pause(LEAST_WAIT)]);
    const { open } = get();
    if (open?.id === session.id && open.tick === session.tick) get().send({ type: "coach", turn });
  };

  /** Read everything back from this device. Also after a sync, or another tab. */
  const load = async (): Promise<void> => {
    const settled = writing;
    await settled;
    const [sessions, setDowns, profiles] = await Promise.all([store.all("session"), store.all("set_down"), store.all("profile")]);
    // Something was written while we were reading. Read again, or it would vanish from the screen.
    if (writing !== settled) return load();

    const now = Date.now();
    // What is on screen right now is always newer than what is on disk.
    let { open } = get();
    let waiting: Session | null = null;
    const history: Session[] = [];
    const left: Session[] = [];
    // Newest first, so the most recent unfinished one is the one offered back.
    for (const s of sessions.flatMap((r) => (r.body ? [r.body] : [])).sort((a, b) => b.startedAt - a.startedAt)) {
      if (s.status !== "open") history.unshift(s);
      else if (s.id === open?.id) continue;
      else if (!open && !waiting && now - s.updatedAt < RESUME_FOR) waiting = s;
      else {
        // Left behind. It ends quietly, with nothing held against anyone.
        const { session } = advance(s, { type: "leave" }, { ...contextNow(), now: s.updatedAt + 1 });
        history.unshift(session);
        left.push(session);
      }
    }
    if (waiting) open = mend(waiting, { ...contextNow(), history });
    set({ history, open, setDowns: setDowns.flatMap((r) => (r.body ? [r.body] : [])), profile: profiles[0]?.body ?? get().profile });
    for (const session of left) keep(record("session", session));
  };

  const findCoach = async () => {
    const provider = get().host?.coach;
    const here = (await provider?.ready()) ?? false;
    set({ coachHere: here, coach: here && (get().prefs.coach ?? !provider?.ask) });
  };

  const profileRecord = (profile: Profile) => record("profile", { ...profile, id: "me", updatedAt: Date.now() });

  return {
    phase: "loading",
    durable: true,
    history: [],
    open: null,
    aside: false,
    setDowns: [],
    profile: EMPTY,
    prefs: CALM,
    coach: false,
    coachHere: false,
    dictation: null,
    sync: { status: "off" },
    who: null,
    person: false,
    unsent: null,
    lit: null,
    lastBrief: null,
    host: null,

    async boot(host) {
      if (booted) return;
      booted = true;
      set({ host, unsent: unsentWas() });
      void host.dictation.then((dictation) => set({ dictation }));
      store = await openStore();
      opened();
      const prefs = await store.getMeta<Partial<Prefs>>("prefs").catch(() => undefined);
      set({ durable: store.durable, prefs: { ...CALM, ...prefs } });
      await load().catch(() => set({ durable: false }));
      set({ phase: "ready" });

      void findCoach();
      host.account?.watch((who) => {
        if (who?.id === get().who?.id) return;
        sync?.stop();
        sync = null;
        set({ who, sync: { status: "off" } });
        if (!who) return;
        sync = new Sync(store, host.account!.remote(who), (state) => set({ sync: state }), () => void load());
        void sync.run();
        void findCoach();
      });
      addEventListener("online", () => sync?.nudge(300));
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible") return;
        void load().catch(() => {});
        sync?.nudge(300);
      });
    },

    start(entry, answers = [], opener) {
      const { open } = get();
      if (open) {
        const left = advance(open, { type: "leave" }, contextNow()).session;
        keep(record("session", left));
        set({ history: [...get().history, left] });
      }
      asking?.abort();
      const ctx = contextNow();
      let { session } = begin(entry, ctx, opener);
      const effects: Effect[] = [];
      for (const answer of answers) {
        const step = advance(session, answer, ctx);
        session = step.session;
        effects.push(...step.effects);
      }
      set({ lit: null });
      adopt(session, effects);
    },

    send(event) {
      const { open } = get();
      if (!open) return;
      const { session, effects } = advance(open, event, contextNow());
      if (session === open) return;
      if (event.type !== "coach") asking?.abort();
      // An answer from the coach must not pull someone back who has just left.
      adopt(session, effects, event.type === "coach" && get().aside);
    },

    putAside: () => set({ aside: true }),
    pickUp: () => set({ aside: false }),
    type: (on, text) => set({ unsent: keepUnsent(text ? { on, text } : null) }),
    async switchCoach(on) {
      const provider = get().host?.coach;
      const allowed = on && provider?.ask ? await provider.ask() : true;
      get().savePrefs({ coach: on && allowed });
      set({ coach: on && allowed && get().coachHere });
      return allowed;
    },
    needPerson: (person) => set({ person }),
    seen: () => set({ lit: null }),
    letGo() {
      get().send({ type: "leave" });
      set({ lit: null });
    },

    saveProfile(patch) {
      const profile = { ...get().profile, ...patch };
      set({ profile });
      keep(profileRecord(profile));
    },

    savePrefs(patch) {
      const prefs = { ...get().prefs, ...patch };
      set({ prefs });
      void store.setMeta("prefs", prefs).catch(() => {});
    },

    answerSetDown(id, answer) {
      const item = get().setDowns.find((d) => d.id === id);
      if (!item) return;
      const now = Date.now();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      const next: SetDown = answer === "close" ? { ...item, status: "closed", updatedAt: now } : { ...item, returnsAt: tomorrow.getTime(), updatedAt: now };
      keep(record("set_down", next));
      set({ setDowns: get().setDowns.map((d) => (d.id === id ? next : d)) });
    },

    removeSession(id) {
      keep({ kind: "session", id, updatedAt: Date.now(), deleted: true, body: null });
      set({ history: get().history.filter((s) => s.id !== id), lit: null });
    },

    async exportAll() {
      await writing;
      const day = new Date().toLocaleDateString("en-CA");
      await get().host!.saveFile(`project-70-${day}.json`, JSON.stringify(await makeBackup(store), null, 2));
    },

    async importAll(text) {
      // The checker is large and rarely needed, so it isn't part of the first load.
      const { readBackup } = await import("@/data/restore");
      await writing;
      const result = await readBackup(store, text, Date.now());
      if (result.ok) {
        await load();
        sync?.nudge();
      }
      return result;
    },

    async eraseAll() {
      const { who, host } = get();
      asking?.abort();
      if (who && host?.account) {
        try {
          await host.account.remote(who).erase();
        } catch {
          return { ok: false, why: `Nothing was erased, because the copy in ${host.account.place} couldn't be reached. Try again when you're online.` };
        }
      }
      sync?.stop();
      await writing;
      await store.erase();
      set({ unsent: keepUnsent(null), coach: get().coachHere && !host?.coach?.ask });
      set({ history: [], open: null, aside: false, setDowns: [], profile: EMPTY, prefs: CALM, lit: null, lastBrief: null, sync: { status: "off" } });
      if (who && host?.account) {
        sync = new Sync(store, host.account.remote(who), (state) => set({ sync: state }), () => void load());
        sync.nudge();
      }
      return { ok: true };
    },
  };
});
