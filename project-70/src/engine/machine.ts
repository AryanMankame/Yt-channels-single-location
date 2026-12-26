import { HELPS, OPENERS, script, SCRIPTS } from "@/library";
import { starterFor } from "@/library/play";
import { leading, priorFor, weigh } from "./beliefs";
import { rank, withinHours } from "./pick";
import { risk } from "./safety";
import type {
  Choice,
  CoachTurn,
  Ctx,
  Effect,
  EntryKey,
  Event,
  Help,
  Next,
  Outcome,
  Profile,
  Rating,
  Run,
  Script,
  Session,
  Step,
  StepRecord,
  View,
} from "./types";

/**
 * UNBLOCK as a pure function: (session, event, context) -> next session, plus
 * a list of things to do in the real world. No clock, no storage, no network
 * and no randomness in here, so every path can be replayed and tested.
 */

/** The coach gets this many turns before it has to hand over something to do. */
export const COACH_TURNS = 4;
const HOUR = 3_600_000;

/** `opener` starts one particular script ("run:<key>") instead of the usual opening. */
export function begin(entry: EntryKey, ctx: Ctx, opener: string = OPENERS[entry]): Next {
  const session: Session = {
    id: ctx.newId(),
    entry,
    status: "open",
    startedAt: ctx.now,
    updatedAt: ctx.now,
    beliefs: priorFor(entry, ctx.history),
    domain: entry === "eating" ? "eating" : "general",
    slots: playSlots(ctx.profile, ctx.now),
    runs: [],
    view: { kind: "gone" },
    cap: 3,
    turns: 0,
    tick: 0,
  };
  return { session: follow(session, opener, ctx), effects: [] };
}

export function advance(current: Session, event: Event, ctx: Ctx): Next {
  if (current.status !== "open") return { session: current, effects: [] };
  const effects: Effect[] = [];
  const s: Session = structuredClone(current);
  s.updatedAt = ctx.now;
  s.tick++;
  return { session: apply(s, event, ctx, effects) ?? current, effects };
}

/**
 * For a session read back from storage. An update may have renamed the very
 * step it was on, and an answer from the coach that was on its way is lost.
 * The place is gone then, but not the session: it goes on with what fits best.
 */
export function mend(current: Session, ctx: Ctx): Session {
  const exists = (v?: View) => v?.kind !== "step" || Boolean(SCRIPTS.get(v.script)?.steps[v.step]);
  const { view } = current;
  if (view.kind !== "listening" && exists(view) && (view.kind !== "support" || exists(view.back))) return current;
  const s: Session = structuredClone(current);
  s.tick++;
  if (view.kind === "listening") return heard(s, null, ctx);
  if (view.kind === "support") return show(s, { ...view, back: undefined });
  return pickNext(s, ctx, "Let's go on from here.");
}

/** Returns null when the event makes no sense here; the session is left alone. */
function apply(s: Session, event: Event, ctx: Ctx, effects: Effect[]): Session | null {
  switch (event.type) {
    case "leave":
      return finish(s, ctx, true);
    case "support":
      return s.view.kind === "support" ? null : show(s, { kind: "support", reason: "asked", back: s.view });
    case "resume":
      if (s.view.kind !== "support") return null;
      if (s.view.reason === "crisis") return pickNext(s, ctx, "Okay. Stay here a minute.");
      // Nobody is thinking about an answer any more, so ask again or go on without.
      if (s.view.back?.kind === "listening") return ctx.coach ? listen(s, effects) : heard(s, null, ctx);
      return show(s, s.view.back ?? { kind: "close" });
  }

  switch (s.view.kind) {
    case "step":
      return onStep(s, event, ctx, effects);
    case "coach":
      return onCoach(s, event, ctx, effects);
    case "listening":
      if (event.type === "coach") return heard(s, event.turn, ctx);
      return event.type === "skip" ? heard(s, null, ctx) : null;
    case "checkin":
      return event.type === "rate" ? rated(s, event.rating, ctx) : null;
    case "stuck":
      if (event.type === "more") return pickNext(s, ctx, "Okay. One more.");
      if (event.type === "say") return speak(s, event.text, ctx, effects);
      return event.type === "enough" ? wrapUp(s, event.note, ctx, effects) : null;
    case "close":
      if (event.type === "more") return pickNext(s, ctx);
      return event.type === "enough" ? wrapUp(s, event.note, ctx, effects) : null;
    default:
      return null;
  }
}

// ------------------------------------------------------------------ steps

