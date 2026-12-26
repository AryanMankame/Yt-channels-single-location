import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { lights, type Screen, type Session } from "@/engine";
import { device, isSoftware } from "@/world/device";
import { type PlaceKey, STONES, useWorld, type WorldPick, type WorldState } from "@/world/state";
import { hourOf, useApp } from "./app";
import { useMedia } from "./hooks";
import { type Path, useNav } from "./nav";

const World = lazy(() => import("@/world/World"));

const PLACE: Record<Path, PlaceKey> = { "/": "sanctuary", "/unblock": "sanctuary", "/settings": "sanctuary", "/training": "training", "/observatory": "observatory", "/arena": "arena", "/archive": "archive" };
export const PATH_OF: Record<PlaceKey, Path> = { sanctuary: "/", training: "/training", observatory: "/observatory", arena: "/arena", archive: "/archive" };

export type Sky = "night" | "dawn" | "day" | "dusk";
export const skyAt = (h: number): Sky => (h < 5 || h >= 20.5 ? "night" : h < 8 ? "dawn" : h < 17 ? "day" : "dusk");

/** Same id, same spot on the water, on every device. */
export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100_000) / 100_000;
}

/** What the scene should show, worked out from what the person is doing. */
export function sceneFor(path: Path, session: Session | null, screen: Screen | null, arrived: boolean): Pick<WorldState, "place" | "mode" | "stone" | "reach"> {
  const place = PLACE[path];
  if (path !== "/unblock") return { place, mode: arrived && path === "/" ? "arrived" : "idle", stone: 0, reach: 0.6 };
  if (!session || !screen) return { place, mode: "choosing", stone: 0, reach: 0.6 };
  const taken = session.runs.reduce((n, r) => n + r.steps.filter((s) => s.answer !== "cant" && s.answer !== "other").length, 0);
  return { place, mode: screen.kind === "close" ? "arrived" : "step", stone: Math.min(taken, STONES - 2), reach: screen.reach };
}

/**
 * Behind everything: a still picture at once, and the living world over it
 * when, and only when, the device can carry it. Nothing here is needed to use
 * the app.
 */
export function Stage({ screen, onLantern }: { screen: Screen | null; onLantern: (id: string) => void }) {
  const { path, go } = useNav();
  const { phase, history, open, aside, lit, prefs, savePrefs } = useApp();
  const [begin, setBegin] = useState(false);
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);
  const reduce = useMedia("(prefers-reduced-motion: reduce)");
  const calm = prefs.motion === "calm" || reduce;

  const session = aside ? null : open;
  const scene = useMemo(() => sceneFor(path, session, screen, lit !== null), [path, session, screen, lit]);
  const lanterns = useMemo(() => lights(history).map((s) => ({ id: s.id, seed: seedOf(s.id) })), [history]);

  useEffect(() => useWorld.getState().show(scene), [scene]);
  useEffect(() => useWorld.getState().show({ lanterns }), [lanterns]);
  useEffect(() => {
    document.documentElement.dataset.calm = calm ? "1" : "0";
    useWorld.getState().show({ calm, quality: prefs.quality });
  }, [calm, prefs.quality]);
  useEffect(() => {
    const paint = () => (document.documentElement.dataset.sky = skyAt(hourOf(Date.now())));
    paint();
    const id = setInterval(paint, 120_000);
    return () => clearInterval(id);
  }, []);

  // Words first. The world loads once the page has nothing better to do.
  useEffect(() => {
    if (phase !== "ready" || prefs.world === "still" || begin) return;
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const { webgl, gpu } = device();
    // Someone who picks a level of detail wants to see it, whatever we think of the chip.
    if (!webgl || (prefs.quality === "auto" && (saver || isSoftware(gpu)))) return;
    const start = () => setBegin(true);
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(start, { timeout: 1500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, [phase, prefs.world, prefs.quality, begin]);

  const live = begin && !failed && prefs.world !== "still";
  const fail = (reason: "slow" | "broken") => {
    setOn(false);
    if (reason === "slow") savePrefs({ world: "still", slow: true });
    else setFailed(true);
  };
  const showing = live && on;
  useEffect(() => {
    document.documentElement.dataset.world = showing ? "live" : "still";
  }, [showing]);

  const pick = (p: WorldPick) => (p.type === "lantern" ? onLantern(p.id) : go(p.type === "unblock" ? "/unblock" : PATH_OF[p.place]));
  const near = scene.place === "sanctuary" && scene.mode !== "idle";
  const scrim = path === "/" ? "home" : path === "/unblock" ? (session ? "near" : "list") : "page";

  return (
    <div className="stage fixed inset-x-0 top-0 h-lvh overflow-hidden">
      <div className="still" data-place={scene.place} data-near={near ? "1" : "0"} aria-hidden />
      {!showing && path === "/" && lanterns.slice(-24).map((l) => <Spark key={l.id} seed={l.seed} />)}
      {live && (
        <div className="world" data-on={showing ? "1" : "0"} aria-hidden>
          <Suspense fallback={null}>
            <World onPick={pick} onReady={() => setOn(true)} onFail={fail} />
          </Suspense>
        </div>
      )}
      {(["home", "near", "list", "page"] as const).map((s) => (
        <div key={s} className={`scrim scrim-${s}`} data-on={scrim === s ? "1" : "0"} />
      ))}
      <div className="scrim scrim-deep" data-on={path === "/settings" ? "1" : "0"} />
    </div>
  );
}

/** The same lights, on the still picture. The Archive lists every one of them as text. */
function Spark({ seed }: { seed: number }) {
  const a = (seed * 7.31) % 1;
  const b = (seed * 13.7) % 1;
  const size = 0.45 + 0.75 * a;
  const x = seed < 0.5 ? 4 + b * 26 : 70 + b * 26;
  return <span className="spark" aria-hidden style={{ left: `${x}%`, top: `${50 + a * 12}%`, transform: `scale(${size.toFixed(2)})` }} />;
}
