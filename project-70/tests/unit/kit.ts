import { type CoachTurn, type Ctx, type EntryKey, type Outcome, type Profile, type Session, STATES, type StateKey } from "@/engine";
import { priorFor } from "@/engine/beliefs";

export const NOON = Date.UTC(2026, 5, 10, 12, 0, 0);
export const DAY = 86_400_000;

export const PROFILE: Profile = { activities: [], shareAbout: false };

let n = 0;
export function ctx(over: Partial<Ctx> = {}): Ctx {
  return { now: NOON, hour: 14, history: [], profile: PROFILE, coach: false, newId: () => `id-${++n}`, ...over };
}

/** A finished session in which one thing was tried. */
export function past(entry: EntryKey, key: string, state: StateKey, outcome: Outcome, daysAgo = 5, note?: string): Session {
  const at = NOON - daysAgo * DAY;
  return {
    id: `past-${++n}`,
    entry,
    status: outcome === "left" ? "left" : "done",
    startedAt: at,
    updatedAt: at,
    endedAt: at,
    beliefs: priorFor(entry, []),
    domain: "general",
    slots: {},
    runs: [{ id: `run-${++n}`, key, kind: key === "coach" ? "coach" : "help", state, startedAt: at, endedAt: at, outcome, steps: [{ step: "x", at, answer: "done" }] }],
    view: { kind: "gone" },
    cap: 3,
    turns: 0,
    tick: 1,
    note,
  };
}

export const turn = (over: Partial<CoachTurn["next"]> = {}, rest: Partial<CoachTurn> = {}): CoachTurn => ({
  risk: "none",
  states: [{ state: STATES[0], weight: 0.5 }],
  domain: "general",
  task: "",
  next: { kind: "question", reflection: "Two jobs, one evening.", say: "Which one has a deadline?", options: ["The first", "The second"], ...over },
  ...rest,
});