function onStep(s: Session, event: Event, ctx: Ctx, effects: Effect[]): Session | null {
  const run = s.runs.at(-1)!;
  const { code, step, key } = here(s);

  if (event.type === "other") {
    if (code.kind === "ask") return null;
    record(run, key, ctx, "other");
    close(run, "other", ctx);
    s.beliefs = weigh(s.beliefs, { [run.state]: 0.75 });
    return pickNext(s, ctx, "Okay. Something else.");
  }

  if (event.type === "cant") {
    if (step.kind === "choose" || step.kind === "write" || step.kind === "tell") return null;
    record(run, key, ctx, "cant");
    if (step.smaller) return show(s, { kind: "step", script: code.key, step: step.smaller, lead: "That's fine. Smaller." });
    return cannot(s, run, ctx, (code as Help).effort);
  }

  switch (step.kind) {
    case "do":
    case "tell":
    case "wait":
    case "breathe":
      if (event.type !== "done") return null;
      record(run, key, ctx, "done");
      return follow(s, next(code, key), ctx);

    case "choose": {
      if (event.type !== "choose") return null;
      const choice = event.key === "unsure" ? step.unsure && { ...step.unsure, key: "unsure" } : step.choices.find((c) => c.key === event.key);
      if (!choice) return null;
      record(run, key, ctx, choice.key);
      return chosen(s, run, choice, choice.to ?? next(code, key), ctx, effects);
    }

    case "write": {
      if (event.type !== "done" && event.type !== "skip") return null;
      const text = event.type === "done" ? tidy(event.text) : "";
      record(run, key, ctx, text ? "said" : "skip", text);
      // Checked first: words like these are never held, quoted back or sent on.
      if (risk(text) === "crisis") return crisis(s, ctx);
      if (step.hold) s.slots.held = text;
      if (step.hold === "morning" && text) effects.push({ type: "set_down", text, returnsAt: returnTime("morning", ctx) });
      if (step.slot && text) s.slots[step.slot] = text;
      const onward = text ? next(code, key) : (step.skipTo ?? next(code, key));
      if (text && step.ask && ctx.coach) return listen(s, effects);
      return follow(s, onward, ctx);
    }
  }
}

function chosen(s: Session, run: Run, choice: Choice, to: string, ctx: Ctx, effects: Effect[]): Session {
  if (choice.evidence) s.beliefs = weigh(s.beliefs, choice.evidence);
  if (choice.domain) s.domain = choice.domain;
  if (choice.set) Object.assign(s.slots, choice.set);
  if (choice.returns) {
    const text = s.slots.held || "Something without words";
    effects.push({ type: "set_down", text, returnsAt: returnTime(choice.returns, ctx) });
  }
  if (choice.rating) {
    close(run, choice.rating, ctx);
    // The answer was the check-in. Don't ask twice.
    if (to === "end") return rated(s, choice.rating, ctx);
  }
  return follow(s, to, ctx);
}

/** "I can't", with nothing smaller left to offer. */
function cannot(s: Session, run: Run, ctx: Ctx, effort: number): Session {
  close(run, "cant", ctx);
  s.beliefs = weigh(s.beliefs, { exhaustion: 1.3, avoidance: 1.15 });
  s.cap = Math.max(0, Math.min(s.cap, effort - 1));
  const asked = s.runs.some((r) => r.key === "ask-in-the-way");
  // Someone who chose "just help me" is not asked to explain after all.
  if (!asked && s.entry !== "just_help") return start(s, "ask-in-the-way", ctx, "That's fine.");
  return pickNext(s, ctx, "Okay. Not that.");
}

// ------------------------------------------------------------------ coach

function onCoach(s: Session, event: Event, ctx: Ctx, effects: Effect[]): Session | null {
  if (s.view.kind !== "coach") return null;
  const run = s.runs.at(-1)!;
  const { turn } = s.view;
  const answer = (kind: string, text?: string) => {
    run.steps.push({ step: `turn-${s.turns}`, at: ctx.now, answer: kind, text, said: turn.next.say });
  };
  switch (event.type) {
    case "choose": {
      const option = turn.next.options[Number(event.key)];
      if (turn.next.kind !== "question" || !option) return null;
      answer("option", option);
      return askAgain(s, ctx, effects);
    }
    case "say": {
      const text = tidy(event.text);
      if (!text) return null;
      answer("said", text);
      if (risk(text) === "crisis") return crisis(s, ctx);
      return askAgain(s, ctx, effects);
    }
    case "done":
      if (turn.next.kind === "question") return null;
      answer("done");
      return show(s, { kind: "checkin" });
    case "cant":
      if (turn.next.kind !== "action") return null;
      answer("cant");
      if (ctx.coach && s.turns < COACH_TURNS) return askAgain(s, ctx, effects);
      return cannot(s, run, ctx, 1);
    case "other":
      answer("other");
      close(run, "other", ctx);
      return pickNext(s, ctx, "Okay. Something else.");
    default:
      return null;
  }
}

