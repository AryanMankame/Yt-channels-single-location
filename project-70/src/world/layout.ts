import { Vector3 } from "three";
import type { PlaceKey } from "./state";

/**
 * Where things are, in metres. The gate is a half circle standing in the
 * water; its reflection is the other half. That only works if the ring is
 * centred exactly on the water line, so keep GATE.y at 0.
 */
export const GATE = new Vector3(0, 0, -12);
export const GATE_RADIUS = 3.6;

/** First stone: where UNBLOCK begins. */
export const FIRST_STONE = new Vector3(0, 0, 5.4);

/** Stones run from the near shore to the gate. */
export const STONES = 9;
export function stoneAt(index: number): Vector3 {
  const t = index / (STONES - 1);
  // A slight wander, so the path feels walked rather than ruled.
  const x = Math.sin(index * 1.7 + 0.4) * 0.28 * (index === 0 ? 0 : 1);
  return new Vector3(x, 0, FIRST_STONE.z + (GATE.z + 3.4 - FIRST_STONE.z) * t);
}

/**
 * The other four places, far out on the water. Archive and Observatory stand
 * where the ring frames them on a phone; the other two sit further to the sides.
 */
export const FAR_PLACES: Record<Exclude<PlaceKey, "sanctuary">, Vector3> = {
  archive: new Vector3(-6.4, 0, -80),
  observatory: new Vector3(9.4, 0, -96),
  training: new Vector3(-31, 0, -70),
  arena: new Vector3(33, 0, -72),
};
