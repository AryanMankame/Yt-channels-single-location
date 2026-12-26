import type { CoachTurn } from "@/engine";
import type { Brief } from "./brief";
import { guardTurn } from "./guard";

/** Anything that can produce a turn. Swapping the model or the vendor means writing one of these. */
export interface CoachProvider {
  readonly name: string;
  /** Can it be used right now? Asked once, at start-up, never while someone is waiting. */
  ready(): Promise<boolean>;
  /** The raw answer. It is checked by `askCoach`, so it can be anything. */
  turn(brief: Brief, signal: AbortSignal): Promise<unknown>;
}

/** How long a person is asked to breathe before the library steps in. */
export const PATIENCE = 14_000;

/** Never throws and never hangs. No answer is an answer: the library continues. */
export async function askCoach(provider: CoachProvider, brief: Brief, outer?: AbortSignal, patience = PATIENCE): Promise<CoachTurn | null> {
  const gone = new AbortController();
  const stop = () => gone.abort();
  outer?.addEventListener("abort", stop, { once: true });
  if (outer?.aborted) stop();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), patience);
    gone.signal.addEventListener("abort", () => resolve(null), { once: true });
  });
  try {
    if (gone.signal.aborted) return null;
    const raw = await Promise.race([provider.turn(brief, gone.signal), late]);
    return raw === null ? null : guardTurn(raw, brief);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    stop();
    outer?.removeEventListener("abort", stop);
  }
}