function askAgain(s: Session, ctx: Ctx, effects: Effect[]): Session {
  return ctx.coach && s.turns < COACH_TURNS ? listen(s, effects) : pickNext(s, ctx, "Okay. Let's start here.");
}

/** The only way to the waiting screen, so it can never wait for nobody. */
function listen(s: Session, effects: Effect[]): Session {
  effects.push({ type: "ask_coach" });
  return show(s, { kind: "listening" });
}

/** Free words, said when nothing so far has landed. */
function speak(s: Session, raw: string, ctx: Ctx, effects: Effect[]): Session | null {
  const text = tidy(raw);
  if (!text) return null;
  const run = open(s, "talk", ctx);
  record(run, "say", ctx, "said", text);
  if (risk(text) === "crisis") return crisis(s, ctx);
  return ctx.coach && s.turns < COACH_TURNS ? listen(s, effects) : show(s, { kind: "step", script: "talk", step: "kind" });
}

/** The coach answered, or didn't. Either way the person gets a next step. */
function heard(s: Session, turn: CoachTurn | null, ctx: Ctx): Session {
  const last = s.runs.at(-1);
  if (!turn || (turn.next.kind === "question" && s.turns + 1 >= COACH_TURNS)) {
    if (last?.key === "talk") return show(s, { kind: "step", script: "talk", step: "kind" });
    if (last?.kind === "coach") close(last, "passed", ctx);
    return pickNext(s, ctx, "Let's start here.");
  }
  if (turn.risk === "crisis") return crisis(s, ctx);

  // The reading nudges the weights. It never replaces them.
  const nudge: Record<string, number> = {};
  for (const { state, weight } of turn.states) nudge[state] = 1 + 6 * weight;
  s.beliefs = weigh(s.beliefs, nudge);
  if (turn.domain !== "general") s.domain = turn.domain;
  if (turn.task) s.slots.task = turn.task;
  s.turns++;
  if (last?.kind !== "coach" || last.outcome) open(s, "coach", ctx);
  return show(s, { kind: "coach", turn });
}

/**
 * People first. If they come back afterwards, only the gentlest things are
 * offered, and the coach is not used again in this session.
 */
function crisis(s: Session, ctx: Ctx): Session {
  const run = s.runs.at(-1);
  if (run && !run.outcome) close(run, "passed", ctx);
  s.beliefs = weigh(s.beliefs, { overwhelm: 6 });
  s.domain = "general";
  s.cap = 0;
  s.turns = COACH_TURNS;
  return show(s, { kind: "support", reason: "crisis" });
}

// ---------------------------------------------------------------- outcomes

function rated(s: Session, rating: Rating, ctx: Ctx): Session {
  const run = s.runs.findLast((r) => r.kind !== "ask");
  if (run) {
    run.outcome = rating;
    run.endedAt = ctx.now;
    // If one thing led straight into another, they share the result.
    for (let i = s.runs.indexOf(run) - 1; i >= 0 && s.runs[i]!.outcome === "passed" && s.runs[i]!.kind !== "ask"; i--) s.runs[i]!.outcome = rating;
  }
  if (rating === "worse") return show(s, { kind: "support", reason: "worse", back: { kind: "close" } });
  if (rating !== "no") return show(s, { kind: "close" });

  if (run) s.beliefs = weigh(s.beliefs, { [run.state]: 0.55 });
  const misses = s.runs.filter((r) => r.outcome === "no").length;
  // Two misses is enough guessing. Offer a person or a stop, not a third trick.
  if (misses >= 2) return show(s, { kind: "stuck" });
  return pickNext(s, ctx, "Okay. A different way in.");
}

/**
 * The last line gets read like every other one, because some things are only
 * said on the way out. It is also quoted back next time, so words that need a
 * person must never be kept as one.
 */
function wrapUp(s: Session, note: string | undefined, ctx: Ctx, effects: Effect[]): Session | null {
  const text = tidy(note);
  return risk(text) === "crisis" ? speak(s, text, ctx, effects) : finish(s, ctx, false, text);
}

function finish(s: Session, ctx: Ctx, left: boolean, note?: string): Session {
  const run = s.runs.at(-1);
  if (run && !run.outcome) close(run, run.kind === "ask" ? "passed" : "left", ctx);
  const helped = s.runs.some((r) => r.outcome === "helped" || r.outcome === "a_little");
  s.status = left && !helped ? "left" : "done";
  s.endedAt = ctx.now;
  if (note) s.note = note;
  return show(s, { kind: "gone" });
}

