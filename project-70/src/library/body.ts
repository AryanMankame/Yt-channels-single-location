import { help } from "./make";

/** For a tired or overloaded body. These come first because nothing else works well without them. */
export const BODY = [
  help({
    key: "arrive",
    title: "Four small things",
    fits: { overwhelm: 0.6, exhaustion: 0.4, clarity: 0.3 },
    effort: 0,
    prior: 0.55,
    basis:
      "For when nothing can be explained. It asks no questions: contact with the ground, a slow exhale, water, and something far away to look at. Slow exhaling is the part with direct evidence.",
    first: "feet",
    steps: {
      feet: { kind: "do", say: "You don't have to explain anything. Put both feet flat on the floor.", done: "They're down", smaller: "hands" },
      breath: {
        kind: "breathe",
        say: "Breathe in. A second small sip of air. Then let it out as slowly as you can.",
        pattern: { in: 2.4, sip: 1, out: 6.2, rest: 0.6 },
        cycles: 3,
        smaller: "sigh",
      },
      water: { kind: "do", say: "Get some water and drink it slowly.", done: "Finished it", smaller: "press" },
      far: { kind: "do", say: "Look at the furthest thing you can see. Stay with it until something small about it surprises you.", done: "Found something", to: "end" },
      hands: { kind: "do", say: "Then just rest your hands somewhere and feel the weight of them.", done: "They're resting", to: "breath" },
      sigh: { kind: "do", say: "One long sigh, then. That's the whole thing.", done: "Did it", to: "water" },
      press: { kind: "do", say: "Then press your palms together hard for five seconds, and let go.", done: "Let go", to: "far" },
    },
  }),
  help({
    key: "rest-on-purpose",
    title: "Rest on purpose",
    fits: { exhaustion: 1, overwhelm: 0.2 },
    effort: 0,
    prior: 0.6,
    basis:
      "When a body is short of sleep, food or a break, effort feels heavier than it is and most tasks look impossible. Meeting the need is the intervention. Rest that is chosen also carries less guilt than rest that is stolen.",
    first: "check",
    steps: {
      check: {
        kind: "choose",
        say: "Which is closest?",
        choices: [
          { key: "slept", label: "I slept badly", to: "slept" },
          { key: "food", label: "I haven't eaten properly", to: "food" },
          { key: "allday", label: "I've been going all day", to: "allday" },
        ],
        unsure: { label: "None of those", to: "still" },
      },
      slept: {
        kind: "wait",
        say: "Then today isn't a fair test of you. Lie down or lean back for ten minutes.",
        more: "Nothing has to come out of it. I'll keep the time.",
        seconds: 600,
        done: "That's enough",
        smaller: "still",
        to: "end",
      },
      food: { kind: "do", say: "Eat something ordinary first. Decide everything else after that.", done: "I've eaten", smaller: "nearfood", to: "end" },
      allday: {
        kind: "choose",
        say: "Would anything really go wrong if the rest waited until tomorrow?",
        choices: [
          { key: "no", label: "Not really", to: "stop" },
          { key: "one", label: "One thing would", to: "one" },
        ],
        unsure: { label: "I don't know", to: "stop" },
      },
      stop: { kind: "do", say: "Then you're finished for today. Close whatever is open.", done: "Closed", to: "end" },
      one: {
        kind: "write",
        say: "Write down just that one, so it can stop circling.",
        placeholder: "The one thing",
        done: "That's it",
        skip: "I know what it is",
      },
      oneonly: { kind: "do", say: "Do that one, or put it first tomorrow. Everything else can wait.", done: "Decided", to: "end" },
      still: {
        kind: "wait",
        say: "Sit back and let your shoulders drop. Do nothing at all for two minutes.",
        seconds: 120,
        done: "Okay",
        to: "end",
      },
      nearfood: { kind: "do", say: "Then have some water, and put something to eat where you can see it.", done: "It's there", to: "end" },
    },
  }),
  help({
    key: "water-window",
    title: "Water, then a window",
    fits: { exhaustion: 0.6, overwhelm: 0.4, meaning: 0.35, clarity: 0.2 },
    effort: 1,
    prior: 0.5,
    basis:
      "Changes posture, place and what the eyes are doing, in about two minutes. There is no strong trial behind this exact sequence. It is here because it is cheap and easy to say yes to.",
    first: "water",
    steps: {
      water: { kind: "do", say: "Get a glass of water. Don't drink it yet.", done: "Got it", smaller: "jaw" },
      window: { kind: "do", say: "Take it to a window or a door. Drink it while you look at the furthest thing out there.", done: "Finished it", to: "end" },
      jaw: { kind: "do", say: "Then unclench your jaw and drop your shoulders. Only that.", done: "Did it", to: "look" },
      look: { kind: "do", say: "Now look away from this screen for ten slow breaths.", done: "I'm back", to: "end" },
    },
  }),
  help({
    key: "close-the-day",
    title: "Close the day",
    fits: { exhaustion: 0.85, overwhelm: 0.5, clarity: 0.45 },
    hours: [21, 4],
    effort: 0,
    prior: 0.6,
    basis:
      "Unfinished things keep intruding until there is a specific plan for them (Masicampo and Baumeister, 2011). Here the plan is one line, handed back in the morning. Then the day gets an ending.",
    first: "keep",
    steps: {
      keep: {
        kind: "write",
        say: "What are you afraid of forgetting? I'll hold it until morning.",
        placeholder: "One line is enough",
        done: "Hold it for me",
        skip: "Nothing",
        hold: "morning",
      },
      dark: { kind: "do", say: "Turn one light off.", more: "Most things are easier to judge after sleep. They'll still be there.", done: "It's off", to: "end" },
    },
  }),
  help({
    key: "long-exhale",
    title: "Long breath out",
    fits: { overwhelm: 1, exhaustion: 0.25, clarity: 0.15, guilt: 0.1 },
    effort: 0,
    prior: 0.62,
    basis:
      "Two breaths in and one long breath out. In a randomised trial, five minutes a day of this lifted mood and slowed breathing more than the same time spent on mindfulness (Balban and colleagues, 2023). For some people attention on breathing makes things louder, so it checks and changes course.",
    first: "breath",
    steps: {
      breath: {
        kind: "breathe",
        say: "Breathe in. A second small sip of air. Then a long, slow breath out.",
        pattern: { in: 2.4, sip: 1, out: 6.2, rest: 0.6 },
        cycles: 5,
        smaller: "fog",
      },
      now: {
        kind: "choose",
        say: "And now?",
        choices: [
          { key: "lower", label: "A bit lower", to: "end", rating: "helped" },
          { key: "same", label: "About the same", to: "run:only-this-hour", rating: "no" },
          { key: "higher", label: "Louder", to: "outward", rating: "no" },
        ],
        unsure: { label: "Hard to say", to: "run:look-outward", rating: "a_little" },
      },
      outward: { kind: "tell", say: "That happens. For some people breathing turns the volume up. Let's look outward instead.", done: "Okay", to: "run:look-outward" },
      fog: { kind: "do", say: "Then just one breath out, slowly, as if you're fogging up a window.", done: "Did it", to: "now" },
    },
  }),
  help({
    key: "look-outward",
    title: "Look outward",
    fits: { overwhelm: 0.8, clarity: 0.3 },
    effort: 0,
    prior: 0.55,
    basis:
      "Grounding: attention is moved from the worry to the room. Widely used in clinics, with a thin direct evidence base. It costs nothing and is hard to get wrong.",
    first: "five",
    steps: {
      five: { kind: "do", say: "Find five things around you that are the same colour.", done: "Found them", smaller: "one" },
      sound: { kind: "do", say: "Now listen for the quietest sound you can hear.", done: "Got it" },
      floor: { kind: "do", say: "Press your feet into the floor for five seconds, then let go.", done: "Let go", to: "end" },
      one: { kind: "do", say: "One thing, then. Pick anything and look at its edges.", done: "Okay", to: "sound" },
    },
  }),
  help({
    key: "cold-water",
    title: "Cold water",
    fits: { overwhelm: 0.7, belief: 0.1 },
    effort: 1,
    prior: 0.5,
    basis:
      "A strong, harmless sensation gives the mind something real to notice. Borrowed from the skills taught for intense distress, in its mildest form.",
    first: "tap",
    steps: {
      tap: {
        kind: "wait",
        say: "Go to a tap and run cold water over your wrists.",
        more: "Twenty seconds. I'll count.",
        seconds: 20,
        done: "Done",
        smaller: "cool",
      },
      dry: { kind: "do", say: "Dry your hands slowly. There's no hurry in this part.", done: "Dry", to: "end" },
      cool: { kind: "do", say: "Then hold something cool against your face. A glass, a wall, the back of your phone.", done: "Okay", to: "end" },
    },
  }),
  help({
    key: "only-this-hour",
    title: "Only this hour",
    fits: { overwhelm: 0.75, decisions: 0.6, clarity: 0.4, exhaustion: 0.2 },
    effort: 1,
    prior: 0.58,
    basis:
      "Overload usually means holding everything at once. Emptying it out and then shrinking the time window leaves something small enough to act on.",
    first: "all",
    steps: {
      all: {
        kind: "write",
        say: "What's on you right now? Any order. Don't sort it.",
        placeholder: "Everything, badly spelled is fine",
        done: "That's all of it",
        skip: "Too much to list",
      },
      hour: {
        kind: "choose",
        say: "Does any of it have to happen in the next hour?",
        choices: [
          { key: "one", label: "Yes, one thing", to: "just" },
          { key: "none", label: "No", to: "off" },
          { key: "more", label: "More than one", to: "which" },
        ],
        unsure: { label: "I can't tell", to: "off" },
      },
      which: { kind: "do", say: "Take the one somebody is waiting for. If nobody is, take the shortest.", done: "Picked one" },
      just: { kind: "do", say: "For the next hour, that's the whole list. Do the first two minutes of it.", done: "Started", smaller: "place", to: "end" },
      off: { kind: "do", say: "Then you're off duty for an hour. Do one thing that isn't on any list.", done: "Okay", to: "end" },
      place: { kind: "do", say: "Then only put it in front of you, ready.", done: "It's there", to: "end" },
    },
  }),
];
