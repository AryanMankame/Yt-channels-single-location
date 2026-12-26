import { describe, expect, it } from "vitest";
import { advance, begin, COACH_TURNS, type Ctx, echo, ENTRIES, type EntryKey, type Event, type Help, mend, present, type Session, story, whatHelps } from "@/engine";
import { priorFor } from "@/engine/beliefs";
import { trackOf } from "@/engine/pick";
import { SCRIPTS } from "@/library";
import { ctx, DAY, NOON, past, PROFILE, turn } from "./kit";

/** Drive a session through a list of events. */
function play(entry: EntryKey, events: Event[], c: Ctx = ctx()) {
  const first = begin(entry, c);
  let session = first.session;
  const all = [...first.effects];
  for (const e of events) {
    const r = advance(session, e, c);
    session = r.session;
    all.push(...r.effects);
  }
  return { session, effects: all, screen: present(session, c) };
}
const at = (s: Session) => (s.view.kind === "step" ? `${s.view.script}/${s.view.step}` : s.view.kind);
const choose = (key: string): Event => ({ type: "choose", key });
const done: Event = { type: "done" };
const cant: Event = { type: "cant" };

describe("ways in", () => {
  it("reaches something to do within one tap of every way in", () => {
    for (const entry of ENTRIES) {
      const { session, screen } = play(entry, []);
      const code = SCRIPTS.get(session.runs[0]!.key)!;
      if (code.kind === "ask" && entry !== "think_with_me") {
        for (const c of screen.choices!) {
          const after = play(entry, [choose(c.key)]);
          expect(SCRIPTS.get(after.session.runs.at(-1)!.key)!.kind, `${entry}/${c.key}`).toBe("help");
        }
      } else if (entry !== "think_with_me") {
        expect(code.kind, entry).toBe("help");
      }
    }
  });

  it("asks nothing at all when someone can't explain it", () => {
    const { screen, session } = play("just_help", []);
    expect(at(session)).toBe("arrive/feet");
    expect(screen.choices).toBeUndefined();
    expect(screen.kind).toBe("do");
  });

  it("starts exercise with shoes, not with a workout", () => {
    const { screen, session } = play("cant_start", [choose("movement")]);
    expect(at(session)).toBe("shoes-on/shoes");
    expect(screen.say).toContain("shoes");
    expect(screen.primary).toBe("They're on");
  });

  it("goes to the body first for anxiety", () => {
    expect(at(play("anxious", []).session)).toBe("long-exhale/breath");
  });

  it("separates theirs from yours for comparison", () => {
    expect(at(play("comparing", []).session)).toBe("theirs-and-yours/what");
  });

  it("offers rest to someone tired, not a task", () => {
    expect(at(play("unmotivated", [choose("tired")]).session)).toBe("rest-on-purpose/check");
  });

  it("offers a decision tool for a decision and a fact check for a worry", () => {
    expect(at(play("overthinking", [choose("decision")]).session)).toBe("two-way-door/undo");
    expect(at(play("overthinking", [choose("might")]).session)).toBe("facts-and-forecast/thought");
  });
});

describe("one step at a time", () => {
  it("makes the step smaller when it can't be done", () => {
    const { session, screen } = play("cant_start", [choose("movement"), cant]);
    expect(at(session)).toBe("shoes-on/feet");
    expect(screen.lead).toBe("That's fine. Smaller.");
    expect(screen.reach).toBeLessThan(0.2);
  });

  it("asks once what's in the way, then lowers what it asks for", () => {
    const { session } = play("cant_start", [choose("movement"), cant, cant]);
    expect(at(session)).toBe("ask-in-the-way/q");
    const after = play("cant_start", [choose("movement"), cant, cant, choose("tired")]);
    expect(at(after.session)).toBe("rest-on-purpose/check");
    expect(after.session.cap).toBe(0);
  });

  it("never asks someone who said just help me to explain", () => {
    const { session } = play("just_help", [cant, done, cant, cant]);
    expect(session.runs.some((r) => r.key === "ask-in-the-way")).toBe(false);
    expect(session.view.kind).not.toBe("stuck");
  });

  it("moves on without argument when something else is wanted", () => {
    const { session, screen } = play("comparing", [{ type: "other" }]);
    expect(session.runs[0]!.outcome).toBe("other");
    expect(session.runs.at(-1)!.key).not.toBe("theirs-and-yours");
    expect(screen.lead).toBe("Okay. Something else.");
  });

  it("ignores events that make no sense where it is", () => {
    const c = ctx();
    const { session } = begin("anxious", c);
    for (const e of [choose("nope"), { type: "rate", rating: "helped" }, { type: "coach", turn: null }, { type: "resume" }] as Event[]) {
      expect(advance(session, e, c).session).toBe(session);
    }
  });
});

