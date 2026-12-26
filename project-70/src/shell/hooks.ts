import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Dictation } from "./host";

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (on) => {
      const m = matchMedia(query);
      m.addEventListener("change", on);
      return () => m.removeEventListener("change", on);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

/** Keep the screen lit while someone breathes or waits with the phone in front of them. */
export function useAwake(on: boolean): void {
  useEffect(() => {
    // Inside some frames it isn't allowed, and asking anyway only fills the console.
    const policy = (document as Document & { featurePolicy?: { allowsFeature(name: string): boolean } }).featurePolicy;
    if (!on || !navigator.wakeLock || policy?.allowsFeature("screen-wake-lock") === false) return;
    let lock: WakeLockSentinel | undefined;
    let over = false;
    navigator.wakeLock.request("screen").then(
      (l) => (over ? void l.release() : void (lock = l)),
      () => {},
    );
    return () => {
      over = true;
      void lock?.release();
    };
  }, [on]);
}

/**
 * Has anything been touched yet? The first screen keeps the browser's own
 * focus. After that, new words get it, so a screen reader reads them and Tab
 * continues from the right place.
 */
let touched = false;
if (typeof window !== "undefined") {
  const touch = () => (touched = true);
  addEventListener("keydown", touch, { once: true, capture: true });
  addEventListener("pointerdown", touch, { once: true, capture: true });
}

export function useArrival<T extends HTMLElement>(id: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (touched) ref.current?.focus({ preventScroll: true });
  }, [id]);
  return ref;
}

export function say(text: string): void {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.rate = 0.94;
  speechSynthesis.speak(words);
}
export const hush = () => typeof speechSynthesis !== "undefined" && speechSynthesis.cancel();

export function useDictation(source: Dictation | null | undefined, onText: (text: string) => void) {
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState<string>();
  const session = useRef<{ stop(): void } | null>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      session.current?.stop();
    };
  }, []);
  if (!source) return null;
  return {
    on,
    problem,
    note: source.note,
    async toggle() {
      if (on) return session.current?.stop();
      setProblem(undefined);
      setOn(true);
      try {
        session.current = await source.start(
          (text) => live.current && onText(text),
          (p) => {
            session.current = null;
            if (!live.current) return;
            setOn(false);
            setProblem(p);
          },
        );
      } catch {
        setOn(false);
        setProblem("The microphone isn't available. Typing works.");
      }
    },
  };
}
