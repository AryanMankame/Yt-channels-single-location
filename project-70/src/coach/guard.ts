import { type CoachTurn, NEVER, STATES } from "@/engine";
import type { Brief } from "./brief";
import { TurnSchema } from "./prompt";

/**
 * The last word belongs to code. Whatever the model returns, only something
 * short, single, kind and true to the record reaches the screen. Anything
 * else becomes null and the library takes over, which the person never notices.
 */
export function guardTurn(raw: unknown, brief: Brief): CoachTurn | null {
  const parsed = TurnSchema.safeParse(raw);
  if (!parsed.success) return null;
  const t = parsed.data;

  const states = t.states
    .filter((s) => STATES.includes(s.state) && Number.isFinite(s.weight) && s.weight > 0)
    .map((s) => ({ state: s.state, weight: Math.min(1, s.weight) }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3);
  const base = { risk: t.risk, states, domain: t.domain, task: taskFrom(t.task, brief) };
  // In danger, nothing else about the answer matters.
  if (t.risk === "crisis") return { ...base, next: { kind: "enough", reflection: "", say: "", options: [] } };

  const say = clean(t.next.say, 180);
  if (!say || !allowed(say, brief)) return null;
  // Several instructions in one breath is the opposite of help.
  if ((say.match(/[.?!](\s|$)/g) ?? []).length > 3 || /\b(first|firstly)\b.*\b(then|second|next)\b/i.test(say)) return null;
  const reflection = clean(t.next.reflection, 160) ?? "";
  const next: CoachTurn["next"] = { kind: t.next.kind, reflection: reflection && allowed(reflection, brief) ? reflection : "", say, options: [] };
  if (next.kind === "question") {
    if (brief.turnsLeft <= 1) return null;
    const seen = new Set<string>();
    for (const o of t.next.options) {
      const label = clean(o, 36)?.replace(/\.$/, "");
      if (!label || seen.has(label.toLowerCase()) || !allowed(label, brief)) continue;
      seen.add(label.toLowerCase());
      if (seen.size <= 4) next.options.push(label);
    }
    // One option is not a choice.
    if (next.options.length === 1) next.options = [];
  }
  return { ...base, next };
}

/** Plain sentences only. Too long is cut at a sentence, never in the middle of one. */
function clean(text: string, max: number): string | null {
  if (/\n\s*([-*•]|\d+[.)])\s/.test(text)) return null;
  let t = text
    .replace(/[*_#`]/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/!+/g, ".")
    .replace(/^["“](.*)["”]$/, "$1")
    .trim();
  if (t.length > max) {
    const whole = t.slice(0, max + 1).match(/^.*[.?](?=\s|$)/)?.[0];
    if (!whole) return null;
    t = whole;
  }
  return t;
}

/** Ways of talking about a past. Fine if they said it, or if it is on record. */
const PAST = /\b(last (time|week|month|night|year)|yesterday|you('ve| have) (said|told|mentioned|done|been|felt|tried)|you (said|told|mentioned) (me )?(before|earlier|last)|as (before|always|usual)|every time|again and again|you (always|never|usually|often|keep|tend to))\b/gi;

function allowed(text: string, brief: Brief): boolean {
  if (NEVER.test(text)) return false;
  const own = [...brief.said.map((s) => `${s.asked} ${s.answered}`), brief.note ?? "", brief.about ?? ""].join(" ").toLowerCase();
  const theirs = `${own} ${turnedRound(own)}`;
  const onRecord = brief.history.length > 0 || Boolean(brief.note);
  for (const [phrase] of text.matchAll(PAST)) {
    const p = phrase.toLowerCase().replace(/’/g, "'");
    if (theirs.includes(p)) continue;
    if (/^you('ve| have)? ?(said|told|mentioned)/.test(p) && brief.said.some((s) => s.typed) && !/before|earlier|last/.test(p)) continue;
    if (onRecord && /^(last time|you('ve| have) (tried|done))$/.test(p)) continue;
    return false;
  }
  return true;
}

/** "I keep opening tabs" said back is "you keep opening tabs". */
const turnedRound = (text: string) =>
  text.replace(/’/g, "'").replace(/\bi'm\b/g, "you're").replace(/\bi've\b/g, "you've").replace(/\bi am\b/g, "you are").replace(/\bi\b/g, "you").replace(/\bmy\b/g, "your");

const SMALL = new Set("a an and are at be but by do for from get had has have i in is it its me my not of on or so that the them then they this to up was we with you your".split(" "));
const content = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []).filter((w) => !SMALL.has(w));

/** The task has to be theirs. A task they never mentioned is worse than none. */
function taskFrom(task: string, brief: Brief): string {
  const t = task.replace(/[*_#`"“”]/g, "").replace(/\s+/g, " ").replace(/[.!?]+$/, "").trim();
  if (!t || t.length > 60 || NEVER.test(t)) return "";
  const theirs = new Set(brief.said.filter((s) => s.typed).flatMap((s) => content(s.answered)));
  return content(t).some((w) => theirs.has(w)) ? t : "";
}
