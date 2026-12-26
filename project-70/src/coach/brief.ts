import { type Ctx, echo, type Session, STATES, type StateKey, story, titleOf, whatHelps } from "@/engine";
import { COACH_TURNS } from "@/engine";
import { JUST_HELP, WAYS_IN } from "@/library";

/**
 * Everything the coach is told, and nothing else. Settings shows this exact
 * object, so what is sent is never a mystery. No name, no dates, no weight,
 * no other sessions: only this session, and what has helped before.
 */
export interface Brief {
  entry: string;
  /** "Tuesday, late evening". Enough to be sensible, not enough to identify. */
  when: string;
  said: { asked: string; answered: string; typed: boolean }[];
  /** The engine's current guess, strongest first. */
  leaning: StateKey[];
  /** Recorded results for things that were tried when stuck in a similar way. */
  history: { title: string; helped: number; times: number }[];
  /** Their own words from the last time this came up. */
  note?: string;
  enjoys: string[];
  /** Written by the person in Settings. Included only when they switched it on. */
  about?: string;
  /** Including this one. On the last, it has to be something to do. */
  turnsLeft: number;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const part = (h: number) => (h < 5 ? "the middle of the night" : h < 9 ? "early morning" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "late evening");

export function briefFor(session: Session, ctx: Ctx): Brief {
  const leaning = [...STATES].sort((a, b) => session.beliefs[b] - session.beliefs[a]).slice(0, 3);
  const history = leaning
    .slice(0, 2)
    .flatMap((state) => whatHelps(ctx.history, state))
    .filter((t, i, all) => all.findIndex((x) => x.key === t.key) === i)
    .sort((a, b) => b.rated - a.rated)
    .slice(0, 5)
    .map((t) => ({ title: titleOf(t.key), helped: t.helped + t.little, times: t.rated }));
  return {
    entry: [...WAYS_IN, JUST_HELP].find((w) => w.key === session.entry)!.label,
    when: `${DAYS[new Date(ctx.now).getDay()]}, ${part(ctx.hour)}`,
    said: story(session).slice(-12),
    leaning,
    history,
    note: echo(session.entry, ctx.history),
    enjoys: ctx.profile.activities.slice(0, 5),
    about: ctx.profile.shareAbout ? ctx.profile.about?.trim().slice(0, 2000) || undefined : undefined,
    turnsLeft: Math.max(1, COACH_TURNS - session.turns),
  };
}
