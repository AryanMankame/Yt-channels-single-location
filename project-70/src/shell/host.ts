import type { CoachProvider } from "@/coach/provider";
import type { Remote } from "@/data/types";

/**
 * What the app needs from wherever it is running. There are two hosts: the
 * Next.js app (src/shell/web.ts) and a private page inside Claude (hosted/).
 * Everything above this line of the code is the same in both.
 */
export interface Host {
  kind: "web" | "claude";
  /** null: this build has no coach. Otherwise it still has to say it is ready. */
  coach: CoachProvider | null;
  /** null: nothing leaves this device. */
  account: Account | null;
  /** A promise, because some hosts need a moment to say whether they have it. */
  dictation: Promise<Dictation | null>;
  saveFile(name: string, text: string): Promise<void>;
}

export interface Who {
  id: string;
  label: string;
}

/** Somewhere a second copy can live, and who it belongs to. */
export interface Account {
  /** "your Supabase project", used inside sentences. */
  place: string;
  /** Tells the app who is signed in now, and whenever that changes. */
  watch(on: (who: Who | null) => void): () => void;
  remote(who: Who): Remote;
  /** Missing when the host already knows who this is. */
  signIn?: { send(email: string): Promise<void>; confirm(email: string, code: string): Promise<void>; out(): Promise<void> };
}

/** Speech to text. `stop` keeps what was heard; the text arrives through `onText`. */
export interface Dictation {
  /** Said once, next to the button, so nobody is surprised where their voice goes. */
  note: string;
  start(onText: (text: string, final: boolean) => void, onEnd: (problem?: string) => void): Promise<{ stop(): void }>;
}
