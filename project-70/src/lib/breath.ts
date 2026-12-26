/**
 * Breath pacing, shared by the words on screen and the light on the water.
 * One pure function of elapsed time, so the two can never drift apart.
 */

export interface BreathPattern {
  /** Seconds for each part of one breath. `sip` is a short second inhale. */
  in: number;
  sip?: number;
  hold?: number;
  out: number;
  rest?: number;
}

export type BreathPhase = "in" | "sip" | "hold" | "out" | "rest" | "done";

export interface BreathMoment {
  phase: BreathPhase;
  /** How full the lungs are, 0 to 1. */
  fill: number;
  /** Completed breaths. */
  breath: number;
}

const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));

export function breathLength(p: BreathPattern): number {
  return p.in + (p.sip ?? 0) + (p.hold ?? 0) + p.out + (p.rest ?? 0);
}

export function breathAt(p: BreathPattern, cycles: number, elapsed: number): BreathMoment {
  const length = breathLength(p);
  const t = Math.max(0, elapsed);
  const breath = Math.floor(t / length);
  if (breath >= cycles) return { phase: "done", fill: 0, breath: cycles };

  // With a second sip of air, the first inhale stops short of full.
  const top = p.sip ? 0.8 : 1;
  let at = t - breath * length;
  if (at < p.in) return { phase: "in", fill: top * ease(at / p.in), breath };
  at -= p.in;
  const sip = p.sip ?? 0;
  if (at < sip) return { phase: "sip", fill: top + (1 - top) * ease(at / sip), breath };
  at -= sip;
  const hold = p.hold ?? 0;
  if (at < hold) return { phase: "hold", fill: 1, breath };
  at -= hold;
  if (at < p.out) return { phase: "out", fill: 1 - ease(at / p.out), breath };
  return { phase: "rest", fill: 0, breath };
}
