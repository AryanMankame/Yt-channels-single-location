import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera } from "three";
import { breathAt } from "@/lib/breath";
import { air } from "./atmosphere";
import { type Pose, poseFor, stillPose, type View } from "./pose";
import { useWorld } from "./state";
import { beacon, breathRing } from "./Water";

/** busy: something is moving that deserves every frame. settled: the scene has been drawn. */
export const motion = { busy: true, settled: false };

const KEYS = ["x", "y", "z", "yaw", "fov", "sx", "sy"] as const;
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** How long a calm cut waits for the veil to cover the picture. */
export const CUT = 0.26;

export function Rig({ calm }: { calm: boolean }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);

  const now = useRef<Pose | null>(null);
  const from = useRef<Pose | null>(null);
  const goal = useRef<Pose | null>(null);
  const flight = useRef({ t: 0, length: 1 });
  const key = useRef("");
  const look = useRef({ yaw: 0, wanted: 0, held: false, idle: 0 });
  const lungs = useRef({ fill: 0, on: 0 });

  // Drag to look around. It drifts back by itself.
  useEffect(() => {
    const at = { x: 0, start: 0 };
    const down = (e: PointerEvent) => {
      at.x = e.clientX;
      at.start = look.current.wanted;
      look.current.held = true;
      canvas.setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!look.current.held) return;
      const turned = ((e.clientX - at.x) / Math.max(320, canvas.clientWidth)) * 1.1;
      look.current.wanted = MathUtils.clamp(at.start + turned, -0.8, 0.8);
      look.current.idle = 0;
    };
    const up = () => {
      look.current.held = false;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [canvas]);

  useFrame((_, dt) => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const w = useWorld.getState();
    const view: View = { place: w.place, mode: w.mode, stone: w.stone, reach: w.reach, floor: w.floor, breathing: w.breath !== null };
    const detail = view.mode === "step" ? `${view.stone},${view.reach.toFixed(2)},${view.breathing}` : view.mode === "idle" ? (view.floor?.toFixed(2) ?? "") : "";
    const id = `${view.place}/${view.mode}/${detail}/${size.width}x${size.height}`;

    if (id !== key.current) {
      const resized = key.current.split("/").slice(0, -1).join("/") === id.split("/").slice(0, -1).join("/");
      const before = goal.current;
      goal.current = poseFor(view, size.width, size.height);
      key.current = id;
      if (!now.current && !calm) {
        now.current = stillPose(view, size.width, size.height);
        from.current = { ...now.current };
        // Hold still while it fades in over the picture, then settle.
        flight.current = { t: -0.5, length: 2.2 };
      } else if (!now.current || resized) {
        now.current = { ...goal.current };
        from.current = { ...goal.current };
        flight.current = { t: 1, length: 1 };
      } else {
        from.current = { ...now.current };
        const far = before ? Math.hypot(goal.current.x - from.current.x, goal.current.z - from.current.z) : 0;
        flight.current = { t: 0, length: calm ? CUT : far > 12 ? 2.9 : view.mode === "arrived" ? 2.6 : 1.5 };
      }
    }

    const f = flight.current;
    const a = from.current!;
    const b = goal.current!;
    const p = now.current!;
    if (f.t < 1) {
      if (motion.settled) f.t = Math.min(1, f.t + dt / f.length);
      const k = calm ? (f.t < 1 ? 0 : 1) : ease(Math.max(0, f.t));
      for (const n of KEYS) p[n] = a[n] + (b[n] - a[n]) * k;
    }

    const l = look.current;
    if (!l.held && (l.idle += dt) > 5) l.wanted *= Math.exp(-dt * 0.9);
    if (view.mode !== "idle") l.wanted *= Math.exp(-dt * 3);
    l.yaw += (l.wanted - l.yaw) * (calm ? 1 : 1 - Math.exp(-dt * 5));

    // The body rises a little on the in-breath. So does the light on the water.
    const breath = w.breath ? breathAt(w.breath.pattern, w.breath.cycles, (performance.now() - w.breath.startedAt) / 1000) : null;
    const on = breath && breath.phase !== "done" ? 1 : 0;
    const soft = 1 - Math.exp(-dt * 4);
    lungs.current.on += (on - lungs.current.on) * soft;
    lungs.current.fill += ((breath?.fill ?? 0) - lungs.current.fill) * Math.min(1, dt * 14);
    breathRing.set(beacon.x, beacon.y, 0.66 + lungs.current.fill * 0.74, lungs.current.on);

    const quiet = view.mode === "idle" ? 0 : 1;
    air.uHush.value += (quiet - air.uHush.value) * (1 - Math.exp(-dt * 1.4));

    const t = air.uTime.value;
    const sway = calm ? 0 : 1 - 0.6 * air.uHush.value;
    camera.position.set(
      p.x + Math.sin(t * 0.13) * 0.07 * sway,
      p.y + Math.sin(t * 0.21 + 1) * 0.03 * sway + (calm ? 0 : lungs.current.fill * lungs.current.on * 0.11),
      p.z,
    );
    camera.rotation.set(0, p.yaw + l.yaw + Math.sin(t * 0.087) * 0.004 * sway, 0);
    camera.fov = p.fov;
    camera.aspect = size.width / Math.max(1, size.height);
    camera.setViewOffset(size.width, size.height, (0.5 - p.sx) * size.width, (0.5 - p.sy) * size.height, size.width, size.height);

    motion.busy = f.t < 1 || l.held || Math.abs(l.wanted - l.yaw) > 0.002 || lungs.current.on > 0.02;
  }, -2);

  return null;
}
