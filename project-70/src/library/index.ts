import type { EntryKey, Help, Script } from "@/engine/types";
import { BODY } from "./body";
import { EATING } from "./eating";
import { PEOPLE } from "./people";
import { QUESTIONS } from "./questions";
import { SELF } from "./self";
import { STARTING } from "./starting";
import { THINKING } from "./thinking";

export const HELPS: readonly Help[] = [...BODY, ...STARTING, ...THINKING, ...SELF, ...EATING, ...PEOPLE];
export const SCRIPTS: ReadonlyMap<string, Script> = new Map<string, Script>([...QUESTIONS, ...HELPS].map((s) => [s.key, s]));

export function script(key: string): Script {
  const found = SCRIPTS.get(key);
  if (!found) throw new Error(`Unknown script "${key}"`);
  return found;
}

/** The nine ways in, in a fixed order so the hand can learn them, plus the one that asks nothing. */
export const WAYS_IN: { key: EntryKey; label: string }[] = [
  { key: "overthinking", label: "I'm overthinking" },
  { key: "comparing", label: "I'm comparing myself with someone" },
  { key: "cant_start", label: "I know what to do but can't start" },
  { key: "eating", label: "I'm struggling with food" },
  { key: "guilty", label: "I feel guilty about something" },
  { key: "anxious", label: "I'm anxious or overwhelmed" },
  { key: "unmotivated", label: "I feel unmotivated" },
  { key: "dont_know", label: "I don't know what's wrong" },
  { key: "think_with_me", label: "I just need help thinking" },
];
export const JUST_HELP = { key: "just_help" as const, label: "I can't explain it. Just help me." };

/** What each way in opens with: one question, one script, or straight to the best match. */
export const OPENERS: Record<EntryKey, string> = {
  overthinking: "run:ask-circling",
  comparing: "pick",
  cant_start: "run:ask-what",
  eating: "run:ask-food",
  guilty: "run:ask-guilt",
  anxious: "pick",
  unmotivated: "run:ask-flat",
  dont_know: "run:ask-loudest",
  think_with_me: "run:talk",
  just_help: "run:arrive",
};