describe("eating", () => {
  it("goes back to normal eating and never asks for payback", () => {
    const { session, screen } = play("eating", [choose("after")]);
    expect(at(session)).toBe("after-eating/over");
    expect(screen.say).toContain("nothing has to be paid back");
    const second = play("eating", [choose("after"), done]).screen;
    expect(second.say).toContain("No skipping");
  });

  it("treats real hunger as a reason to eat", () => {
    const { screen } = play("eating", [choose("before"), choose("long")]);
    expect(screen.say).toContain("proper meal");
  });
});

describe("endings", () => {
  it("asks once whether it helped, then stops", () => {
    const { session, screen } = play("just_help", [done, done, done, done]);
    expect(session.view.kind).toBe("checkin");
    expect(screen.choices).toHaveLength(4);
    const end = play("just_help", [done, done, done, done, { type: "rate", rating: "a_little" }, { type: "enough", note: "  Water   first. " }]);
    expect(end.session.status).toBe("done");
    expect(end.session.note).toBe("Water first.");
    expect(end.session.runs[0]!.outcome).toBe("a_little");
  });

  it("doesn't ask again when the answer was already given", () => {
    const { session } = play("anxious", [done, choose("lower")]);
    expect(session.view.kind).toBe("close");
    expect(session.runs[0]!.outcome).toBe("helped");
  });

  it("doesn't ask again after a step that follows the answer", () => {
    const s0 = play("unmotivated", []).session;
    const c = ctx();
    const session: Session = { ...s0, runs: [{ id: "r", key: "nobody-watching", kind: "help", state: "meaning", startedAt: 0, steps: [], outcome: "helped" }], view: { kind: "step", script: "nobody-watching", step: "good" } };
    const code = SCRIPTS.get("nobody-watching")!;
    if (code.steps.good) expect(advance(session, done, c).session.view.kind).toBe("close");
  });

  it("changes course when breathing makes it louder", () => {
    const { session } = play("anxious", [done, choose("higher"), done]);
    expect(at(session)).toBe("look-outward/five");
    expect(session.runs[0]!.outcome).toBe("no");
  });

  it("tries one different thing after a miss, then stops guessing", () => {
    const one = play("just_help", [done, done, done, done, { type: "rate", rating: "no" }]);
    expect(one.screen.lead).toBe("Okay. A different way in.");
    const c = ctx();
    let s = one.session;
    for (let i = 0; i < 20 && s.view.kind !== "stuck"; i++) {
      const screen = present(s, c);
      const e: Event = screen.kind === "checkin" ? { type: "rate", rating: "no" } : screen.choices ? choose(screen.choices.at(-1)!.key) : done;
      s = advance(s, e, c).session;
    }
    expect(s.view.kind).toBe("stuck");
    expect(present(s, c).more).toContain("person");
  });

  it("stops and points to people when it made things worse", () => {
    const { session, screen } = play("just_help", [done, done, done, done, { type: "rate", rating: "worse" }]);
    expect(session.view.kind).toBe("support");
    expect(screen.reason).toBe("worse");
  });

  it("can always be left, at no cost", () => {
    const c = ctx();
    const { session } = play("cant_start", [choose("work"), { type: "leave" }], c);
    expect(session.status).toBe("left");
    const before = trackOf("open-it", "initiation", [], c.now).effect;
    expect(trackOf("open-it", "initiation", [session], c.now).effect).toBe(before);
  });

  it("shares the result when one thing leads straight into another", () => {
    const { session } = play("overthinking", [choose("might"), { type: "skip" }, choose("might"), choose("few"), done, choose("down"), { type: "done", text: "The review" }, choose("never"), done, { type: "rate", rating: "helped" }]);
    expect(session.runs.filter((r) => r.kind === "help").map((r) => [r.key, r.outcome])).toEqual([
      ["facts-and-forecast", "helped"],
      ["set-it-down", "helped"],
    ]);
  });
});

