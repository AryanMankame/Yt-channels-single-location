import { help } from "./make";

/** For a head that won't stop: worries, choices and heavy thoughts. */
export const THINKING = [
  help({
    key: "facts-and-forecast",
    title: "Facts and forecast",
    fits: { clarity: 1, overwhelm: 0.25, belief: 0.35 },
    effort: 1,
    prior: 0.6,
    basis:
      "Separates what has happened from what is being imagined, then treats each differently: problems get an action, forecasts get a fair check. A standard tool in cognitive therapy.",
    first: "thought",
    steps: {
      thought: {
        kind: "write",
        say: "What's the thought that keeps coming back?",
        placeholder: "What if...",
        done: "That's it",
        skip: "I'd rather not write it",
      },
      which: {
        kind: "choose",
        say: "Has it happened, or might it happen?",
        choices: [
          { key: "has", label: "It has happened", to: "able" },
          { key: "might", label: "It might happen", to: "odds" },
          { key: "both", label: "Some of each", to: "plain" },
        ],
      },
      plain: { kind: "do", say: "Take only the part that has happened. Say it out loud in one plain sentence.", done: "Said it", more: "That's the problem. The rest is forecast.", to: "able" },
      able: {
        kind: "choose",
        say: "Can you do anything about it in the next hour?",
        choices: [
          { key: "yes", label: "Yes", to: "part" },
          { key: "no", label: "No", to: "later" },
        ],
        unsure: { label: "Not sure", to: "later" },
      },
      part: { kind: "do", say: "Do the smallest part of it now. Stop there.", done: "Did it", smaller: "later", to: "end" },
      later: { kind: "tell", say: "Then it isn't this hour's work. Let's put it somewhere it can't get lost.", done: "Okay", to: "run:set-it-down" },
      odds: {
        kind: "choose",
        say: "Think of last month's worries. How many went the way you pictured?",
        choices: [
          { key: "few", label: "Hardly any", to: "few" },
          { key: "half", label: "About half", to: "half" },
          { key: "most", label: "Most of them", to: "most" },
        ],
        unsure: { label: "I don't remember them", to: "few" },
      },
      few: { kind: "tell", say: "Then give this one the same odds.", done: "Fair", to: "want" },
      half: { kind: "write", say: "Then you've been watching one side of a coin. What's on the other side?", placeholder: "It could also go...", done: "That's the other side", skip: "I can picture it", to: "want" },
      most: { kind: "write", say: "Then take it seriously. What would make it smaller if it did happen?", placeholder: "One thing", done: "That", skip: "I don't know yet", to: "want" },
      want: {
        kind: "choose",
        say: "What do you want to do with it now?",
        choices: [
          { key: "down", label: "Put it down for a while", to: "run:set-it-down" },
          { key: "act", label: "Do one small thing about it", to: "part" },
          { key: "nothing", label: "Nothing. It's smaller now", to: "end", rating: "helped" },
        ],
      },
    },
  }),
  help({
    key: "set-it-down",
    title: "Set it down",
    fits: { clarity: 0.75, overwhelm: 0.5, guilt: 0.3, comparison: 0.2 },
    effort: 0,
    prior: 0.62,
    basis:
      "Giving a worry an appointment works better than ordering it to stop. Postponing worry to a set time reduces how often and how long people worry (Borkovec and colleagues, 1983; seven trials pooled by Dippel and colleagues, 2024). It may do less for severe, constant worry.",
    first: "what",
    steps: {
      what: {
        kind: "write",
        say: "Put it here. I'll hold it, and bring it back when you say.",
        placeholder: "The thing that's circling",
        done: "That's it",
        skip: "It has no words",
        hold: true,
      },
      when: {
        kind: "choose",
        say: "When should it come back?",
        choices: [
          { key: "evening", label: "This evening", returns: "evening", hours: [5, 17] },
          { key: "morning", label: "Tomorrow morning", returns: "morning" },
          { key: "three", label: "In three days", returns: "three_days" },
          { key: "never", label: "It doesn't need to", returns: "never" },
        ],
      },
      gone: { kind: "tell", say: "It's out on the water. If it turns up early, tell it that it has an appointment.", done: "Okay", to: "end" },
    },
  }),
  help({
    key: "say-it-to-someone",
    title: "Someone else's problem",
    fits: { belief: 0.6, guilt: 0.65, clarity: 0.35, comparison: 0.35 },
    effort: 1,
    prior: 0.58,
    basis:
      "People reason more wisely about a friend's problem than their own, and stepping back closes the gap (Grossmann and Kross, 2014). Distance also takes the edge off the feeling (Ayduk and Kross, 2010).",
    first: "picture",
    steps: {
      picture: { kind: "do", say: "Picture someone you like, with exactly this problem, sitting across from you.", done: "Got them", smaller: "young" },
      tell: { kind: "write", say: "What would you tell them?", placeholder: "One line", done: "That", skip: "I'd just listen" },
      gap: {
        kind: "choose",
        say: "Is that different from what you've been telling yourself?",
        choices: [
          { key: "very", label: "Very", to: "use" },
          { key: "bit", label: "A bit", to: "use" },
          { key: "no", label: "Not really", to: "fair" },
        ],
      },
      use: { kind: "do", say: "They got the fairer version. Use that one for the next hour.", done: "I'll try it", to: "end" },
      fair: { kind: "tell", say: "Then you're being fair already. It may just be a hard day.", done: "Okay", to: "end" },
      young: { kind: "do", say: "Then picture yourself at ten years old, with the same look on your face.", done: "Okay", to: "tell" },
    },
  }),
  help({
    key: "two-way-door",
    title: "Can it be undone?",
    fits: { decisions: 1, clarity: 0.35, overwhelm: 0.15 },
    effort: 0,
    prior: 0.62,
    basis: "Most choices can be reversed and don't deserve hours. The few that can't usually need one missing fact, not more thinking.",
    first: "undo",
    steps: {
      undo: {
        kind: "choose",
        say: "If you choose wrong, can you undo it within a week?",
        choices: [
          { key: "yes", label: "Yes", to: "take" },
          { key: "mostly", label: "Mostly", to: "take" },
          { key: "no", label: "No", to: "today" },
        ],
        unsure: { label: "Not sure", to: "today" },
      },
      take: { kind: "do", say: "Then it doesn't need this much of you. Take the one you can start first.", done: "Taken", smaller: "coin" },
      start: { kind: "do", say: "Do the first minute of it now, before it opens up again.", done: "Started", to: "end" },
      today: {
        kind: "choose",
        say: "Does it have to be decided today?",
        choices: [
          { key: "no", label: "No", to: "fact" },
          { key: "yes", label: "Yes", to: "run:coin-toss" },
        ],
      },
      fact: { kind: "write", say: "Then today's job is one fact, not the decision. What don't you know yet?", placeholder: "One question", done: "That's the one", skip: "I know what it is", to: "find" },
      find: { kind: "do", say: "Find out only that. The decision can wait for it.", done: "On it", to: "end" },
      coin: { kind: "tell", say: "Then let's use a coin. Not to obey it. To hear what you hope it says.", done: "Go on", to: "run:coin-toss" },
    },
  }),
  help({
    key: "coin-toss",
    title: "Toss a coin",
    fits: { decisions: 0.85, clarity: 0.2 },
    effort: 0,
    prior: 0.58,
    basis: "The coin doesn't decide. The half second of relief or disappointment tells you what you already preferred.",
    first: "sides",
    steps: {
      sides: { kind: "do", say: "First option is heads. Second is tails.", done: "Toss it" },
      result: {
        kind: "choose",
        say: "It's {coin|heads}. Before you think: what did you feel?",
        choices: [
          { key: "relief", label: "Relief", to: "with" },
          { key: "sink", label: "Disappointment", to: "against" },
          { key: "nothing", label: "Nothing much", to: "either" },
        ],
      },
      with: { kind: "do", say: "Then go with the coin. You knew.", done: "Going with it", to: "end" },
      against: { kind: "do", say: "Then it's the other one. You knew.", done: "Going with the other", to: "end" },
      either: { kind: "do", say: "Then they're close enough. Take what the coin said and stop choosing.", done: "Fine", to: "end" },
    },
  }),
  help({
    key: "on-trial",
    title: "The thought on trial",
    fits: { belief: 1, comparison: 0.3, guilt: 0.25 },
    effort: 1,
    prior: 0.56,
    basis:
      "Checking a belief against evidence on both sides, then stating the accurate version. The core move of cognitive therapy, without pretending the answer is always comforting.",
    first: "which",
    steps: {
      which: {
        kind: "choose",
        say: "Which one is it closest to?",
        choices: [
          { key: "behind", label: "I'm falling behind", evidence: { comparison: 1.5 } },
          { key: "enough", label: "I'm not good enough" },
          { key: "exceptional", label: "It has to be exceptional" },
          { key: "late", label: "It's too late for me" },
        ],
        unsure: { label: "Something else", to: "own" },
      },
      for: {
        kind: "write",
        say: "Give me one fact for it. Something a camera could record.",
        placeholder: "A fact, not a feeling",
        done: "That's one",
        skip: "I haven't got one",
        to: "against",
      },
      against: { kind: "write", say: "Now one fact that doesn't fit it.", placeholder: "Any size", done: "That's one", skip: "Can't think of one" },
      verdict: {
        kind: "choose",
        say: "So is it true, partly true, or just loud?",
        choices: [
          { key: "true", label: "True", to: "asks" },
          { key: "partly", label: "Partly", to: "accurate" },
          { key: "loud", label: "Just loud", to: "loud" },
        ],
      },
      asks: { kind: "write", say: "Then it's information. What's the next small thing it asks for?", placeholder: "One thing", done: "That", skip: "Nothing today", to: "end" },
      accurate: { kind: "do", say: "Say the accurate version out loud. It's usually longer and less dramatic.", done: "Said it", to: "end" },
      loud: { kind: "do", say: "Then let it be loud, and carry on with something small.", done: "Okay", to: "end" },
      own: { kind: "write", say: "What does it say, in its own words?", placeholder: "I'm...", done: "That's it", skip: "Hard to put", to: "for" },
    },
  }),
  help({
    key: "thought-voice",
    title: "Give it a voice",
    fits: { belief: 0.7, guilt: 0.35, clarity: 0.3, comparison: 0.25 },
    effort: 0,
    prior: 0.52,
    basis:
      "Hears a thought as words rather than as the truth. A close relative of this made harsh thoughts less believable and less painful in a small study (cognitive defusion, Masuda and colleagues, 2004). It feels silly. That's part of it.",
    first: "having",
    steps: {
      having: { kind: "do", say: "Say the thought again, but start with: I'm having the thought that...", done: "Said it" },
      voice: { kind: "do", say: "Now say it like a commentator in the last over.", done: "Done", smaller: "slow" },
      grip: {
        kind: "choose",
        say: "How's its grip?",
        choices: [
          { key: "less", label: "Looser", to: "end", rating: "helped" },
          { key: "same", label: "The same", to: "end" },
          { key: "more", label: "Tighter", to: "run:say-it-to-someone", rating: "no" },
        ],
      },
      slow: { kind: "do", say: "Then say it very slowly, one word per breath.", done: "Done", to: "grip" },
    },
  }),
];
