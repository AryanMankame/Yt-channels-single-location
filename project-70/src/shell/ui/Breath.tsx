import { useEffect, useRef, useState } from "react";
import { type BreathPattern, breathAt, type BreathPhase } from "@/lib/breath";
import { useWorld } from "@/world/state";
import { useAwake } from "../hooks";

const WORD: Record<BreathPhase, string> = { in: "In", sip: "A little more", hold: "Hold", out: "Slowly out", rest: "Rest", done: "" };
/** A moment to read the words before the first breath. */
const SETTLE = 1400;

/**
 * Paces a breath in three ways at once: a word, a ring of light on the water,
 * and a drawn ring when the water isn't there. One clock drives all of them.
 */
export function Breath({ pattern, cycles, onDone, count = true }: { pattern: BreathPattern; cycles: number; onDone?: () => void; count?: boolean }) {
  const [now, setNow] = useState<{ phase: BreathPhase; breath: number } | null>(null);
  const ring = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useAwake(true);

  useEffect(() => {
    const startedAt = performance.now() + SETTLE;
    useWorld.getState().show({ breath: { pattern, cycles, startedAt } });
    let frame = 0;
    let last = "";
    const tick = () => {
      const t = (performance.now() - startedAt) / 1000;
      if (t >= 0) {
        const m = breathAt(pattern, cycles, t);
        ring.current?.style.setProperty("--fill", m.fill.toFixed(3));
        const id = `${m.phase}/${m.breath}`;
        if (id !== last) {
          last = id;
          setNow({ phase: m.phase, breath: m.breath });
        }
        if (m.phase === "done") return done.current?.();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      useWorld.getState().show({ breath: null });
    };
  }, [pattern, cycles]);

  return (
    <div className="mb-3">
      <div ref={ring} className="breath-ring" aria-hidden />
      <p className="voice h-9 text-[1.7rem] leading-9 text-lime" aria-live="off">
        {now ? (WORD[now.phase] ?? "") : ""}
      </p>
      {count && (
        <div className="mt-2 flex gap-2" aria-hidden>
          {Array.from({ length: cycles }, (_, i) => (
            <span key={i} className={`size-1.5 rounded-full transition-colors duration-700 ${now && now.breath > i ? "bg-lime" : "bg-edge"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
