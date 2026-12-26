import { type Beliefs, type EntryKey, type Evidence, type Session, STATES, type StateKey } from "./types";

/**
 * Where each way in usually points. These are editorial guesses, written down
 * so they can be argued with. Personal history bends them (see `priorFor`).
 */
const PRIORS: Record<EntryKey, Evidence> = {
  overthinking: { clarity: 0.35, belief: 0.25, decisions: 0.2, overwhelm: 0.2 },
  comparing: { comparison: 0.75, belief: 0.15, meaning: 0.1 },
  cant_start: { initiation: 0.5, avoidance: 0.25, exhaustion: 0.15, decisions: 0.1 },
  eating: { decisions: 0.35, overwhelm: 0.25, exhaustion: 0.2, guilt: 0.2 },
  guilty: { guilt: 0.75, belief: 0.15, avoidance: 0.1 },
  anxious: { overwhelm: 0.7, clarity: 0.1, belief: 0.1, exhaustion: 0.1 },
  unmotivated: { meaning: 0.35, exhaustion: 0.25, initiation: 0.25, avoidance: 0.15 },
  dont_know: { clarity: 0.3, overwhelm: 0.3, exhaustion: 0.25, initiation: 0.15 },
  think_with_me: { clarity: 0.5, decisions: 0.3, belief: 0.2 },
  just_help: { overwhelm: 0.35, exhaustion: 0.25, clarity: 0.2, initiation: 0.2 },
};

const FLOOR = 0.01;

export function normalise(raw: Evidence): Beliefs {
  const out = {} as Beliefs;
  let sum = 0;
  for (const s of STATES) sum += out[s] = Math.max(FLOOR, raw[s] ?? 0);
  for (const s of STATES) out[s] /= sum;
  return out;
}

/** Multiply in what an answer suggests, then rescale. */
export function weigh(beliefs: Beliefs, evidence: Evidence): Beliefs {
  const next = { ...beliefs };
  for (const s of STATES) next[s] *= evidence[s] ?? 1;
  return normalise(next);
}

export function leading(beliefs: Beliefs): StateKey {
  return STATES.reduce((best, s) => (beliefs[s] > beliefs[best] ? s : best), STATES[0]);
}

/** How many sessions the editorial guess is worth when history starts to disagree. */
const GUESS = 6;

/**
 * The starting weights for this way in, bent by what turned out to be true
 * before: if "overthinking" has mostly been helped by something aimed at
 * decisions, decisions start out heavier.
 */
export function priorFor(entry: EntryKey, history: Session[]): Beliefs {
  const raw: Beliefs = normalise(PRIORS[entry]);
  for (const s of STATES) raw[s] *= GUESS;
  for (const past of history) {
    if (past.entry !== entry) continue;
    for (const run of past.runs) {
      if (run.kind === "ask") continue;
      if (run.outcome === "helped") raw[run.state] += 1;
      else if (run.outcome === "a_little") raw[run.state] += 0.5;
    }
  }
  return normalise(raw);
}
