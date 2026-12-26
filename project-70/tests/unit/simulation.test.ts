import { describe, expect, it } from "vitest";
import { advance, begin, COACH_TURNS, type Ctx, type Domain, DOMAINS, ENTRIES, type Event, type Help, present, type Screen, type Session, STATES } from "@/engine";
import { SCRIPTS } from "@/library";
import { STARTERS } from "@/library/play";
import { seeded } from "@/world/geometry";
import { DAY, NOON, PROFILE } from "./kit";

/**
 * Thousands of sessions with a random person at the controls: random hours,
 * random answers, random refusals, a coach that is sometimes absent, slow or
 * strange. Whatever they do, the promises have to hold.
 */
const rnd = seeded(0.7);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)]!;

function coachTurn() {
  const kind = pick(["question", "question", "action", "enough"] as const);
  return {
    risk: rnd() < 0.02 ? ("crisis" as const) : rnd() < 0.1 ? ("support" as const) : ("none" as const),
    states: Array.from({ length: Math.floor(rnd() * 3) }, () => ({ state: pick(STATES), weight: rnd() })),
    domain: pick(DOMAINS) as Domain,
    task: rnd() < 0.4 ? "the quarterly report" : "",
    next: { kind, reflection: rnd() < 0.5 ? "That's a lot at once." : "", say: "One thing.", options: kind === "question" ? ["This", "That", "Neither"].slice(0, Math.floor(rnd() * 4)) : [] },
  };
}

/** One plausible event for the screen that is showing. */
function act(screen: Screen, mood: { refuse: number }): Event {
  const r = rnd();
  if (r < 0.01 && screen.kind !== "support") return { type: "support" };
  if (screen.cant && rnd() < mood.refuse) return { type: "cant" };
  if (screen.other && rnd() < 0.08) return { type: "other" };
  switch (screen.kind) {
    case "choose":
      if (screen.unsure && rnd() < 0.15) return { type: "choose", key: "unsure" };
      if (screen.choices!.length === 0 || (screen.speak && rnd() < 0.2)) return { type: "say", text: "It is the money, mostly" };
      return { type: "choose", key: pick(screen.choices!).key };
    case "checkin":
      return { type: "rate", rating: pick(["helped", "a_little", "no", "no", "worse"] as const) };
    case "write":
      return rnd() < 0.5 ? { type: "skip" } : { type: "done", text: pick(["The review on Friday", "I said something unkind", "What if it all goes wrong", "Open the laptop"]) };
    case "listening":
      return rnd() < 0.7 ? { type: "coach", turn: coachTurn() } : rnd() < 0.5 ? { type: "coach", turn: null } : { type: "skip" };
    case "stuck":
      return rnd() < 0.5 && screen.more_left ? { type: "more" } : rnd() < 0.3 ? { type: "say", text: "I am tired of this project" } : { type: "enough" };
    case "close":
      return rnd() < 0.3 && screen.more_left ? { type: "more" } : { type: "enough", note: rnd() < 0.3 ? "Walk first." : undefined };
    case "support":
      return rnd() < 0.6 ? { type: "resume" } : { type: "leave" };
    default:
      return { type: "done" };
  }
}

/** `expect` is too slow to call three million times. */
function must(ok: boolean, label: () => string): void {
  if (!ok) throw new Error(label());
}

