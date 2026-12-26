import { _roots } from "@react-three/fiber";
import { createRoot } from "react-dom/client";
import { useWorld, type PlaceKey, type WorldMode } from "../../src/world/state";
import World from "../../src/world/World";

/**
 * The world on its own, set from the address bar. Used to judge the picture and
 * to render the still images for people who cannot or do not want to run 3D.
 *   ?hour=19&mode=step&stone=2&place=archive&lanterns=12&calm=1&quality=high
 */
const q = new URLSearchParams(location.search);
const number = (name: string, or: number) => (q.has(name) ? Number(q.get(name)) : or);

useWorld.getState().show({
  hour: number("hour", 22),
  mode: (q.get("mode") ?? "idle") as WorldMode,
  place: (q.get("place") ?? "sanctuary") as PlaceKey,
  stone: number("stone", 0),
  reach: number("reach", 0.6),
  calm: q.get("calm") === "1",
  quality: (q.get("quality") ?? "high") as "low" | "high" | "auto",
  lanterns: Array.from({ length: number("lanterns", 0) }, (_, i) => ({ id: `l${i}`, seed: ((i + 1) * 0.6180339887) % 1 })),
});
if (q.has("breath")) {
  // Freeze a breath near full by starting it in the past.
  useWorld.getState().show({ breath: { pattern: { in: 4, out: 400 }, cycles: 1, startedAt: performance.now() - 0 } });
}

if (q.has("setdown")) {
  // Hold a thought part of the way out: seconds since it was let go.
  setInterval(() => useWorld.getState().show({ setDownAt: performance.now() - number("setdown", 0) * 1000 }), 50);
}

const w = window as unknown as { world: typeof useWorld; ready: boolean; failed?: string; three: () => unknown };
w.world = useWorld;
w.three = () => _roots.get(document.querySelector("canvas")!)?.store.getState();
createRoot(document.getElementById("root")!).render(
  <World onPick={(p) => console.log("pick", JSON.stringify(p))} onReady={() => (w.ready = true)} onFail={(r) => (w.failed = r)} />,
);
