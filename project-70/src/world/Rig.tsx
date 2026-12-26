import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, PerspectiveCamera } from "three";
import { breathAt } from "@/lib/breath";
import { air } from "./atmosphere";
import { FAR_PLACES, GATE, GATE_RADIUS, stoneAt } from "./layout";
import { useWorld, type WorldState } from "./state";
import { beacon, breathRing } from "./Water";

/**
 * The camera never tilts. It looks straight at the horizon and the lens is
 * shifted instead, the way an architectural photographer would do it. That is
 * what keeps the gate and its reflection one true circle on any screen, and
 * it lets the picture make room for the words without distorting.
 */
export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  fov: number;
  /** Where the point straight ahead lands on screen, 0..1 from the left and top. */
  sx: number;
  sy: number;
}

type View = Pick<WorldState, "place" | "mode" | "stone" | "reach"> & { breathing: boolean };

export function poseFor(v: View, width: number, height: number): Pose {
  const aspect = width / Math.max(1, height);
  const tall = aspect < 0.95;
  const fov = tall ? 46 : 36;
  const half = Math.tan(MathUtils.degToRad(fov / 2));
  // Far enough back that the ring spans about four fifths of a phone screen.
  const back = Math.max(GATE_RADIUS / (0.8 * half * aspect), tall ? 22 : 24.5);

  if (v.place !== "sanctuary") {
    const p = FAR_PLACES[v.place];
    const dx = p.x;
    const dz = p.z - 6;
    const d = Math.hypot(dx, dz);
    const stand = Math.max(8.6 / (0.8 * half * aspect), 25);
    return {
      x: p.x - (dx / d) * stand,
      y: 2.3,
      z: p.z - (dz / d) * stand,
      yaw: Math.atan2(-dx, -dz),
      fov,
      sx: tall ? 0.5 : 0.66,
      sy: tall ? 0.33 : 0.6,
    };
  }

  const idle: Pose = { x: 0, y: 1.42, z: GATE.z + back, yaw: 0, fov, sx: 0.5, sy: tall ? 0.43 : 0.45 };
  if (v.mode === "idle") return idle;
  if (v.mode === "choosing") return { ...idle, y: 1.3, z: idle.z - 0.8, sx: tall ? 0.5 : 0.7, sy: tall ? 0.215 : 0.46 };
  if (v.mode === "arrived") {
    return { ...idle, y: 1.5, z: GATE.z + (tall ? 15.5 : 13), sx: tall ? 0.5 : 0.68, sy: tall ? 0.33 : 0.52 };
  }
  // One stone ahead. A smaller step puts it closer to your feet.
  const next = stoneAt(v.stone + 1);
  const gap = (tall ? 6.6 : 5.6) + v.reach * 2.4;
  // While breathing, the ring on the water is what matters: it sits just above the words.
  if (v.breathing) return { ...idle, x: next.x * 0.6, y: tall ? 1.9 : 2.25, z: next.z + 7.6, sx: tall ? 0.5 : 0.7, sy: tall ? 0.12 : 0.27 };
  return { ...idle, x: next.x * 0.6, y: 1.34, z: next.z + gap, sx: tall ? 0.5 : 0.68, sy: tall ? 0.205 : 0.46 };
}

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
    const view: View = { place: w.place, mode: w.mode, stone: w.stone, reach: w.reach, breathing: w.breath !== null };
    const id = `${view.place}/${view.mode}/${view.mode === "step" ? `${view.stone}/${view.reach.toFixed(2)}/${view.breathing}` : ""}/${size.width}x${size.height}`;

    if (id !== key.current) {
      const resized = key.current.split("/").slice(0, -1).join("/") === id.split("/").slice(0, -1).join("/");
      const before = goal.current;
      goal.current = poseFor(view, size.width, size.height);
      key.current = id;
      if (!now.current || resized) {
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
      f.t = Math.min(1, f.t + dt / f.length);
      const k = calm ? (f.t < 1 ? 0 : 1) : ease(f.t);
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