describe("set it down", () => {
  const path: Event[] = [choose("might"), { type: "skip" }, choose("has"), choose("no"), done];
  it("hands the thought over with the time it should come back", () => {
    const c = ctx({ hour: 14 });
    const { effects } = play("overthinking", [...path, { type: "done", text: "What if the talk goes badly" }, choose("morning")], c);
    expect(effects).toEqual([{ type: "set_down", text: "What if the talk goes badly", returnsAt: c.now + 17 * 3_600_000 }]);
  });
  it("only offers this evening before evening", () => {
    const labels = (hour: number) => play("overthinking", [...path, { type: "skip" }], ctx({ hour })).screen.choices!.map((c) => c.key);
    expect(labels(10)).toContain("evening");
    expect(labels(21)).not.toContain("evening");
  });
});

describe("safety", () => {
  it("shows people, not an exercise, and sends nothing to the coach", () => {
    const { session, effects, screen } = play("think_with_me", [{ type: "done", text: "I don't want to live any more" }], ctx({ coach: true }));
    expect(session.view.kind).toBe("support");
    expect(screen.reason).toBe("crisis");
    expect(effects).toEqual([]);
  });
  it("offers only gentle things afterwards, and leaves the coach out of it", () => {
    const c = ctx({ coach: true });
    const { session, effects } = play("think_with_me", [{ type: "done", text: "I want to die" }, { type: "resume" }], c);
    expect(session.view.kind).toBe("step");
    expect((SCRIPTS.get(session.runs.at(-1)!.key) as Help).effort).toBe(0);
    expect(session.cap).toBe(0);
    expect(effects).toEqual([]);
  });
  it("reads the last line too, and never keeps such words to quote back", () => {
    const c = ctx({ coach: true });
    const end: Event = { type: "enough", note: "I want to end it all" };
    const { session: open } = play("anxious", [done, choose("lower")], c);
    for (const kind of ["close", "stuck"] as const) {
      const { session, effects } = advance({ ...open, view: { kind } }, end, c);
      expect(session.view, kind).toEqual({ kind: "support", reason: "crisis" });
      expect(session.status).toBe("open");
      expect(session.note).toBeUndefined();
      expect(effects).toEqual([]);
    }
    const { session } = play("anxious", [done, choose("lower"), end, { type: "resume" }, { type: "leave" }], c);
    expect(session.note).toBeUndefined();
    // It is still in the record of that evening, where the person can find or delete it.
    expect(story(session).some((x) => x.answered === "I want to end it all")).toBe(true);
    expect(echo("anxious", [session])).toBeUndefined();
  });
  it("doesn't hold such a thought until morning", () => {
    const c = ctx({ hour: 23 });
    const { session } = begin("just_help", c, "run:close-the-day");
    const said = advance(session, { type: "done", text: "I don't want to wake up" }, c);
    expect(said.session.view.kind).toBe("support");
    expect(said.effects).toEqual([]);
  });
  it("lets people be reached from anywhere, and returns to the same place", () => {
    const { session } = play("comparing", [{ type: "support" }]);
    expect(session.view.kind).toBe("support");
    const back = advance(session, { type: "resume" }, ctx()).session;
    expect(at(back)).toBe("theirs-and-yours/what");
  });
});

