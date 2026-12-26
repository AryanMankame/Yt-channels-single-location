import type { BreathPattern } from "@/lib/breath";

/** What might be in the way. The engine holds a weight for each, never a label for the person. */
export const STATES = [
  "clarity",
  "initiation",
  "overwhelm",
  "belief",
  "meaning",
  "decisions",
  "comparison",
  "guilt",
  "avoidance",
  "exhaustion",
] as const;
export type StateKey = (typeof STATES)[number];
export type Beliefs = Record<StateKey, number>;
export type Evidence = Partial<Record<StateKey, number>>;

/** The ways in. `just_help` is "I can't explain it. Just help me." */
export const ENTRIES = [
  "overthinking",
  "comparing",
  "cant_start",
  "eating",
  "guilty",
  "anxious",
  "unmotivated",
  "dont_know",
  "think_with_me",
  "just_help",
] as const;
export type EntryKey = (typeof ENTRIES)[number];

export const DOMAINS = ["movement", "work", "chore", "people", "eating", "general"] as const;
export type Domain = (typeof DOMAINS)[number];

export type Rating = "helped" | "a_little" | "no" | "worse";
/** How a run ended. Only a Rating says whether it helped; the rest are weak hints. */
export type Outcome = Rating | "cant" | "other" | "left" | "passed";

// ---------------------------------------------------------------- scripts

/**
 * Where a step leads:
 *   "<step key>"   another step of this script
 *   "end"          this script is finished
 *   "pick"         let the engine choose what helps next
 *   "run:<key>"    hand over to another script
 *   "support"      show real people and phone numbers
 * So no step may be called end, pick or support.
 */
export type Target = string;

export interface Choice {
  key: string;
  label: string;
  to?: Target;
  /** Multiplies the weight of each state. Above 1 is evidence for, below 1 against. */
  evidence?: Evidence;
  domain?: Domain;
  /** Words this answer fills in later steps. */
  set?: Record<string, string>;
  /** The answer already says whether it helped, so the check-in is skipped. */
  rating?: Rating;
  /** Only offered in these local hours, [from, to). May wrap midnight. */
  hours?: [number, number];
  /** For "set it down": when the thought comes back. */
  returns?: "evening" | "morning" | "three_days" | "never";
}

interface StepBase {
  /** One instruction or one question. Never two. */
  say: string;
  /** A quieter second line, only when it takes pressure off. */
  more?: string;
  /** Same step, different words, depending on what the person is stuck on. */
  as?: Partial<Record<Domain, { say?: string; more?: string; done?: string }>>;
  to?: Target;
  /** What to offer on "I can't": always something easier. */
  smaller?: string;
}

export type Step =
  | (StepBase & { kind: "do"; done: string })
  | (StepBase & { kind: "tell"; done: string })
  | (StepBase & { kind: "wait"; seconds: number; done: string })
  | (StepBase & { kind: "breathe"; pattern: BreathPattern; cycles: number })
  | (StepBase & { kind: "choose"; choices: Choice[]; unsure?: Omit<Choice, "key"> })
  | (StepBase & {
      kind: "write";
      placeholder?: string;
      done: string;
      /** Writing is never required. This is what not writing is called here. */
      skip: string;
      skipTo?: Target;
      /** Reuse the words in a later step, as {name|fallback}. */
      slot?: string;
      /** These words are for the coach, if there is one. */
      ask?: boolean;
      /** These words become a thought set down on the water. */
      hold?: true | "morning";
    });

export interface Script {
  key: string;
  kind: "help" | "ask";
  title: string;
  first: string;
  steps: Record<string, Step>;
}

/** Something that might help, with an honest note on why it could. */
export interface Help extends Script {
  kind: "help";
  fits: Evidence;
  /** 0 costs nothing, 3 is real work. */
  effort: 0 | 1 | 2 | 3;
  domains?: Domain[];
  hours?: [number, number];
  /** Editorial guess of how often it helps, before any personal history. */
  prior?: number;
  basis: string;
}

export interface Ask extends Script {
  kind: "ask";
}

// --------------------------------------------------------------- sessions

export interface StepRecord {
  step: string;
  at: number;
  answer: string;
  /** Typed or spoken words. Private, stays with the session. */
  text?: string;
  /** What the coach had said, when this was an answer to the coach. */
  said?: string;
}

export interface Run {
  id: string;
  key: string;
  kind: "help" | "ask" | "coach";
  /** The state that weighed most when this was chosen. */
  state: StateKey;
  startedAt: number;
  endedAt?: number;
  outcome?: Outcome;
  steps: StepRecord[];
}

/** One turn from the AI coach, already checked by `guardTurn`. */
export interface CoachTurn {
  risk: "none" | "support" | "crisis";
  states: { state: StateKey; weight: number }[];
  domain: Domain;
  task: string;
  next: {
    kind: "question" | "action" | "enough";
    reflection: string;
    say: string;
    options: string[];
  };
}

export type View =
  | { kind: "step"; script: string; step: string; lead?: string }
  | { kind: "listening" }
  | { kind: "coach"; turn: CoachTurn; lead?: string }
  | { kind: "checkin" }
  | { kind: "stuck" }
  | { kind: "close" }
  | { kind: "support"; reason: "crisis" | "worse" | "asked"; back?: View }
  | { kind: "gone" };

export interface Session {
  id: string;
  entry: EntryKey;
  status: "open" | "done" | "left";
  startedAt: number;
  updatedAt: number;
  endedAt?: number;
  beliefs: Beliefs;
  domain: Domain;
  slots: Record<string, string>;
  runs: Run[];
  view: View;
  /** The most effort worth asking for. Falls after "I can't". */
  cap: number;
  /** Coach turns used. */
  turns: number;
  /** Each step changes this, so the screen knows to move on. */
  tick: number;
  note?: string;
}

export interface Profile {
  name?: string;
  /** Things done for the joy of it. First one is the favourite. */
  activities: string[];
  /** Two-letter country, for real phone numbers. */
  region?: string;
  /** In the person's own words. Sent to the coach only when `shareAbout` is on. */
  about?: string;
  shareAbout: boolean;
}

/** A thought put down on purpose, to be looked at later or never. */
export interface SetDown {
  id: string;
  text: string;
  createdAt: number;
  /** null: it does not come back. */
  returnsAt: number | null;
  status: "held" | "closed";
  sessionId?: string;
  updatedAt: number;
}

export type Event =
  | { type: "done"; text?: string }
  | { type: "skip" }
  | { type: "choose"; key: string }
  | { type: "cant" }
  | { type: "other" }
  | { type: "rate"; rating: Rating }
  | { type: "more" }
  | { type: "enough"; note?: string }
  | { type: "support" }
  | { type: "resume" }
  | { type: "leave" }
  | { type: "say"; text: string }
  | { type: "coach"; turn: CoachTurn | null };

/** Things the reducer wants done in the real world. It never does them itself. */
export type Effect = { type: "ask_coach" } | { type: "set_down"; text: string; returnsAt: number | null };

export interface Ctx {
  now: number;
  /** Local hour of day, 0..24. */
  hour: number;
  history: Session[];
  profile: Profile;
  /** Can the coach be asked right now? */
  coach: boolean;
  newId: () => string;
}

export interface Next {
  session: Session;
  effects: Effect[];
}