describe("ten thousand sessions", () => {
  it("keeps every promise", { timeout: 60_000 }, () => {
    let id = 0;
    let steps = 0;
    let sessions = 0;
    const endings: Record<string, number> = {};
    const used = new Set<string>();
    const activities = Object.keys(STARTERS);

    for (let person = 0; person < 250; person++) {
      const history: Session[] = [];
      let now = NOON + person * 977_777;
      const mood = { refuse: rnd() * 0.7 };
      const profile = { ...PROFILE, activities: rnd() < 0.6 ? [pick(activities), pick(activities)] : [] };
      const hasCoach = rnd() < 0.5;

      for (let visit = 0; visit < 40; visit++) {
        now += Math.floor(rnd() * 3 * DAY) + 60_000;
        const hour = rnd() * 24;
        const make = (): Ctx => ({ now, hour, history, profile, coach: hasCoach, newId: () => `s${++id}` });
        const entry = pick(ENTRIES);
        let { session } = begin(entry, make());
        let reached = false;
        let asked = 0;
        let count = 0;

        while (session.status === "open") {
          const c = make();
          const screen = present(session, c);
          const where = (what: string) => () => `${what}: ${entry} #${count} ${JSON.stringify(session.view).slice(0, 160)}`;

          // One thing at a time, always readable, always with a way on.
          must(screen.say.length > 0 && screen.say.length <= 200, where("length"));
          must(!/[{}|]|undefined|null/.test(screen.say), where(`unfilled words "${screen.say}"`));
          must((screen.choices ?? []).length <= 4, where("too many choices"));
          must(Boolean(screen.primary || screen.choices?.length || screen.unsure || screen.skip || screen.speak || ["stuck", "close", "support"].includes(screen.kind)), where("no way on"));
          must(advance(session, { type: "leave" }, c).session.status !== "open", where("can't leave"));

          const run = session.runs.at(-1)!;
          const event = act(screen, mood);
          // At most one question before something to do (talking it through is a choice to talk).
          if (run.kind !== "ask") reached = true;
          else if (!reached && event.type === "choose" && entry !== "think_with_me") must(++asked <= 1, where("second question"));
          const effort = run.kind === "help" ? (SCRIPTS.get(run.key) as Help).effort : 3;
          const { session: after, effects } = advance(session, event, c);
          must(after !== session, where(`ignored ${JSON.stringify(event)}`));

          // Refusing never leads to something bigger.
          const later = after.runs.at(-1)!;
          if (event.type === "cant" && later.kind === "help" && later.id !== run.id) {
            must((SCRIPTS.get(later.key) as Help).effort <= Math.max(0, effort - 1), where("asked for more after can't"));
          }
          // Harm stops the exercise.
          if (event.type === "rate" && event.rating === "worse") must(after.view.kind === "support", where("carried on after harm"));
          // Nothing is tried twice in one sitting.
          const helps = after.runs.filter((r) => r.kind === "help").map((r) => r.key);
          must(new Set(helps).size === helps.length, where("repeated"));
          must(after.turns <= COACH_TURNS, where("too many coach turns"));
          must(hasCoach || !effects.some((e) => e.type === "ask_coach"), where("asked an absent coach"));
          must((after.view.kind === "listening") === effects.some((e) => e.type === "ask_coach"), where("waiting for nobody"));
          must(STATES.every((k) => after.beliefs[k] > 0 && after.beliefs[k] < 1), where("bad weights"));

          for (const k of helps) used.add(k);
          session = after;
          now += 20_000;
          steps++;
          must(++count < 260, where("never ends"));
        }
        endings[session.status] = (endings[session.status] ?? 0) + 1;
        history.push(session);
        sessions++;
      }
    }

    expect(sessions).toBe(10_000);
    expect(steps).toBeGreaterThan(50_000);
    // Every intervention gets its chance. None is dead weight.
    const helps = [...SCRIPTS.values()].filter((s) => s.kind === "help").map((s) => s.key);
    expect(helps.filter((k) => !used.has(k))).toEqual([]);
  });
});

describe("someone who can't do anything today", () => {
  it("is offered less and less, then left in peace", () => {
    let n = 0;
    for (const entry of ENTRIES) {
      const c: Ctx = { now: NOON, hour: 15, history: [], profile: PROFILE, coach: false, newId: () => `x${++n}` };
      let { session } = begin(entry, c);
      let i = 0;
      while (!["checkin", "stuck", "close"].includes(session.view.kind) && i++ < 80) {
        const s = present(session, c);
        const e: Event = s.cant ? { type: "cant" } : s.unsure ? { type: "choose", key: "unsure" } : s.choices ? { type: "choose", key: s.choices.at(-1)!.key } : s.skip ? { type: "skip" } : { type: "done" };
        session = advance(session, e, c).session;
      }
      expect(i, entry).toBeLessThan(80);
    }
  });
});
