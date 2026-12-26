import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { FIRST_STONE, GATE, GATE_RADIUS } from "@/world/layout";
import { type Pose, poseFor, stillPose, type View } from "@/world/pose";

const home: View = { place: "sanctuary", mode: "idle", stone: 0, reach: 0.6, floor: null, breathing: false };
const SCREENS = { phone: [390, 844], small: [320, 568], safari: [393, 760], tablet: [820, 1180], laptop: [1280, 800], wide: [1920, 1080] } as const;

/** Where a point lands, in pixels, the way Rig.tsx sets the camera. */
function at(pose: Pose, point: Vector3, w: number, h: number) {
  const camera = new PerspectiveCamera(pose.fov, w / h, 0.1, 400);
  camera.position.set(pose.x, pose.y, pose.z);
  camera.rotation.set(0, pose.yaw, 0);
  camera.setViewOffset(w, h, (0.5 - pose.sx) * w, (0.5 - pose.sy) * h, w, h);
  camera.updateMatrixWorld();
  const p = point.clone().project(camera);
  return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
}

const stone = FIRST_STONE.clone().setY(0.13);
const side = GATE.clone().setX(GATE_RADIUS);

describe("where the camera stands", () => {
  it.each(Object.entries(SCREENS))("keeps the first stone just above the words: %s", (_, [w, h]) => {
    for (const floor of [0.6, 0.7, 0.8]) {
      const { x, y } = at(poseFor({ ...home, floor }, w, h), stone, w, h);
      expect(x).toBeCloseTo(w / 2);
      expect(floor * h - y).toBeGreaterThan(0.02 * h);
      expect(floor * h - y).toBeLessThan(0.2 * h);
    }
  });

  it.each(Object.entries(SCREENS))("keeps the whole ring on the screen: %s", (_, [w, h]) => {
    const pose = poseFor({ ...home, floor: 0.7 }, w, h);
    expect(at(pose, side, w, h).x).toBeLessThan(w * 0.92);
    expect(at(pose, GATE.clone().setY(GATE_RADIUS), w, h).y).toBeGreaterThan(0);
  });

  it.each(Object.entries(SCREENS))("begins exactly where the still picture left off: %s", (_, [w, h]) => {
    const tall = w / h < 0.95;
    const [sw, sh, pin] = tall ? [540, 1170, 0] : [960, 600, 0.45];
    const scale = Math.max(w / sw, h / sh);
    for (const point of [stone, side, new Vector3(-31, 4, -70)]) {
      const shot = at(poseFor(home, sw, sh), point, sw, sh);
      const live = at(stillPose(home, w, h), point, w, h);
      // background-size: cover, pinned the way styles.css pins it.
      expect(live.x).toBeCloseTo((w - sw * scale) / 2 + shot.x * scale, 3);
      expect(live.y).toBeCloseTo((h - sh * scale) * pin + shot.y * scale, 3);
    }
  });
});
