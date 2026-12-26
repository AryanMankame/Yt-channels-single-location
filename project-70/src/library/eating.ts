import { help } from "./make";

/**
 * Food. Nothing here counts, forbids, or asks for anything to be made up later:
 * restriction after overeating is what tends to bring the next one on
 * (Polivy and Herman). The aim is to notice, and to get back to normal quickly.
 */
export const EATING = [
  help({
    key: "before-eating",
    title: "Hungry, or something else",
    domains: ["eating"],
    fits: { decisions: 0.4, overwhelm: 0.4, exhaustion: 0.3, clarity: 0.4 },
    effort: 0,
    prior: 0.56,
    basis:
      "Tells hunger from boredom, stress and habit, with eating always allowed. Attention is the part with evidence: people eat more, then and later, when they eat distracted (Robinson and colleagues, 2013).",
    first: "last",
    steps: {
      last: {
        kind: "choose",
        say: "When did you last eat a proper meal?",
        choices: [
          { key: "recent", label: "In the last two hours", to: "around" },
          { key: "some", label: "Three or four hours ago", to: "eat" },
          { key: "long", label: "Longer than that", to: "eat" },
        ],
        unsure: { label: "I don't remember", to: "eat" },
      },
      eat: { kind: "do", say: "Then you're probably hungry. Put a proper meal on a plate and sit down with it.", done: "Sitting down", to: "bites" },
      around: {
        kind: "choose",
        say: "What's around it?",
        choices: [
          { key: "bored", label: "Bored", to: "bored" },
          { key: "stressed", label: "Stressed, or low", to: "stressed" },
          { key: "there", label: "It's just there", to: "there" },
          { key: "hungry", label: "Actually hungry", to: "plate" },
        ],
      },
      bored: { kind: "wait", say: "Do something with your hands for five minutes. You can still have it after.", seconds: 300, done: "That's five", to: "decide" },
      stressed: {
        kind: "breathe",
        say: "A few long breaths out first. The food stays an option.",
        pattern: { in: 2.4, sip: 1, out: 6.2, rest: 0.6 },
        cycles: 3,
        smaller: "plate",
        to: "decide",
      },
      there: { kind: "do", say: "Put it out of sight for ten minutes. If you still want it, have it on a plate.", done: "It's away", to: "end" },
      decide: {
        kind: "choose",
        say: "Do you still want it? Either answer is fine.",
        choices: [
          { key: "yes", label: "Yes", to: "plate" },
          { key: "no", label: "Not really", to: "end", rating: "helped" },
        ],
      },
      plate: { kind: "do", say: "Then have it. On a plate, sitting down.", done: "Sitting down", to: "bites" },
      bites: { kind: "do", say: "First three bites with nothing else going on. After that, carry on however you like.", done: "Okay", to: "end" },
    },
  }),
  help({
    key: "mid-meal",
    title: "The halfway pause",
    domains: ["eating"],
    fits: { overwhelm: 0.4, decisions: 0.3, clarity: 0.3 },
    effort: 0,
    prior: 0.56,
    basis: "Fullness is felt late, and screens hide it. One pause gives the signal a chance to arrive while there is still a choice.",
    first: "down",
    steps: {
      down: { kind: "do", say: "Put the food down for one breath.", done: "It's down", smaller: "mute" },
      where: {
        kind: "choose",
        say: "Where is your stomach right now?",
        choices: [
          { key: "hungry", label: "Still hungry", to: "on" },
          { key: "comfortable", label: "Getting comfortable", to: "less" },
          { key: "full", label: "Already full", to: "stop" },
        ],
        unsure: { label: "I can't tell", to: "wait" },
      },
      on: { kind: "tell", say: "Then keep eating. Slowly, and ask again in a few minutes.", done: "Okay", to: "end" },
      less: { kind: "do", say: "Take a bit less than you were about to. You can always go back.", done: "Okay", to: "end" },
      stop: { kind: "do", say: "Then you can stop here. Put the rest away for later.", done: "It's away", smaller: "reach", to: "end" },
      wait: { kind: "wait", say: "Fullness arrives late. Push the plate back and give it five minutes.", seconds: 300, done: "That's five", smaller: "less", to: "where2" },
      where2: {
        kind: "choose",
        say: "And now?",
        choices: [
          { key: "hungry", label: "Still hungry", to: "on" },
          { key: "full", label: "That's enough", to: "stop" },
        ],
      },
      mute: { kind: "do", say: "Then turn the sound off for the next few bites.", done: "It's off", to: "where" },
      reach: { kind: "do", say: "Then just move it out of reach and sit for two minutes.", done: "Moved it", to: "end" },
    },
  }),
  help({
    key: "after-eating",
    title: "The next meal is normal",
    domains: ["eating"],
    fits: { guilt: 1, belief: 0.2 },
    effort: 0,
    prior: 0.64,
    basis:
      "The trouble after overeating is often the reaction to it: guilt, then skipping, then the next one (what Marlatt and Gordon called the abstinence violation effect; findings for food are mixed). Treating it as over, and eating normally at the normal time, leaves nothing to react to.",
    first: "over",
    steps: {
      over: { kind: "tell", say: "You ate more than you wanted to. It's over, and nothing has to be paid back.", done: "Okay" },
      next: { kind: "tell", say: "The next meal is a normal one, at the normal time. No skipping it.", done: "A normal meal" },
      before: {
        kind: "choose",
        say: "What was going on just before?",
        more: "Only because it's useful to know.",
        choices: [
          { key: "tired", label: "Tired", to: "tired" },
          { key: "stressed", label: "Stressed, or low", to: "stressed" },
          { key: "watching", label: "Watching something", to: "watching" },
          { key: "good", label: "It was just really good", to: "good" },
        ],
        unsure: { label: "I don't know", to: "room" },
      },
      tired: { kind: "tell", say: "Tired and hungry feel very alike. An early night may do more than trying harder.", done: "Noted", to: "room" },
      stressed: { kind: "tell", say: "Then the food was doing a job. Next time something else can share it. A call, a walk, ten quiet minutes.", done: "Noted", to: "room" },
      watching: { kind: "tell", say: "Then you didn't decide to eat that much. The episode did. A plate instead of the packet usually fixes it.", done: "Noted", to: "room" },
      good: { kind: "tell", say: "Then you enjoyed it. That's allowed.", done: "Okay", to: "room" },
      room: { kind: "do", say: "Now go into a different room. It helps the meal be over.", done: "Moved", smaller: "clear", to: "end" },
      clear: { kind: "do", say: "Then just move the plate away.", done: "Moved it", to: "end" },
    },
  }),
  help({
    key: "good-enough-meal",
    title: "Good enough to eat",
    domains: ["eating"],
    fits: { decisions: 1, exhaustion: 0.5 },
    effort: 1,
    prior: 0.6,
    basis: "Deciding is the tiring part, not eating. This makes the decision and leaves one small thing to notice.",
    first: "house",
    steps: {
      house: {
        kind: "choose",
        say: "What's already in the house?",
        choices: [
          { key: "left", label: "Something left over", to: "left" },
          { key: "basics", label: "Eggs, rice, bread, dal", to: "basics" },
          { key: "little", label: "Not much", to: "order" },
        ],
        unsure: { label: "I was going to order", to: "order" },
      },
      left: { kind: "do", say: "Eat that. Warm it up and put it on a plate.", done: "On a plate", to: "screen" },
      basics: { kind: "do", say: "That's a meal. Make the plainest version of it.", done: "Made it", smaller: "order", to: "screen" },
      order: { kind: "do", say: "Order one ordinary meal. The first thing that sounds fine, then close the menu.", done: "Ordered", to: "screen" },
      screen: { kind: "do", say: "Keep the screen off until you're halfway through.", done: "Okay", smaller: "look", to: "end" },
      look: { kind: "do", say: "Then look up from it every few bites.", done: "Okay", to: "end" },
    },
  }),
];
