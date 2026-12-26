import { type ReactNode, useEffect, useRef, useState } from "react";
import { homeLine } from "@/engine";
import { useWorld } from "@/world/state";
import { liftFor } from "@/world/still";
import { hourOf, useApp } from "../app";
import { UNDER_BAR } from "../Bar";
import { useArrival } from "../hooks";
import { useNav } from "../nav";

/**
 * The Sanctuary says one thing at a time, and it is never a task. A thought
 * that was due back, an unfinished moment, something that helped, or nothing.
 */
export function Home({ onLook }: { onLook: (id: string) => void }) {
  const { phase, durable, who, history, open, setDowns, lit, coach, seen, start, pickUp, letGo, answerSetDown } = useApp();
  const { go } = useNav();
  const [now, setNow] = useState(0);
  const heading = useArrival<HTMLHeadingElement>("home");
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  useEffect(() => {
    if (!lit) return;
    const id = setTimeout(seen, 16_000);
    return () => clearTimeout(id);
  }, [lit, seen]);

  const ready = phase === "ready" && now > 0;

  // The picture makes room: the first stone always stands just above the words.
  const words = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = words.current;
    if (!ready || !el) return;
    const stage = document.querySelector<HTMLElement>(".stage");
    const tell = () => {
      const height = stage?.clientHeight || innerHeight;
      const floor = el.getBoundingClientRect().top / height;
      useWorld.getState().show({ floor });
      stage?.style.setProperty("--lift", `${(-100 * liftFor(floor, innerWidth, height)).toFixed(2)}%`);
    };
    const watch = new ResizeObserver(tell);
    watch.observe(el);
    addEventListener("resize", tell);
    return () => {
      watch.disconnect();
      removeEventListener("resize", tell);
    };
  }, [ready]);

  const line = ready ? homeLine(Math.max(now, open?.updatedAt ?? 0), hourOf(now), history, setDowns, open ?? undefined) : null;

  let say = line?.say ?? "";
  let more: ReactNode = null;
  let acts: ReactNode = null;
  if (lit) {
    say = "One more light on the water.";
    acts = <Act onClick={() => onLook(lit)}>Look back at it</Act>;
  } else if (line?.kind === "returned") {
    const { item } = line;
    more = <span className="voice text-[1.3rem] text-amber">“{item.text}”</span>;
    acts = (
      <>
        <Act
          onClick={() => {
            answerSetDown(item.id, "later");
            if (coach) start("think_with_me", [{ type: "done", text: item.text }]);
            else start("cant_start");
            go("/unblock");
          }}
        >
          Help me start
        </Act>
        <Act onClick={() => answerSetDown(item.id, "later")}>Tomorrow</Act>
        <Act onClick={() => answerSetDown(item.id, "close")}>Done with it</Act>
      </>
    );
  } else if (line?.kind === "unfinished") {
    acts = (
      <>
        <Act
          onClick={() => {
            pickUp();
            go("/unblock");
          }}
        >
          Pick it up
        </Act>
        <Act onClick={letGo}>Let it go</Act>
      </>
    );
  } else if (line?.kind === "evidence") {
    acts = <Act onClick={() => onLook(line.sessionId)}>Look back at it</Act>;
  } else if (ready && history.length === 0) {
    more = "Each time you use Unblock, a light stays here.";
  }

  return (
    <main ref={words} className={`words words-low pad-x fixed inset-x-0 bottom-0 z-10 flex flex-col items-center text-center ${UNDER_BAR}`}>
      <div className={ready ? "settle max-w-[30rem]" : "invisible"}>
        <h1 ref={heading} tabIndex={-1} className="voice text-[1.85rem] leading-[1.18]">
          {say || "Sanctuary"}
        </h1>
        {more && <p className="mx-auto mt-2.5 max-w-[22rem] text-[1.0313rem] leading-snug text-soft">{more}</p>}
        {acts && <div className="mt-2.5 flex flex-wrap justify-center gap-x-1">{acts}</div>}
        {ready && !durable && !who && (
          <p role="status" className="mx-auto mt-3 max-w-[24rem] text-[0.95rem] leading-snug text-soft">
            This browser isn&apos;t keeping anything, maybe because the window is private. Unblock works, but it won&apos;t remember.
          </p>
        )}
      </div>
    </main>
  );
}

const Act = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <button type="button" className="btn btn-text text-text underline decoration-edge underline-offset-[6px] hover:decoration-text" onClick={onClick}>
    {children}
  </button>
);
