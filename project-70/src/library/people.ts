import { help } from "./make";

/** For anything that is easier with someone else in it, which is most things. */
export const PEOPLE = [
  help({
    key: "one-line",
    title: "Just the first line",
    domains: ["people"],
    fits: { initiation: 1, avoidance: 0.85, decisions: 0.3 },
    effort: 1,
    prior: 0.6,
    basis:
      "People reliably underestimate how much others like hearing from them (Liu and colleagues, 2022). The first line is the hard part, so it's the only one asked for.",
    first: "write",
    steps: {
      write: { kind: "do", say: "Open the chat and write the first line. Hello counts.", done: "Written", smaller: "open" },
      send: { kind: "do", say: "Send it as it is. You can say the rest later.", done: "Sent", smaller: "leave", to: "end" },
      open: { kind: "do", say: "Then only open the chat and read the last few messages.", done: "Read them", to: "reply" },
      reply: { kind: "do", say: "Answer one of them, however late it is.", done: "Answered", smaller: "leave", to: "end" },
      leave: { kind: "do", say: "Then leave it there, unsent. Come back to it after your next meal.", done: "It's there", to: "end" },
    },
  }),
  help({
    key: "one-person",
    title: "One line to one person",
    fits: { meaning: 0.5, overwhelm: 0.3, comparison: 0.3, guilt: 0.2, clarity: 0.15, exhaustion: 0.1 },
    domains: ["people", "general", "work"],
    hours: [7, 23],
    effort: 1,
    prior: 0.58,
    basis:
      "Company is often what a bad day is missing, and people reliably underestimate how much others like hearing from them (Liu and colleagues, 2022). It doesn't have to be a conversation about how you are.",
    first: "who",
    steps: {
      who: { kind: "do", say: "Who's easy to be around? Think of one person.", done: "Got someone", smaller: "anyone" },
      line: { kind: "do", say: "Send them one line. It doesn't have to be about this.", more: "A photo or a joke is enough.", done: "Sent", smaller: "draft", to: "end" },
      anyone: { kind: "do", say: "Then someone you'd be glad to hear from, however long it's been.", done: "Got someone", to: "line" },
      draft: { kind: "do", say: "Then write it and leave it unsent for now.", done: "Written", to: "end" },
    },
  }),
];
