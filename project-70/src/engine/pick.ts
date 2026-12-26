import { type Beliefs, type Ctx, type Domain, type Help, type Outcome, type Session, STATES, type StateKey } from "./types";

const DAY = 86_400_000;

/** What each ending is worth, and how much it is trusted. `left` says nothing: life interrupts. */
const LESSON: Record<Outcome, { value: number; weight: number } | null> = {
  helped: { value: 1, weight: 1 },
  a_little: { value: 0.55, weight: 1 },
  no: { value: 0, weight: 1 },
  worse: { value: 0, weight: 2 },
  other: { value: 0.2, weight: 0.35 },
  cant: { value: 0.3, weight: 0.3 },
  left: null,
  passed: null,
};

/** How many tries the editorial guess is worth. Two real ones weigh as much. */
const GUESS = 2;
const HALF_LIFE = 120 * DAY;

export interface Track {
  /** Estimated chance that this helps, 0..1. */
  effect: number;
  /** How much help it has been in this very state. Old help fades here too. */
  here: number;
  tries: number;
  lastAt: number;
  lastOutcome?: Outcome;
}

/**
 * How well something has worked for this person, mostly in this state. Old
 * results fade, results from another state count for less than half.
 */
export function trackOf(key: string, state: StateKey, history: Session[], now: number, prior = 0.55): Track {
  let sum = prior * GUESS;
  let weight = GUESS;
  let here = 0;
  let tries = 0;
  let lastAt = 0;
  let lastOutcome: Outcome | undefined;
  for (const session of history) {
    for (const run of session.runs) {
      if (run.key !== key || !run.outcome) continue;
      const lesson = LESSON[run.outcome];
      if (!lesson) continue;
      const age = Math.max(0, now - run.startedAt);
      const w = lesson.weight * Math.pow(0.5, age / HALF_LIFE) * (run.state === state ? 1 : 0.4);
      sum += lesson.value * w;
      weight += w;
      if (run.state === state && (run.outcome === "helped" || run.outcome === "a_little")) here += lesson.value * w;
      tries++;
      if (run.startedAt >= lastAt) {
        lastAt = run.startedAt;
        lastOutcome = run.outcome;
      }
    }
  }
  return { effect: sum / weight, here, tries, lastAt, lastOutcome };
}

export function withinHours(hour: number, window?: [number, number]): boolean {
  if (!window) return true;
  const [from, to] = window;
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

export interface PickOptions {
  /** Already tried in this session. */
  exclude: ReadonlySet<string>;
  /** Never ask for more than this. Falls after each "I can't". */
  maxEffort: number;
}

export interface Scored {
  help: Help;
  score: number;
  fit: number;
  effect: number;
}

/**
 * Rank everything that could help now. One line of arithmetic on purpose:
 *
 *   score = fit x (0.15 + 0.85 x effect + curiosity) x freshness x energy
 *
 * fit        how well it matches what seems to be in the way. That starts as an
 *            editorial guess too, and rises each time it helps in that state
 * effect     how often it has helped this person (starts at an editorial guess)
 * curiosity  a small bonus for things rarely tried, so it keeps learning
 * freshness  rest something that just failed, or that is being overused
 * energy     when the person is worn out, cheaper things win
 */
export function rank(beliefs: Beliefs, domain: Domain, helps: readonly Help[], ctx: Ctx, options: PickOptions): Scored[] {
  const state = STATES.reduce((a, b) => (beliefs[b] > beliefs[a] ? b : a), STATES[0]);
  const scored: Scored[] = [];
  for (const help of helps) {
    if (options.exclude.has(help.key) || help.effort > options.maxEffort) continue;
    if (!withinHours(ctx.hour, help.hours)) continue;
    if (help.domains && !help.domains.includes(domain)) continue;
    const track = trackOf(help.key, state, ctx.history, ctx.now, help.prior);
    let fit = 0;
    for (const s of STATES) {
      const guess = help.fits[s] ?? 0;
      fit += beliefs[s] * (s === state ? guess + (1 - guess) * (track.here / (track.here + 1)) : guess);
    }
    if (fit < 0.02) continue;

    const since = ctx.now - track.lastAt;
    let fresh = 1;
    if ((track.lastOutcome === "no" || track.lastOutcome === "worse") && since < 3 * DAY) fresh = track.lastOutcome === "worse" ? 0.15 : 0.4;
    else if (track.tries > 0 && since < DAY) fresh = track.lastOutcome === "helped" ? 0.95 : 0.7;
    if (track.lastOutcome === "worse" && since < 60 * DAY) fresh = Math.min(fresh, 0.3);

    const curiosity = 0.12 / Math.sqrt(track.tries + 1);
    const energy = 1 - beliefs.exhaustion * 0.4 * (help.effort / 3);
    // Something made for exactly this domain beats something general.
    const aimed = help.domains && domain !== "general" ? 1.2 : 1;
    scored.push({ help, fit, effect: track.effect, score: fit * (0.15 + 0.85 * track.effect + curiosity) * fresh * energy * aimed });
  }
  return scored.sort((a, b) => b.score - a.score || a.help.key.localeCompare(b.help.key));
}
