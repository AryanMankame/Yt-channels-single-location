import type { Ask, Help } from "@/engine/types";

/**
 * How to write a script
 *  - `say` is one instruction or one question, short enough to take in at a glance.
 *  - Steps run in the order they are written unless `to` says otherwise.
 *  - The last step leads to "end", which asks whether it helped.
 *  - Anything that asks for effort has a `smaller`: what to offer on "I can't".
 *  - Plain words. No slogans, no exclamation marks, no praise that wasn't earned,
 *    no diagnosis, nothing that treats food as a debt.
 * tests/unit/library.test.ts checks all of this.
 */
export const help = (script: Omit<Help, "kind">): Help => ({ kind: "help", ...script });
export const ask = (script: Omit<Ask, "kind">): Ask => ({ kind: "ask", ...script });
