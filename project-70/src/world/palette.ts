import { Color, Vector3 } from "three";

/**
 * Light through the day. There is no noon here and no storm: the Sanctuary
 * moves between night, first light, mist and dusk, and it never reacts to how
 * the week went. Colours are sRGB hex and mixed in linear light.
 */
export interface Palette {
  zenith: Color;
  mid: Color;
  horizon: Color;
  sun: Color;
  /** Direction towards the sun or moon. */
  sunDir: Vector3;
  /** Angular radius of the disc, radians. */
  disc: number;
  glow: number;
  stars: number;
  cloud: number;
  deep: Color;
  key: Color;
  keyPower: number;
  ambient: number;
  mist: number;
  /** How bright lanterns read against this sky. */
  lamp: number;
  isMoon: number;
}

interface Stop {
  hour: number;
  zenith: string;
  mid: string;
  horizon: string;
  sun: string;
  /** Degrees above the water, and degrees right of the gate. */
  elevation: number;
  azimuth: number;
  disc: number;
  glow: number;
  stars: number;
  cloud: number;
  deep: string;
  key: string;
  keyPower: number;
  ambient: number;
  mist: number;
  lamp: number;
  isMoon: number;
}

const night: Omit<Stop, "hour"> = {
  zenith: "#02080c",
  mid: "#08202a",
  horizon: "#1b4a4f",
  sun: "#dcefe4",
  elevation: 3.7,
  azimuth: -0.35,
  disc: 0.0215,
  glow: 0.34,
  stars: 1,
  cloud: 0.3,
  deep: "#020b0e",
  key: "#a9d5cf",
  keyPower: 1.5,
  ambient: 1.5,
  mist: 0.42,
  lamp: 1,
  isMoon: 1,
};

const STOPS: Stop[] = [
  { hour: 0, ...night },
  { hour: 4.6, ...night },
  {
    hour: 6.4,
    zenith: "#14384a",
    mid: "#4f7f8c",
    horizon: "#eeb79a",
    sun: "#ffd2a3",
    elevation: 2.6,
    azimuth: -0.5,
    disc: 0.017,
    glow: 0.7,
    stars: 0.12,
    cloud: 0.6,
    deep: "#07191d",
    key: "#ffd9b8",
    keyPower: 2.1,
    ambient: 0.95,
    mist: 0.9,
    lamp: 0.55,
    isMoon: 0,
  },
  {
    hour: 9.5,
    zenith: "#2b5661",
    mid: "#7fa5a5",
    horizon: "#d9e2d2",
    sun: "#fff3d6",
    elevation: 13,
    azimuth: -7,
    disc: 0.014,
    glow: 0.62,
    stars: 0,
    cloud: 0.9,
    deep: "#0b2529",
    key: "#fff1d8",
    keyPower: 2.3,
    ambient: 1.0,
    mist: 1.0,
    lamp: 0.32,
    isMoon: 0,
  },
  {
    hour: 15.5,
    zenith: "#27505a",
    mid: "#7d9f9c",
    horizon: "#dfdcc4",
    sun: "#ffefca",
    elevation: 11,
    azimuth: 7,
    disc: 0.014,
    glow: 0.7,
    stars: 0,
    cloud: 0.85,
    deep: "#0b2327",
    key: "#ffecc9",
    keyPower: 2.3,
    ambient: 1.0,
    mist: 0.95,
    lamp: 0.36,
    isMoon: 0,
  },
  {
    hour: 18.3,
    zenith: "#0a2636",
    mid: "#27596a",
    horizon: "#e58d5e",
    sun: "#ffb079",
    elevation: 2.4,
    azimuth: -0.5,
    disc: 0.018,
    glow: 0.8,
    stars: 0.22,
    cloud: 0.62,
    deep: "#04141a",
    key: "#ffc08e",
    keyPower: 2.4,
    ambient: 1.2,
    mist: 0.6,
    lamp: 0.78,
    isMoon: 0,
  },
  {
    hour: 19.6,
    zenith: "#050f18",
    mid: "#143845",
    horizon: "#6b6d68",
    sun: "#e9c9a4",
    elevation: -2.4,
    azimuth: -0.4,
    disc: 0.013,
    glow: 0.7,
    stars: 0.6,
    cloud: 0.55,
    deep: "#030e12",
    key: "#a7c4c0",
    keyPower: 1.0,
    ambient: 0.75,
    mist: 0.65,
    lamp: 1,
    isMoon: 0,
  },
  { hour: 21, ...night },
  { hour: 24, ...night },
];

const smooth = (t: number) => t * t * (3 - 2 * t);
const num = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), t);

export function direction(elevation: number, azimuth: number): Vector3 {
  const e = (elevation * Math.PI) / 180;
  const a = (azimuth * Math.PI) / 180;
  return new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
}

export function paletteAt(hour: number): Palette {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < STOPS.length - 2 && h >= STOPS[i + 1]!.hour) i++;
  const a = STOPS[i]!;
  const b = STOPS[i + 1]!;
  const t = smooth((h - a.hour) / Math.max(0.001, b.hour - a.hour));

  // The sun and the moon must not slide into each other: while one replaces
  // the other the disc fades out at the horizon and the new one fades in.
  const swap = a.isMoon !== b.isMoon;
  const from = t < 0.5 ? a : b;
  const disc = swap ? from.disc * Math.abs(t - 0.5) * 2 : num(a.disc, b.disc, t);

  return {
    zenith: mix(a.zenith, b.zenith, t),
    mid: mix(a.mid, b.mid, t),
    horizon: mix(a.horizon, b.horizon, t),
    sun: mix(a.sun, b.sun, t),
    sunDir: swap ? direction(from.elevation, from.azimuth) : direction(num(a.elevation, b.elevation, t), num(a.azimuth, b.azimuth, t)),
    disc,
    glow: num(a.glow, b.glow, t) * (swap ? 0.35 + 0.65 * Math.abs(t - 0.5) * 2 : 1),
    stars: num(a.stars, b.stars, t),
    cloud: num(a.cloud, b.cloud, t),
    deep: mix(a.deep, b.deep, t),
    key: mix(a.key, b.key, t),
    keyPower: num(a.keyPower, b.keyPower, t),
    ambient: num(a.ambient, b.ambient, t),
    mist: num(a.mist, b.mist, t),
    lamp: num(a.lamp, b.lamp, t),
    isMoon: from.isMoon,
  };
}
