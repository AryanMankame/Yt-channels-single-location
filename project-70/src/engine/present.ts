import type { BreathPattern } from "@/lib/breath";
import { echo, whyThis } from "./memory";
import { COACH_TURNS, here, offered, options } from "./machine";
import type { Ctx, Domain, Help, Session, Step } from "./types";
import { fill } from "./words";

/** Everything the screen needs, already worded. The UI only draws this. */
export interface Screen {
  /** Changes whenever the content does. Used for focus and transitions. */
  id: string;
  kind: "do" | "tell" | "wait" | "breathe" | "choose" | "write" | "listening" | "checkin" | "stuck" | "close" | "support" | "gone";
  lead?: string;
  /** The person's own words from last time. */
  echo?: string;
  say: string;
  more?: string;
  /** Personal evidence for offering this. Never shown without any. */
  why?: string;
  choices?: { key: string; label: string }[];
  /** The "I don't know" answer. Quieter, and never counted as a choice. */
  unsure?: string;
  primary?: string;
  skip?: string;
  placeholder?: string;
  seconds?: number;
  pattern?: BreathPattern;
  cycles?: number;
  cant: boolean;
  other: boolean;
  /** Free words are welcome here. */
  speak: boolean;
  /** Is there anything left to try? */
  more_left?: boolean;
  reason?: "crisis" | "worse" | "asked";
  /** The coach thinks a person could help with this one. */
  person?: boolean;
  /** Size of the step for the world: 0 is right at your feet. */
  reach: number;
}

const SIGH: BreathPattern = { in: 2.4, sip: 1, out: 6.2, rest: 0.6 };

export function present(s: Session, ctx: Ctx): Screen {
  const base = { id: `${s.id}:${s.tick}`, cant: false, other: false, speak: false, reach: 0.5 };
  const { view } = s;
  switch (view.kind) {
    case "step": {
      const { code, step, key } = here(s);
      const words = worded(step, s.domain);
      const help = code.kind === "help";
      const first = help && key === code.first && !s.runs.at(-1)!.steps.length;
      const earlier = s.runs.some((r) => r.kind === "help" && r.steps.length > 0);
      const smaller = Object.values(code.steps).some((x) => x.smaller === key);
      const acts = step.kind === "do" || step.kind === "wait" || step.kind === "breathe";
      return {
        ...base,
        kind: step.kind,
        lead: view.lead,
        echo: first && !earlier ? echo(s.entry, ctx.history) : undefined,
        say: fill(words.say, s.slots),
        more: words.more && fill(words.more, s.slots),
        why: first ? whyThis(code.key, ctx.history) : undefined,
        choices: step.kind === "choose" ? offered(step.choices, ctx.hour).map(({ key: k, label }) => ({ key: k, label })) : undefined,
        unsure: step.kind === "choose" ? step.unsure?.label : undefined,
        primary: step.kind === "breathe" ? "Done" : words.done,
        skip: step.kind === "write" ? step.skip : undefined,
        placeholder: step.kind === "write" ? step.placeholder : undefined,
        seconds: step.kind === "wait" ? step.seconds : undefined,
        pattern: step.kind === "breathe" ? step.pattern : undefined,
        cycles: step.kind === "breathe" ? step.cycles : undefined,
        cant: help && acts,
        other: help,
        reach: smaller ? 0.1 : 0.35 + (help ? (code as Help).effort : 0) * 0.2,
      };
    }
    case "coach": {
      const { next } = view.turn;
      const question = next.kind === "question";
      return {
        ...base,
        kind: question ? "choose" : next.kind === "action" ? "do" : "tell",
        lead: next.reflection || undefined,
        say: next.say,
        choices: question ? next.options.map((label, i) => ({ key: String(i), label })) : undefined,
        primary: question ? undefined : next.kind === "action" ? "Done" : "Okay",
        cant: next.kind === "action",
        other: true,
        speak: question && s.turns < COACH_TURNS,
        person: view.turn.risk === "support" || undefined,
        reach: 0.5,
      };
    }
    case "listening":
      return { ...base, kind: "listening", say: "Let me think. One slow breath out while I do.", pattern: SIGH, cycles: 3, skip: "Don't wait", reach: 0.4 };
    case "checkin":
      return {
        ...base,
        kind: "checkin",
        say: "Did that help?",
        choices: [
          { key: "helped", label: "Yes" },
          { key: "a_little", label: "A little" },
          { key: "no", label: "Not really" },
          { key: "worse", label: "It's worse" },
        ],
      };
    case "stuck": {
      const left = options(s, ctx).length > 0;
      return {
        ...base,
        kind: "stuck",
        say: "Two things didn't land. That says something about the things, not about you.",
        more: "A person might do better than I can right now.",
        more_left: left,
        speak: true,
      };
    }
    case "close": {
      const last = s.runs.findLast((r) => r.kind !== "ask");
      const say = last?.outcome === "helped" ? "Good. That's enough for now." : last?.outcome === "a_little" ? "A little counts. That's enough for now." : "That's enough for now.";
      return { ...base, kind: "close", say, more_left: options(s, ctx).length > 0 };
    }
    case "support":
      return {
        ...base,
        kind: "support",
        reason: view.reason,
        say:
          view.reason === "crisis"
            ? "This needs a person, not an app. Please talk to someone now."
            : view.reason === "worse"
              ? "Thank you for saying so. Let's stop there. A person can help more than I can."
              : "Here are people who will pick up.",
      };
    case "gone":
      return { ...base, kind: "gone", say: "" };
  }
}

function worded(step: Step, domain: Domain): { say: string; more?: string; done?: string } {
  const as = step.as?.[domain];
  const done = "done" in step ? step.done : undefined;
  return { say: as?.say ?? step.say, more: as?.more ?? step.more, done: as?.done ?? done };
}
