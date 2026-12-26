import { SCRIPTS } from "@/library";
import { fill } from "./words";
import type { EntryKey, Session, SetDown, StateKey } from "./types";

/**
 * What the app is allowed to say about the past. Every sentence here is built
 * from recorded events. Nothing is inferred about the person, small samples
 * are shown as counts, and there is no way for a sentence to exist without
 * the sessions behind it.
 */
const DAY = 86_400_000;

export interface Tally {
  key: string;
  title: string;
  helped: number;
  little: number;
  no: number;
  worse: number;
  /** Times it was answered at all. */
  rated: number;
  lastAt: number;
  /** Oldest first: one mark per answer, for the dot strip. */
  marks: ("helped" | "a_little" | "no" | "worse")[];
}

/** Another device may be on another version, so a key can be unknown here. It still happened. */
export function titleOf(key: string): string {
  if (key === "coach") return "Thinking it through together";
  return SCRIPTS.get(key)?.title ?? (key.charAt(0).toUpperCase() + key.slice(1)).replaceAll("-", " ");
}

/** Everything that was tried and answered, most helpful first. */
export function whatHelps(history: Session[], state?: StateKey): Tally[] {
  const tallies = new Map<string, Tally>();
  for (const session of [...history].sort((a, b) => a.startedAt - b.startedAt)) {
    for (const run of session.runs) {
      if (run.kind === "ask" || (state && run.state !== state)) continue;
      const o = run.outcome;
      if (o !== "helped" && o !== "a_little" && o !== "no" && o !== "worse") continue;
      const t = tallies.get(run.key) ?? { key: run.key, title: titleOf(run.key), helped: 0, little: 0, no: 0, worse: 0, rated: 0, lastAt: 0, marks: [] };
      if (o === "helped") t.helped++;
      else if (o === "a_little") t.little++;
      else if (o === "no") t.no++;
      else t.worse++;
      t.rated++;
      t.lastAt = Math.max(t.lastAt, run.startedAt);
      t.marks.push(o);
      tallies.set(run.key, t);
    }
  }
  const worth = (t: Tally) => (t.helped + t.little * 0.55 + 1.1) / (t.rated + t.worse + 2);
  return [...tallies.values()].sort((a, b) => worth(b) - worth(a) || b.rated - a.rated || a.title.localeCompare(b.title));
}

/** "This helped last time." Only when it is true, and only when it mostly is. */
export function whyThis(key: string, history: Session[]): string | undefined {
  const t = whatHelps(history).find((x) => x.key === key);
  if (!t) return undefined;
  const good = t.helped + t.little;
  if (good / t.rated < 0.5) return undefined;
  if (t.rated === 1) return "This helped last time.";
  return good === t.rated ? `This has helped every time so far: ${t.rated} of ${t.rated}.` : `This has helped ${good} of ${t.rated} times.`;
}

/** The person's own words from the last time this came up and ended well. */
export function echo(entry: EntryKey, history: Session[]): string | undefined {
  const last = history.filter((s) => s.entry === entry && s.note && s.status === "done").sort((a, b) => b.startedAt - a.startedAt)[0];
  return last?.note;
}

export type HomeLine =
  | { kind: "returned"; say: string; item: SetDown }
  | { kind: "unfinished"; say: string; session: Session }
  | { kind: "evidence"; say: string; sessionId: string }
  | { kind: "still"; say: string };

/** How long an unfinished session is offered back before it is quietly let go. */
export const RESUME_FOR = 2 * 3_600_000;

/** The single line on the Sanctuary. Never a task, never a count of missed days. */
export function homeLine(now: number, hour: number, history: Session[], setDowns: SetDown[], open?: Session): HomeLine {
  const due = setDowns.filter((d) => d.status === "held" && d.returnsAt !== null && d.returnsAt <= now).sort((a, b) => a.returnsAt! - b.returnsAt!)[0];
  if (due) return { kind: "returned", say: "You asked me to bring this back.", item: due };
  if (open && now - open.updatedAt < RESUME_FOR) return { kind: "unfinished", say: "You were in the middle of something.", session: open };

  const recent = history
    .filter((s) => s.endedAt && now - s.endedAt < 2 * DAY && now - s.endedAt > 6 * 3_600_000)
    .sort((a, b) => b.startedAt - a.startedAt)
    .find((s) => s.runs.some((r) => r.outcome === "helped"));
  if (recent) {
    const run = recent.runs.findLast((r) => r.outcome === "helped")!;
    return { kind: "evidence", say: `“${titleOf(run.key)}” helped last time.`, sessionId: recent.id };
  }
  if (hour < 5 || hour >= 22) return { kind: "still", say: "Nothing is needed from you tonight." };
  if (hour < 11) return { kind: "still", say: "Nothing is needed from you yet." };
  if (hour < 17) return { kind: "still", say: "Nothing is needed from you right now." };
  return { kind: "still", say: "The day can be what it was." };
}

/** Sessions that become lanterns: every one where the person did at least one thing. */
export function lights(history: Session[]): Session[] {
  return history.filter((s) => s.status !== "open" && s.runs.some((r) => r.steps.some((step) => step.answer !== "cant" && step.answer !== "other")));
}

export interface Exchange {
  asked: string;
  answered: string;
  /** The person's own words, rather than a button. */
  typed: boolean;
}

/** What happened in a session, in the order it happened, in the words that were on screen. */
export function story(session: Session): Exchange[] {
  return session.runs.flatMap((run) =>
    run.steps.map((rec): Exchange => {
      const typed = rec.answer === "said" && Boolean(rec.text);
      const step = SCRIPTS.get(run.key)?.steps[rec.step];
      const asked = rec.said ?? (step ? fill(step.as?.[session.domain]?.say ?? step.say, session.slots) : "");
      if (rec.text) return { asked, answered: rec.text, typed };
      if (rec.answer === "cant") return { asked, answered: "I can't", typed };
      if (rec.answer === "other") return { asked, answered: "Something else", typed };
      if (step?.kind === "choose") {
        const label = rec.answer === "unsure" ? step.unsure?.label : step.choices.find((c) => c.key === rec.answer)?.label;
        return { asked, answered: label ?? "", typed };
      }
      if (step?.kind === "write") return { asked, answered: step.skip, typed };
      return { asked, answered: "Done", typed };
    }),
  );
}