describe("learning", () => {
  it("prefers what has worked for this person", () => {
    const c = ctx();
    const first = play("cant_start", [choose("work")], c).session.runs.at(-1)!.key;
    expect(first).toBe("open-it");
    const history = [
      past("cant_start", "open-it", "initiation", "no", 9),
      past("cant_start", "open-it", "initiation", "no", 7),
      past("cant_start", "open-it", "initiation", "no", 5),
      past("cant_start", "first-move", "initiation", "helped", 8),
      past("cant_start", "first-move", "initiation", "helped", 6),
    ];
    expect(play("cant_start", [choose("work")], ctx({ history })).session.runs.at(-1)!.key).toBe("first-move");
  });

  it("offers what helped twice here before something untried that only looks better on paper", () => {
    const worry = (history: ReturnType<typeof past>[]) => play("overthinking", [choose("might")], ctx({ history })).session.runs.at(-1)!.key;
    expect(worry([])).toBe("facts-and-forecast");
    // Once could be luck, so it stays curious. Twice is something to go on.
    expect(worry([past("overthinking", "set-it-down", "clarity", "helped", 9)])).toBe("facts-and-forecast");
    expect(worry([past("overthinking", "set-it-down", "clarity", "helped", 9), past("overthinking", "set-it-down", "clarity", "helped", 5)])).toBe("set-it-down");
    // Helping with something else entirely is not the same evidence.
    expect(worry([past("anxious", "set-it-down", "overwhelm", "helped", 9), past("anxious", "set-it-down", "overwhelm", "helped", 5)])).toBe("facts-and-forecast");
  });

  it("rests something that failed yesterday", () => {
    const history = [past("anxious", "long-exhale", "overwhelm", "no", 1)];
    expect(play("anxious", [], ctx({ history })).session.runs[0]!.key).not.toBe("long-exhale");
  });

  it("all but retires something that made things worse", () => {
    const history = [past("anxious", "long-exhale", "overwhelm", "worse", 20)];
    expect(play("anxious", [], ctx({ history })).session.runs[0]!.key).not.toBe("long-exhale");
  });

  it("bends the starting guess towards what turned out to be true", () => {
    const history = Array.from({ length: 6 }, (_, i) => past("overthinking", "two-way-door", "decisions", "helped", i + 2));
    const before = priorFor("overthinking", []);
    const after = priorFor("overthinking", history);
    expect(before.clarity).toBeGreaterThan(before.decisions);
    expect(after.decisions).toBeGreaterThan(after.clarity);
  });

  it("says what helped before only when it's true", () => {
    const good = [past("anxious", "long-exhale", "overwhelm", "helped", 9), past("anxious", "long-exhale", "overwhelm", "a_little", 6), past("anxious", "long-exhale", "overwhelm", "no", 5)];
    expect(play("anxious", [], ctx({ history: good })).screen.why).toBe("This has helped 2 of 3 times.");
    expect(play("anxious", []).screen.why).toBeUndefined();
  });

  it("plays back the person's own words the next time", () => {
    const history = [past("anxious", "long-exhale", "overwhelm", "helped", 9, "It passes after the kettle boils.")];
    expect(play("anxious", [], ctx({ history })).screen.echo).toBe("It passes after the kettle boils.");
    expect(play("guilty", [choose("did")], ctx({ history })).screen.echo).toBeUndefined();
  });
});

describe("play", () => {
  it("uses the games this person actually likes", () => {
    const c = ctx({ profile: { ...PROFILE, activities: ["Badminton"] } });
    const s = { ...play("unmotivated", [choose("point")], c).session };
    const seen = [s.runs.at(-1)!.key];
    expect(seen).toContain("play-first");
    expect(present(s, c).say).toContain("shuttle");
  });
  it("works without knowing any", () => {
    const { screen, session } = play("unmotivated", [choose("point")]);
    expect(session.runs.at(-1)!.key).toBe("play-first");
    expect(screen.say).toContain("even if it never improved you");
  });
});

describe("coach", () => {
  const on = ctx({ coach: true });
  const said: Event = { type: "done", text: "Two deadlines and I keep switching" };
  it("asks the coach only when there is one", () => {
    expect(play("think_with_me", [said]).session.view).toMatchObject({ kind: "step", script: "talk", step: "kind" });
    const { session, effects } = play("think_with_me", [said], on);
    expect(session.view.kind).toBe("listening");
    expect(effects).toEqual([{ type: "ask_coach" }]);
  });
  it("carries on without it when it fails", () => {
    const { session } = play("think_with_me", [said, { type: "coach", turn: null }], on);
    expect(at(session)).toBe("talk/kind");
  });
  it("shows one question, remembers both sides, and asks again", () => {
    const { session, screen, effects } = play("think_with_me", [said, { type: "coach", turn: turn() }, choose("1")], on);
    expect(screen.kind).toBe("listening");
    expect(effects).toHaveLength(2);
    expect(session.runs.at(-1)!.steps).toMatchObject([{ said: "Which one has a deadline?", text: "The second", answer: "option" }]);
  });
  it("must hand over something to do before it runs out of turns", () => {
    const events: Event[] = [said];
    for (let i = 0; i < COACH_TURNS + 1; i++) events.push({ type: "coach", turn: turn() }, choose("0"));
    const { session } = play("think_with_me", events, on);
    expect(session.turns).toBeLessThan(COACH_TURNS);
    expect(session.view.kind).toBe("step");
    expect(session.runs.at(-1)!.kind).toBe("help");
  });
  it("ends an action with the usual check-in", () => {
    const { session } = play("think_with_me", [said, { type: "coach", turn: turn({ kind: "action", say: "Open the nearer one.", options: [] }) }, done, { type: "rate", rating: "helped" }], on);
    expect(session.runs.at(-1)).toMatchObject({ kind: "coach", outcome: "helped" });
    expect(session.view.kind).toBe("close");
  });
  it("ignores an answer that arrives after moving on", () => {
    const { session } = play("think_with_me", [said, { type: "skip" }], on);
    expect(at(session)).toBe("talk/kind");
    expect(advance(session, { type: "coach", turn: turn() }, on).session).toBe(session);
  });
  it("puts the coach's word for the task into the next step", () => {
    const reading = turn({ kind: "question" }, { task: "the tax form", domain: "work" });
    const { session } = play("think_with_me", [said, { type: "coach", turn: reading }, { type: "other" }], on);
    expect(session.slots.task).toBe("the tax form");
    expect(session.domain).toBe("work");
  });
  it("goes straight to people if the coach sees danger", () => {
    expect(play("think_with_me", [said, { type: "coach", turn: turn({}, { risk: "crisis" }) }], on).screen.reason).toBe("crisis");
  });
});

