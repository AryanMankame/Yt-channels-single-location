import { next } from "@/engine/machine";
import { type Choice, type Evidence, type Help, type Script, STATES, type StateKey } from "@/engine/types";
import { fill } from "@/engine/words";
import { script, WAYS_IN, JUST_HELP, OPENERS } from "@/library";
import { BODY } from "@/library/body";
import { EATING } from "@/library/eating";
import { PEOPLE } from "@/library/people";
import { QUESTIONS } from "@/library/questions";
import { SELF } from "@/library/self";
import { STARTING } from "@/library/starting";
import { THINKING } from "@/library/thinking";

/**
 * The library in words, straight from the code, for docs/INTERVENTION_LIBRARY.md.
 * `npm run library:docs` writes it in; a unit test fails when it is out of date.
 */
export const START = "<!-- library:start (written by npm run library:docs, do not edit by hand) -->";
export const END = "<!-- library:end -->";

const GROUPS: [string, string, readonly Help[]][] = [
  ["For the body", "body.ts", BODY],
  ["For starting", "starting.ts", STARTING],
  ["For thinking", "thinking.ts", THINKING],
  ["For how you treat yourself", "self.ts", SELF],
  ["For eating", "eating.ts", EATING],
  ["For company", "people.ts", PEOPLE],
];

export const STATE_WORDS: Record<StateKey, string> = {
  clarity: "not clear what this is",
  initiation: "can't begin",
  overwhelm: "too loud to think",
  belief: "a harsh belief",
  meaning: "feels pointless",
  decisions: "too many decisions",
  comparison: "comparison",
  guilt: "guilt",
  avoidance: "avoiding something",
  exhaustion: "worn out",
};

const plain = (text: string) => fill(text, {});
const strongest = (e: Evidence) => STATES.filter((s) => (e[s] ?? 0) >= 0.3).sort((a, b) => e[b]! - e[a]!);

/** Where something leads, in words. `labels` are the numbers and letters of this script's own steps. */
function leads(target: string, labels: ReadonlyMap<string, string>): string {
  if (target === "end") return "the end";
  if (target === "pick") return "whatever fits best";
  if (target === "support") return "people to call";
  if (target.startsWith("run:")) return `“${script(target.slice(4)).title}”`;
  return labels.get(target)!;
}

function answers(code: Script, key: string, labels: ReadonlyMap<string, string>): string {
  const step = code.steps[key]!;
  switch (step.kind) {
    case "do":
    case "tell":
      return `*${step.done}*`;
    case "wait":
      return `${step.seconds < 120 ? `${step.seconds} seconds` : `${step.seconds / 60} minutes`}, then *${step.done}*`;
    case "breathe":
      return `${step.cycles} breaths, out longer than in. It moves on by itself`;
    case "write": {
      const kept = step.hold === "morning" ? ". Kept, and handed back in the morning" : step.hold ? ". Kept, if they say when" : "";
      return `words, or *${step.skip}*${step.skipTo ? ` → ${leads(step.skipTo, labels)}` : ""}${kept}`;
    }
    case "choose": {
      const onward = next(code, key);
      const each = (c: Pick<Choice, "label" | "to">) => `*${c.label}* → ${leads(c.to ?? onward, labels)}`;
      return [...step.choices, ...(step.unsure ? [step.unsure] : [])].map(each).join(", ");
    }
  }
}

function steps(code: Script): string[] {
  const easier = new Map(Object.entries(code.steps).flatMap(([key, s]) => (s.smaller ? [[s.smaller, key] as const] : [])));
  // The way through when nothing is too much is numbered. Side paths get letters.
  const straight: string[] = [];
  const onward = (key: string) => {
    const s = code.steps[key]!;
    return (s.kind === "choose" && s.choices[0]!.to) || next(code, key);
  };
  for (let at = code.first; code.steps[at] && !straight.includes(at); at = onward(at)) straight.push(at);
  const side = Object.keys(code.steps).filter((key) => !straight.includes(key) && !(easier.has(key) && straight.includes(easier.get(key)!)));
  const labels = new Map<string, string>([...straight.map((key, i) => [key, `step ${i + 1}`] as const), ...side.map((key, i) => [key, `(${String.fromCharCode(97 + i)})`] as const)]);
  for (const [small, key] of easier) if (!labels.has(small)) labels.set(small, `the smaller version of ${labels.get(key)}`);

  const line = (key: string, before: string, onward: boolean): string => {
    const s = code.steps[key]!;
    const to = onward && s.kind !== "choose" ? ` → ${leads(next(code, key), labels)}` : "";
    return `${before}${plain(s.say)}${s.more ? ` ${plain(s.more)}` : ""} (${answers(code, key, labels)}${to})`;
  };
  const out: string[] = [];
  straight.forEach((key, i) => {
    out.push(line(key, `${i + 1}. `, false));
    const down = code.steps[key]!.smaller;
    if (down) out.push(line(down, "   - Too much? ", true));
  });
  for (const key of side) {
    out.push(line(key, `- ${labels.get(key)} `, true));
    const down = code.steps[key]!.smaller;
    if (down && !side.includes(down)) out.push(line(down, "   - Too much? ", true));
    else if (down) out.push(`   - Too much? → ${labels.get(down)}`);
  }
  return out;
}

function one(h: Help): string {
  const facts = [
    `\`${h.key}\``,
    ["costs nothing", "small effort", "some effort", "real work"][h.effort],
    `first guess: helps ${Math.round((h.prior ?? 0.55) * 100)} in 100 times`,
    h.domains && `only for ${h.domains.join(", ")}`,
    h.hours && `between ${h.hours[0]}:00 and ${h.hours[1]}:00`,
  ].filter(Boolean);
  return [`#### ${h.title}`, "", facts.join(" · "), "", `**Offered when:** ${strongest(h.fits).map((s) => STATE_WORDS[s]).join(", ")}`, "", `**Why it might help:** ${h.basis}`, "", ...steps(h), ""].join("\n");
}

export function libraryMarkdown(): string {
  const ways = [...WAYS_IN, JUST_HELP].map((w) => {
    const [, key] = OPENERS[w.key].split(":");
    return `| ${w.label} | ${key ? script(key).title : "The best match, straight away"} |`;
  });
  return [
    START,
    "",
    "### Ways in",
    "",
    "| They tap | It opens with |",
    "|---|---|",
    ...ways,
    "",
    "### Questions",
    "",
    "Asked only when the answer changes what comes next.",
    "",
    ...QUESTIONS.filter((q) => q.kind === "ask").flatMap((q) => [`#### ${q.title}`, "", `\`${q.key}\``, "", ...steps(q), ""]),
    ...GROUPS.flatMap(([title, file, helps]) => [`### ${title}`, "", `\`src/library/${file}\``, "", ...helps.map(one)]),
    END,
  ].join("\n");
}
