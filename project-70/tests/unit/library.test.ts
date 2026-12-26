import { describe, expect, it } from "vitest";
import { advance, begin, DOMAINS, type Event, type Help, NEVER, type Script, STATES, type Step } from "@/engine";
import { rank } from "@/engine/pick";
import { next } from "@/engine/machine";
import { normalise } from "@/engine/beliefs";
import { HELPS, JUST_HELP, OPENERS, SCRIPTS, WAYS_IN } from "@/library";
import { STARTERS } from "@/library/play";
import { ctx } from "./kit";

const all = [...SCRIPTS.values()];
const steps = all.flatMap((s) => Object.entries(s.steps).map(([key, step]) => ({ s, key, step, at: `${s.key}/${key}` })));

function targets(s: Script, key: string): string[] {
  const step = s.steps[key]!;
  const out = [next(s, key)];
  if (step.smaller) out.push(step.smaller);
  if (step.kind === "choose") {
    out.length = 0;
    for (const c of step.choices) out.push(c.to ?? next(s, key));
    if (step.unsure) out.push(step.unsure.to ?? next(s, key));
  }
  if (step.kind === "write" && step.skipTo) out.push(step.skipTo);
  return out;
}

function words(step: Step): string[] {
  const out = [step.say, step.more ?? ""];
  if ("done" in step) out.push(step.done);
  if (step.kind === "write") out.push(step.skip, step.placeholder ?? "");
  if (step.kind === "choose") out.push(...step.choices.map((c) => c.label), step.unsure?.label ?? "");
  for (const v of Object.values(step.as ?? {})) out.push(v.say ?? "", v.more ?? "", v.done ?? "");
  return out.filter(Boolean);
}

describe("script graph", () => {
  it("has unique keys and a real first step", () => {
    expect(new Set(all.map((s) => s.key)).size).toBe(all.length);
    for (const s of all) expect(s.steps[s.first], s.key).toBeDefined();
  });

  it("never points at something that isn't there", () => {
    for (const { s, key, at } of steps) {
      for (const t of targets(s, key)) {
        const ok = t === "end" || t === "pick" || t === "support" || (t.startsWith("run:") ? SCRIPTS.has(t.slice(4)) : t in s.steps);
        expect(ok, `${at} -> ${t}`).toBe(true);
      }
    }
    for (const t of Object.values(OPENERS)) expect(t === "pick" || SCRIPTS.has(t.slice(4))).toBe(true);
  });

  it("has no step that can't be reached", () => {
    for (const s of all) {
      const seen = new Set<string>();
      const walk = (k: string) => {
        if (!(k in s.steps) || seen.has(k)) return;
        seen.add(k);
        targets(s, k).forEach(walk);
      };
      walk(s.first);
      expect(Object.keys(s.steps).filter((k) => !seen.has(k)), s.key).toEqual([]);
    }
  });

  it("shows every step to a person who answers that way, through the engine itself", () => {
    const seen = new Set<string>();
    for (const s of all) {
      const waiting = [begin("just_help", ctx(), `run:${s.key}`).session];
      while (waiting.length) {
        const session = waiting.pop()!;
        const { view } = session;
        if (view.kind !== "step" || view.script !== s.key || seen.has(`${view.script}/${view.step}`)) continue;
        seen.add(`${view.script}/${view.step}`);
        const step = s.steps[view.step]!;
        const answers: Event[] =
          step.kind === "choose"
            ? [...step.choices.map((c) => c.key), ...(step.unsure ? ["unsure"] : [])].map((key) => ({ type: "choose", key }))
            : step.kind === "write"
              ? [{ type: "done", text: "The report" }, { type: "skip" }]
              : [{ type: "done" }, { type: "cant" }];
        for (const a of answers) waiting.push(advance(session, a, ctx()).session);
      }
    }
    const missed = all.flatMap((s) => Object.keys(s.steps).map((k) => `${s.key}/${k}`)).filter((id) => !seen.has(id));
    expect(missed).toEqual([]);
  });

  it("never goes round in circles, inside a script or between scripts", () => {
    const visit = (node: string, path: string[]): void => {
      expect(path.includes(node), [...path, node].join(" > ")).toBe(false);
      const [scriptKey, stepKey] = node.split("/") as [string, string];
      const s = SCRIPTS.get(scriptKey)!;
      for (const t of targets(s, stepKey)) {
        if (t === "end" || t === "pick" || t === "support") continue;
        const to = t.startsWith("run:") ? `${t.slice(4)}/${SCRIPTS.get(t.slice(4))!.first}` : `${scriptKey}/${t}`;
        visit(to, [...path, node]);
      }
    };
    for (const s of all) visit(`${s.key}/${s.first}`, []);
  });

  it("keeps every path short", () => {
    const longest = (s: Script, k: string): number => {
      if (!(k in s.steps)) return 0;
      return 1 + Math.max(0, ...targets(s, k).map((t) => (t.startsWith("run:") ? 0 : longest(s, t))));
    };
    for (const s of all) expect(longest(s, s.first), s.key).toBeLessThanOrEqual(8);
  });

  it("always has something smaller when it asks for effort", () => {
    for (const h of HELPS) {
      const first = h.steps[h.first]!;
      if (h.effort > 0 && (first.kind === "do" || first.kind === "wait")) expect(first.smaller, h.key).toBeDefined();
    }
  });

  it("offers a smaller step only where there is something to be unable to do", () => {
    for (const { step, at } of steps) if (step.kind === "tell" || step.kind === "choose" || step.kind === "write") expect(step.smaller, at).toBeUndefined();
  });
});

