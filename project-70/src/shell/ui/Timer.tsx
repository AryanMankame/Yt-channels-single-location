import { useEffect, useRef, useState } from "react";
import { useAwake } from "../hooks";

const near = (s: number) => (s > 90 ? `About ${Math.round(s / 60)} minutes left` : s > 45 ? "About a minute left" : s > 12 ? "Less than a minute left" : "Nearly there");

/** Two soft notes, made on the spot. Silent if the phone is silent. */
function bell(audio: AudioContext | null): void {
  if (!audio || audio.state !== "running") return;
  for (const [hz, at] of [[528, 0], [792, 0.22]] as const) {
    const tone = audio.createOscillator();
    const level = audio.createGain();
    const t = audio.currentTime + at;
    tone.frequency.value = hz;
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(0.11, t + 0.02);
    level.gain.exponentialRampToValueAtTime(0.0004, t + 2.4);
    tone.connect(level).connect(audio.destination);
    tone.start(t);
    tone.stop(t + 2.5);
  }
}

/**
 * Keeps the time so the person doesn't have to. Counted from when the step
 * began, so locking the phone or leaving the app doesn't lose it.
 */
export function Timer({ since, seconds, onOver }: { since: number; seconds: number; onOver: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, seconds - (Date.now() - since) / 1000));
  const over = useRef(onOver);
  useEffect(() => {
    over.current = onOver;
  });
  useAwake(seconds <= 150);

  useEffect(() => {
    // The tap that led here is what allows sound at the end.
    let audio: AudioContext | null = null;
    try {
      audio = new AudioContext();
      void audio.resume();
    } catch {
      /* no sound on this device */
    }
    let finished = false;
    const tick = () => {
      const l = Math.max(0, seconds - (Date.now() - since) / 1000);
      setLeft(l);
      if (l > 0 || finished) return;
      finished = true;
      clearInterval(id);
      bell(audio);
      if ("vibrate" in navigator) navigator.vibrate([90, 70, 90]);
      over.current();
    };
    const id = setInterval(tick, 500);
    tick();
    return () => {
      clearInterval(id);
      setTimeout(() => void audio?.close(), 3000);
    };
  }, [since, seconds]);

  const part = 1 - left / seconds;
  return (
    <div className="mt-5" role="timer" aria-label={left > 0 ? near(left) : "Time's up"}>
      <div className="h-[3px] overflow-hidden rounded-full bg-line">
        <div className="h-full origin-left rounded-full bg-lime transition-transform duration-500 ease-linear" style={{ transform: `scaleX(${part.toFixed(4)})` }} />
      </div>
      <p className="mt-2.5 text-[0.95rem] text-soft">
        {left > 0 ? `${near(left)}.` : "That's the time."}
        {left > 0 && seconds >= 60 && " There's a soft bell at the end."}
      </p>
    </div>
  );
}
