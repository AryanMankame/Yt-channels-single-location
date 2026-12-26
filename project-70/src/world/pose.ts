import { MathUtils } from "three";
import { FAR_PLACES, FIRST_STONE, GATE, GATE_RADIUS, stoneAt } from "./layout";
import type { WorldState } from "./state";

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

export type View = Pick<WorldState, "place" | "mode" | "stone" | "reach" | "floor"> & { breathing: boolean };

const halfOf = (fov: number) => Math.tan(MathUtils.degToRad(fov / 2));
const isTall = (width: number, height: number) => width / Math.max(1, height) < 0.95;

export function poseFor(v: View, width: number, height: number): Pose {
  const aspect = width / Math.max(1, height);
  const tall = isTall(width, height);
  const fov = tall ? 46 : 36;
  const half = halfOf(fov);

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

  // Home, seen through a slightly longer lens. Far enough back that the ring
  // spans about four fifths of a phone screen, and that the first stone, the
  // one that glows, stands clear of the words: a tenth of the screen above them.
  const lens = tall ? 42 : 36;
  const y = 1.42;
  const z = GATE.z + Math.max(GATE_RADIUS / (0.8 * halfOf(lens) * aspect), tall ? 25.4 : 24.5);
  const drop = (y - 0.13) / ((z - FIRST_STONE.z) * 2 * halfOf(lens));
  const sy = MathUtils.clamp((v.floor ?? (tall ? 0.69 : 0.77)) - 0.1 - drop, 0.29, 0.45);
  const home: Pose = { x: 0, y, z, yaw: 0, fov: lens, sx: 0.5, sy };
  if (v.mode === "idle") return home;
  if (v.mode === "choosing") return { ...home, y: 1.3, z: z - 0.8, sx: tall ? 0.5 : 0.7, sy: tall ? 0.215 : 0.46 };
  const idle: Pose = { ...home, fov };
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

/** The frames the still pictures were taken in (tools/studio/stills.sh), and where styles.css pins them. */
const STILL = { tall: { w: 540, h: 1170, pin: 0, near: [0, -0.21] }, wide: { w: 960, h: 600, pin: 0.45, near: [0.19, 0] } } as const;

/**
 * The still picture exactly as it sits on this screen, as a camera pose.
 * Cropping a photograph is the same as shifting a longer lens. The world
 * begins here, so it seems to come alive instead of being swapped in.
 */
export function stillPose(v: View, width: number, height: number): Pose {
  const s = isTall(width, height) ? STILL.tall : STILL.wide;
  const near = v.place === "sanctuary" && v.mode !== "idle" ? s.near : [0, 0];
  const shot = poseFor({ ...v, mode: "idle", floor: null }, s.w, s.h);
  const scale = Math.max(width / s.w, height / s.h);
  const half = (halfOf(shot.fov) * height) / (s.h * scale);
  return {
    ...shot,
    fov: MathUtils.radToDeg(2 * Math.atan(half)),
    sx: 0.5 + ((shot.sx - 0.5) * s.w * scale) / width + near[0]!,
    sy: ((height - s.h * scale) * s.pin + shot.sy * s.h * scale) / height + near[1]!,
  };
}