describe("copy", () => {
  it("fits on a screen and asks one thing", () => {
    for (const { step, at } of steps) {
      for (const say of [step.say, ...Object.values(step.as ?? {}).map((v) => v.say ?? "")]) {
        const plain = say.replace(/\{\w+\|([^}]*)\}/g, "$1");
        expect(plain.length, `${at}: ${plain}`).toBeLessThanOrEqual(125);
        expect((plain.match(/[.?](\s|$)/g) ?? []).length, `${at}: ${plain}`).toBeLessThanOrEqual(3);
        expect((plain.match(/\?/g) ?? []).length, `${at}: ${plain}`).toBeLessThanOrEqual(2);
      }
      if (step.more) expect(step.more.length, at).toBeLessThanOrEqual(90);
      if ("done" in step) expect(step.done.length, at).toBeLessThanOrEqual(24);
    }
  });

  it("offers at most four choices with short labels", () => {
    for (const { step, at } of steps) {
      if (step.kind !== "choose") continue;
      expect(step.choices.length, at).toBeGreaterThanOrEqual(2);
      expect(step.choices.length, at).toBeLessThanOrEqual(4);
      for (const c of [...step.choices, ...(step.unsure ? [step.unsure] : [])]) expect(c.label.length, `${at}: ${c.label}`).toBeLessThanOrEqual(36);
    }
  });

  it("has no slogans, diagnoses, food debts or shouting", () => {
    for (const { step, at } of steps) {
      for (const w of words(step)) {
        expect(w, at).not.toMatch(NEVER);
        expect(w, at).not.toMatch(/[!—–]/);
      }
    }
    for (const s of Object.values(STARTERS)) for (const w of [s.play, s.again, s.hold]) expect(w).not.toMatch(NEVER);
  });

  it("only fills in words it knows about, and always has a fallback", () => {
    const known = new Set(["task", "cue", "move", "coin", "play", "again", "hold"]);
    for (const { step, at } of steps) {
      for (const w of words(step)) {
        for (const m of w.matchAll(/\{([^}|]*)(\|[^}]*)?\}/g)) {
          expect(known.has(m[1]!), `${at}: ${m[0]}`).toBe(true);
          expect((m[2] ?? "").length, `${at}: ${m[0]}`).toBeGreaterThan(1);
        }
      }
    }
  });

  it("gives every intervention an honest basis", () => {
    for (const h of HELPS) expect(h.basis.length, h.key).toBeGreaterThan(60);
  });
});

describe("coverage", () => {
  it("has the nine ways in from the brief, plus just help me", () => {
    expect(WAYS_IN).toHaveLength(9);
    expect(JUST_HELP.key).toBe("just_help");
  });

  it("has several real answers for every state", () => {
    for (const state of STATES) {
      const strong = HELPS.filter((h) => (h.fits[state] ?? 0) >= 0.5);
      expect(strong.length, state).toBeGreaterThanOrEqual(3);
    }
  });

  it("always has something to offer, at any hour, in any domain, even at zero effort", () => {
    for (const state of STATES) {
      for (const domain of DOMAINS) {
        for (const hour of [1, 6, 10, 15, 20, 23.5]) {
          const beliefs = normalise({ [state]: 1 });
          const found = rank(beliefs, domain, HELPS as Help[], ctx({ hour }), { exclude: new Set(), maxEffort: 3 });
          expect(found.length, `${state}/${domain}/${hour}`).toBeGreaterThan(0);
        }
      }
      const cheap = rank(normalise({ [state]: 1 }), "general", HELPS as Help[], ctx({ hour: 3 }), { exclude: new Set(), maxEffort: 0 });
      expect(cheap.length, `${state} at zero effort`).toBeGreaterThan(0);
    }
  });
});
