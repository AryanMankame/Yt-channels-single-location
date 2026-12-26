import { Vector4 } from "three";
import { air } from "./atmosphere";

/** Rings on the water. A small ring buffer shared with the water shader. */
export const RIPPLES = 6;
export const ripples = Array.from({ length: RIPPLES }, () => new Vector4(0, 0, -100, 0));
let next = 0;

export function ripple(x: number, z: number, strength = 1, delay = 0): void {
  ripples[next]!.set(x, z, air.uTime.value + delay, strength);
  next = (next + 1) % RIPPLES;
}