// -------------------------------------------------------------- navigation

function follow(s: Session, target: string, ctx: Ctx): Session {
  const run = s.runs.at(-1);
  if (target === "end") {
    if (run?.kind === "ask") return pickNext(s, ctx);
    // An answer along the way may already have said whether it helped.
    if (run?.outcome === "helped" || run?.outcome === "a_little" || run?.outcome === "no") return rated(s, run.outcome, ctx);
    return show(s, { kind: "checkin" });
  }
  if (target === "pick") return pickNext(s, ctx);
  if (target === "support") return show(s, { kind: "support", reason: "asked", back: s.view });
  if (target.startsWith("run:")) {
    const key = target.slice(4);
    // Never the same thing twice in one sitting, even when a script asks for it.
    return s.runs.some((r) => r.key === key) ? pickNext(s, ctx) : start(s, key, ctx);
  }
  return show(s, { kind: "step", script: run!.key, step: target });
}

function start(s: Session, key: string, ctx: Ctx, lead?: string): Session {
  open(s, key, ctx);
  if (key === "coin-toss") s.slots.coin = Math.floor(ctx.now / 7) % 2 ? "heads" : "tails";
  return show(s, { kind: "step", script: key, step: script(key).first, lead });
}

function pickNext(s: Session, ctx: Ctx, lead?: string): Session {
  const [best] = options(s, ctx);
  return best ? start(s, best.help.key, ctx, lead) : show(s, { kind: "stuck" });
}

/** What could still be offered in this session, best first. */
export function options(s: Session, ctx: Ctx) {
  const exclude = new Set(s.runs.map((r) => r.key));
  const ranked = rank(s.beliefs, s.domain, HELPS, ctx, { exclude, maxEffort: s.cap });
  return ranked.length || s.domain === "general" ? ranked : rank(s.beliefs, "general", HELPS, ctx, { exclude, maxEffort: s.cap });
}

function open(s: Session, key: string, ctx: Ctx): Run {
  const last = s.runs.at(-1);
  if (last && !last.outcome) close(last, "passed", ctx);
  const run: Run = {
    id: ctx.newId(),
    key,
    kind: key === "coach" ? "coach" : script(key).kind,
    state: leading(s.beliefs),
    startedAt: ctx.now,
    steps: [],
  };
  s.runs.push(run);
  return run;
}

function close(run: Run, outcome: Outcome, ctx: Ctx): void {
  run.outcome = outcome;
  run.endedAt = ctx.now;
}

function show(s: Session, view: View): Session {
  s.view = view;
  return s;
}

function record(run: Run, step: string, ctx: Ctx, answer: string, text?: string): void {
  const entry: StepRecord = { step, at: ctx.now, answer };
  if (text) entry.text = text;
  run.steps.push(entry);
}

export function here(s: Session): { code: Script; step: Step; key: string } {
  if (s.view.kind !== "step") throw new Error("Not on a step");
  const code = script(s.view.script);
  const step = code.steps[s.view.step];
  if (!step) throw new Error(`Unknown step "${s.view.step}" in "${code.key}"`);
  return { code, step, key: s.view.step };
}

/** Where a step leads: its own `to`, or the one written below it. */
export function next(code: Script, key: string): string {
  const step = code.steps[key]!;
  if (step.to) return step.to;
  const keys = Object.keys(code.steps);
  return keys[keys.indexOf(key) + 1] ?? "end";
}

export function offered(choices: Choice[], hour: number): Choice[] {
  return choices.filter((c) => withinHours(hour, c.hours));
}

// ------------------------------------------------------------------ words

const tidy = (text: string | undefined): string => (text ?? "").replace(/\s+/g, " ").trim().slice(0, 600);

function returnTime(when: NonNullable<Choice["returns"]>, ctx: Ctx): number | null {
  const until = (hour: number) => ctx.now + (((hour - ctx.hour + 24) % 24) || 24) * HOUR;
  switch (when) {
    case "evening":
      return until(19);
    case "morning":
      return until(7);
    case "three_days":
      return until(9) + 2 * 24 * HOUR;
    case "never":
      return null;
  }
}

/** A different favourite each day, so play stays play. */
function playSlots(profile: Profile, now: number): Record<string, string> {
  const day = Math.floor(now / (24 * HOUR));
  const starter = starterFor(profile.activities[day % Math.max(1, profile.activities.length)]);
  return starter ? { play: starter.play, again: starter.again, hold: starter.hold } : {};
}
