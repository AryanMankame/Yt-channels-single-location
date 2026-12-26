import { ask } from "./make";

/**
 * One tap that saves guessing. At most one of these stands between a way in
 * and the first thing to do.
 */
export const QUESTIONS = [
  ask({
    key: "ask-what",
    title: "What is it?",
    first: "q",
    steps: {
      q: {
        kind: "choose",
        say: "What is it?",
        to: "pick",
        choices: [
          { key: "movement", label: "Moving my body", domain: "movement" },
          { key: "work", label: "Work or study", domain: "work" },
          { key: "chore", label: "A chore or admin", domain: "chore" },
          { key: "people", label: "Reaching out to someone", domain: "people", evidence: { avoidance: 1.5 } },
        ],
        unsure: { label: "Something else" },
      },
    },
  }),
  ask({
    key: "ask-circling",
    title: "What is it circling around?",
    first: "q",
    steps: {
      q: {
        kind: "choose",
        say: "What is it circling around?",
        to: "pick",
        choices: [
          { key: "decision", label: "A decision", evidence: { decisions: 6, overwhelm: 0.5 } },
          { key: "might", label: "Something that might happen", evidence: { clarity: 4, decisions: 0.5 } },
          { key: "happened", label: "Something that already happened", evidence: { guilt: 25, belief: 2, decisions: 0.3 } },
          { key: "everything", label: "Everything at once", evidence: { overwhelm: 5, decisions: 0.7 } },
        ],
        unsure: { label: "I can't tell", evidence: { clarity: 1.5 } },
      },
    },
  }),
  ask({
    key: "ask-food",
    title: "Where are you with food?",
    first: "q",
    steps: {
      q: {
        kind: "choose",
        say: "Where are you with food right now?",
        choices: [
          { key: "before", label: "About to eat, not sure I'm hungry", domain: "eating", to: "run:before-eating" },
          { key: "during", label: "In the middle of it", domain: "eating", to: "run:mid-meal" },
          { key: "after", label: "I've eaten more than I wanted", domain: "eating", to: "run:after-eating", evidence: { guilt: 3 } },
          { key: "what", label: "I can't decide what to eat", domain: "eating", to: "run:good-enough-meal", evidence: { decisions: 3 } },
        ],
        unsure: { label: "Something else about food", domain: "eating", to: "pick" },
      },
    },
  }),
  ask({
    key: "ask-guilt",
    title: "About what?",
    first: "q",
    steps: {
      q: {
        kind: "choose",
        say: "About what?",
        choices: [
          { key: "ate", label: "Something I ate", domain: "eating", to: "run:after-eating" },
          { key: "did", label: "Something I did", domain: "people", to: "pick", evidence: { guilt: 1.5 } },
          { key: "didnt", label: "Something I didn't do", to: "run:missed-it" },
        ],
        unsure: { label: "Just guilty in general", to: "pick", evidence: { belief: 2 } },
      },
    },
  }),
  ask({
    key: "ask-loudest",
    title: "Which is loudest?",
    first: "q",
    steps: {
      q: {
        kind: "choose",
        say: "That's fine. Which is loudest right now?",
        to: "pick",
        choices: [
          { key: "body", label: "My body", evidence: { exhaustion: 6 } },
          { key: "head", label: "My head", evidence: { clarity: 4 } },
          { key: "feeling", label: "A feeling", evidence: { overwhelm: 5 } },
          { key: "flat", label: "Nothing. Just flat", evidence: { meaning: 40, exhaustion: 1.5, overwhelm: 0.4 } },
        ],
        unsure: { label: "I don't know", to: "run:arrive" },
      },
    },
  }),
  ask({
    key: "ask-flat",
    title: "Which is closest?",
    first: "q",
    steps: {
      q: {
        kind: "choose",
        say: "Which is closest?",
        to: "pick",
        choices: [
          { key: "tired", label: "I'm tired", evidence: { exhaustion: 6 } },
          { key: "point", label: "I can't see the point", evidence: { meaning: 5 } },
          { key: "going", label: "I can't get going", evidence: { initiation: 6 } },
          { key: "avoid", label: "There's a thing I don't want to do", evidence: { avoidance: 9 } },
        ],
        unsure: { label: "None of these", evidence: { meaning: 1.5 } },
      },
    },
  }),
  ask({
    key: "ask-in-the-way",
    title: "What's in the way?",
    first: "q",
    steps: {
      q: {
        kind: "choose",
        say: "What's in the way?",
        to: "pick",
        choices: [
          { key: "tired", label: "I'm worn out", evidence: { exhaustion: 8, initiation: 0.6 } },
          { key: "dread", label: "I'm dreading it", evidence: { avoidance: 7, initiation: 0.6 } },
          { key: "many", label: "Too many things at once", evidence: { decisions: 6, overwhelm: 3 } },
          { key: "worth", label: "It doesn't feel worth it", evidence: { meaning: 8 } },
        ],
        unsure: { label: "I don't know", evidence: { overwhelm: 1.4, exhaustion: 1.4 } },
      },
    },
  }),
  ask({
    key: "talk",
    title: "Thinking it through",
    first: "say",
    steps: {
      say: {
        kind: "write",
        say: "What's on your mind? One line is plenty.",
        placeholder: "It can be messy",
        done: "Go on",
        skip: "I can't put it into words",
        skipTo: "run:arrive",
        ask: true,
        to: "kind",
      },
      // Only reached when there is no coach to read the words.
      kind: {
        kind: "choose",
        say: "Is it more of a decision, a worry or a task?",
        to: "pick",
        choices: [
          { key: "decision", label: "A decision", evidence: { decisions: 8 } },
          { key: "worry", label: "A worry", evidence: { clarity: 3, overwhelm: 3, decisions: 0.4 } },
          { key: "task", label: "A task", domain: "work", evidence: { initiation: 30, avoidance: 8 } },
          { key: "me", label: "Something about me", evidence: { belief: 8, decisions: 0.4 } },
        ],
        unsure: { label: "I can't tell", evidence: { clarity: 2 } },
      },
    },
  }),
];