it("never changes what it was given", () => {
  const c = ctx();
  const { session } = begin("cant_start", c);
  const frozen = JSON.stringify(session);
  advance(session, choose("work"), c);
  expect(JSON.stringify(session)).toBe(frozen);
});

it("keeps old results from outweighing new ones", () => {
  const old = [past("anxious", "long-exhale", "overwhelm", "helped", 400)];
  const recent = [past("anxious", "long-exhale", "overwhelm", "helped", 4)];
  expect(trackOf("long-exhale", "overwhelm", old, NOON).effect).toBeLessThan(trackOf("long-exhale", "overwhelm", recent, NOON).effect);
  expect(DAY).toBe(86_400_000);
});

describe("a session read back from storage", () => {
  it("is left exactly as it was when nothing is wrong", () => {
    const c = ctx();
    const { session } = play("cant_start", [choose("work"), done], c);
    expect(mend(session, c)).toBe(session);
  });

  it("goes on with something real when an update removed the step it was on", () => {
    const c = ctx();
    const { session } = play("cant_start", [choose("work"), done], c);
    for (const view of [
      { kind: "step", script: "open-it", step: "a-step-from-last-month" },
      { kind: "step", script: "an-exercise-from-last-month", step: "x" },
    ] as const) {
      const back = mend({ ...session, view }, c);
      const screen = present(back, c);
      expect(screen.say.length).toBeGreaterThan(5);
      expect(screen.lead).toBe("Let's go on from here.");
      expect(SCRIPTS.get(back.runs.at(-1)!.key)!.kind).toBe("help");
      expect(back.runs.length).toBe(session.runs.length + 1);
    }
    const people = mend({ ...session, view: { kind: "support", reason: "asked", back: { kind: "step", script: "gone", step: "x" } } }, c);
    expect(present(people, c).kind).toBe("support");
    expect(advance(people, { type: "resume" }, c).session.view.kind).toBe("close");
  });

  it("doesn't wait for an answer that was lost with the page", () => {
    const c = ctx({ coach: true });
    const { session } = play("think_with_me", [{ type: "done", text: "Too much at once" }], c);
    expect(session.view.kind).toBe("listening");
    expect(at(mend(session, c))).toBe("talk/kind");
  });
});

describe("waiting for the coach", () => {
  it("asks again after a look at the people to call, because the first question was dropped", () => {
    const c = ctx({ coach: true });
    const { session } = play("think_with_me", [{ type: "done", text: "Too much at once" }, { type: "support" }], c);
    const back = advance(session, { type: "resume" }, c);
    expect(back.session.view.kind).toBe("listening");
    expect(back.effects).toEqual([{ type: "ask_coach" }]);
    // And without a coach by then, the library goes on.
    const alone = advance(session, { type: "resume" }, ctx());
    expect(at(alone.session)).toBe("talk/kind");
    expect(alone.effects).toEqual([]);
  });
});

describe("history from another version", () => {
  const history = [past("anxious", "breathing-with-a-cat", "overwhelm", "helped", 2), past("anxious", "long-exhale", "overwhelm", "helped", 3)];
  it("is shown by its key when this version doesn't know the exercise", () => {
    expect(whatHelps(history).map((t) => t.title)).toContain("Breathing with a cat");
  });
  it("never gets in the way of a new session", () => {
    const c = ctx({ history });
    for (const entry of ENTRIES) expect(present(begin(entry, c).session, c).say.length).toBeGreaterThan(5);
  });
});
