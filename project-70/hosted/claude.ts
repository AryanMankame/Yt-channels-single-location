import type { CoachProvider } from "@/coach/provider";
import { artifactRemote, type PageDb } from "@/data/artifact";
import type { Dictation, Host } from "@/shell/host";

/** The parts of Claude's page runtime used here. Each may be missing, and each says so by being null. */
interface Parts {
  db: PageDb;
  user: { id(): Promise<string | null> };
  sample: { json(input: { role: "user" | "assistant"; content: string }[], options: { modelTier?: "default" | "quick"; cache: false; signal?: AbortSignal }): Promise<unknown> };
  downloads: { save(file: { filename: string; data: string }): Promise<unknown> };
  dictation: {
    start(): Promise<void>;
    stop(): Promise<void>;
    onPartial(on: (e: { text: string }) => void): () => void;
    onFinal(on: (e: { text: string }) => void): () => void;
    onState(on: (e: { state: string; reason?: string }) => void): () => void;
  };
}
declare global {
  interface Window {
    claude?: { use<K extends keyof Parts>(name: K): Promise<Parts[K] | null> };
  }
}

const part = <K extends keyof Parts>(name: K): Promise<Parts[K] | null> => window.claude?.use(name).catch(() => null) ?? Promise.resolve(null);

/**
 * The app as a private page inside Claude: its database for the second copy,
 * the reader's own Claude account for the coach. Nothing here is waited for.
 * The app opens at once and these arrive when they arrive.
 */
export function claudeHost(): Host {
  let db: PageDb | null = null;
  const storage = Promise.all([part("db"), part("user").then((u) => u?.id() ?? null)]);
  return {
    kind: "claude",
    coach: coach(part("sample")),
    account: {
      place: "the private storage of this page",
      watch(on) {
        let live = true;
        void storage.then(([found, id]) => {
          db = found;
          if (live) on(found && id ? { id, label: "your Claude account" } : null);
        });
        return () => void (live = false);
      },
      remote: (who) => artifactRemote(db!, who.id),
    },
    dictation: part("dictation").then((d) => d && dictation(d)),
    async saveFile(filename, data) {
      const downloads = await part("downloads");
      if (!downloads) throw new Error("no downloads here");
      await downloads.save({ filename, data });
    },
  };
}

function coach(sample: Promise<Parts["sample"] | null>): CoachProvider {
  return {
    name: "claude-page",
    note: "It runs on your own Claude account.",
    // Slower than our own server, because the first words can take a while here.
    patience: 28_000,
    ready: async () => (await sample) !== null,
    /** The first call makes Claude ask for permission. Better now than in a hard moment. */
    async ask() {
      try {
        await (await sample)!.json([{ role: "user", content: 'Reply with only this JSON: {"ok":true}' }], { modelTier: "quick", cache: false });
        return true;
      } catch {
        return false;
      }
    },
    async turn(brief, signal) {
      const claude = await sample;
      if (!claude) throw new Error("no Claude here");
      const { message, SHAPE, SYSTEM } = await import("@/coach/prompt");
      return claude.json(
        [
          { role: "user", content: `${SYSTEM}\n\n${SHAPE}` },
          { role: "user", content: message(brief) },
        ],
        { modelTier: "default", cache: false, signal },
      );
    },
  };
}

function dictation(d: Parts["dictation"]): Dictation {
  return {
    note: "Claude turns it into text.",
    async start(onText, onEnd) {
      let said = "";
      const tell = (more: string, final: boolean) => onText((said + more).trim(), final);
      const offs = [
        d.onPartial(({ text }) => text && tell(` ${text}`, false)),
        d.onFinal(({ text }) => {
          said += text;
          tell("", true);
        }),
        d.onState(({ state, reason }) => {
          if (state !== "idle") return;
          for (const off of offs) off();
          onEnd(reason && !["stopped", "viewer_stopped", "hidden", "time_limit", "dismissed"].includes(reason) ? "I couldn't hear that. Typing works." : undefined);
        }),
      ];
      try {
        // Straight from the tap: nothing may be waited for before this call.
        await d.start();
      } catch (e) {
        for (const off of offs) off();
        throw e;
      }
      return { stop: () => void d.stop() };
    },
  };
}
