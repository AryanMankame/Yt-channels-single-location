// The dog's shape, as distances to soft blended forms. Units: centimetres.
// x is his left, y is up, z is the way he faces. He stands with his mouth a
// little open, ears held out and tail straight, so that nothing touches
// anything it shouldn't. The skeleton puts all of that right at run time.

export const rad = (d) => (d * Math.PI) / 180;
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const norm = ([x, y, z]) => { const l = len(x, y, z) || 1; return [x / l, y / l, z / l]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------- skeleton */

export const HEAD = [0, 54.5, 31.8]; // middle of the skull, what the face is measured from
const onHead = (p) => add(HEAD, p);
export const JAW_OPEN = rad(25); // how far the mouth is open in this shape

/** A point of the lower jaw, given with the mouth shut, moved to where it is with the mouth open. */
function turnJaw([x, y, z]) {
  const hy = -1.5, hz = 0.4, c = Math.cos(JAW_OPEN), s = Math.sin(JAW_OPEN), dy = y - hy, dz = z - hz;
  return onHead([x, hy + dy * c - dz * s, hz + dy * s + dz * c]);
}

const spine = [
  ["pelvis", null, [0, 37.5, -17]],
  ["spine1", "pelvis", [0, 39, -8]],
  ["spine2", "spine1", [0, 39.5, 2]],
  ["chest", "spine2", [0, 38.5, 11]],
  ["neck1", "chest", [0, 41, 18]],
  ["neck2", "neck1", [0, 45.5, 23]],
  ["head", "neck2", [0, 50.8, 28]],
  ["jaw", "head", onHead([0, -1.5, 0.4])],
  ["tongue1", "jaw", turnJaw([0, -2.2, 3.4])],
  ["tongue2", "tongue1", turnJaw([0, -2.2, 5.3])],
  ["tongue3", "tongue2", turnJaw([0, -2.2, 6.9])],
  ["tag", "neck2", [0, 42.6, 27.2]],
];
const tail = Array.from({ length: 6 }, (_, i) => [`tail${i + 1}`, i ? `tail${i}` : "pelvis", [0, 41.2 + i * 0.7, -25 - i * 4.9]]);
export const EYE = { at: [3.15, 1.45, 3.85], r: 1.55, look: norm([0.3, 0.02, 1]) };
export const EAR = { at: [4.75, 3.75, -1.0], along: norm([0.8, -0.6, 0.02]), long: 9.2 };
const sides = [
  ["brow", "head", onHead([2.5, 2.9, 4.6])],
  ["lidU", "head", onHead(EYE.at)],
  ["lidL", "head", onHead(EYE.at)],
  ["ear1", "head", onHead(EAR.at)],
  ["ear2", "ear1", onHead(add(EAR.at, EAR.along.map((v) => v * 4.3)))],
  ["scap", "chest", [4.2, 43.5, 11.5]],
  ["humerus", "scap", [5.9, 33.5, 18]],
  ["forearm", "humerus", [6.4, 24, 12.6]],
  ["pastern", "forearm", [6.3, 8.6, 14]],
  ["toesF", "pastern", [6.3, 2.5, 15.6]],
  ["femur", "pelvis", [5.3, 36, -18]],
  ["tibia", "femur", [6.7, 24.5, -11.6]],
  ["hock", "tibia", [6.3, 12.6, -22.6]],
  ["toesH", "hock", [6.3, 2.5, -19.4]],
];
export const BONES = [
  ...spine,
  ...tail,
  ...["L", "R"].flatMap((s) =>
    sides.map(([n, p, at]) => [n + s, sides.some(([m]) => m === p) ? p + s : p, s === "L" ? at : [-at[0], at[1], at[2]]]),
  ),
].map(([name, parent, at]) => ({ name, parent, at }));
export const B = Object.fromEntries(BONES.map((b, i) => [b.name, i]));
const J = Object.fromEntries(BONES.map((b) => [b.name, b.at]));
const TAIL_TIP = [0, 45.4, -54.4];

/* ---------------------------------------------------------------- forms */

/** Ellipsoid. `dir` turns its long z axis, `up` its y axis. */
function ell(c, r, o = {}) {
  let m = null;
  if (o.dir) {
    const z = norm(o.dir), x = norm(cross(o.up ?? [0, 1, 0], z)), y = cross(z, x);
    m = [...x, ...y, ...z];
  }
  return { kind: 0, c, r, m, k: 2, puff: 0, ...o };
}
/** A cone with round ends. */
const cone = (a, b, ra, rb, o = {}) => ({ kind: 1, a, b, ra, rb, k: 2, ...o });

/** A flat piece: a drop shape in the plane of `along` and `side`, with a round edge. */
const leaf = (o) => ({ kind: 2, k: 0.8, ...o, core: cone([o.from[0], o.from[1], 0], [o.to[0], o.to[1], 0], o.from[2], o.to[2]) });

export function dist(s, x, y, z) {
  if (s.kind === 2) {
    const px = x - s.at[0], py = y - s.at[1], pz = z - s.at[2], { along: a, out: o } = s;
    const u = px * a[0] + py * a[1] + pz * a[2], v = pz - a[2] * u, w = px * o[0] + py * o[1] + pz * o[2];
    const flat = Math.abs(w - s.cup * (v * v * 0.055 - 0.16) + Math.max(0, u - 5) ** 2 * 0.012) - s.thick, edge = dist(s.core, u, v, 0) + s.rim;
    return Math.min(Math.max(edge, flat), 0) + Math.hypot(Math.max(edge, 0), Math.max(flat, 0)) - s.rim;
  }
  if (s.kind === 0) {
    let px = x - s.c[0], py = y - s.c[1], pz = z - s.c[2];
    const m = s.m;
    if (m) {
      const qx = m[0] * px + m[1] * py + m[2] * pz, qy = m[3] * px + m[4] * py + m[5] * pz;
      pz = m[6] * px + m[7] * py + m[8] * pz; px = qx; py = qy;
    }
    const [a, b, c] = s.r;
    const ax = px / a, ay = py / b, az = pz / c;
    const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
    const bx = ax / a, by = ay / b, bz = az / c;
    const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
    return (k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1) - s.puff;
  }
  const { a, b, ra, rb } = s;
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const l2 = bx * bx + by * by + bz * bz, rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2;
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const yy = px * bx + py * by + pz * bz, zz = yy - l2;
  const ux = px * l2 - bx * yy, uy = py * l2 - by * yy, uz = pz * l2 - bz * yy;
  const x2 = ux * ux + uy * uy + uz * uz, y2 = yy * yy * l2, z2 = zz * zz * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb;
  if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra;
  return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
const smax = (a, b, k) => -smin(-a, -b, k);

/* ----------------------------------------------------- who moves what */

const band = (z, at, w) => smooth(at - w, at + w, z);
/** The back, split between its four bones by how far forward a point is. */
const alongBack = (x, y, z) => {
  const a = band(z, J.spine1[2], 6), b = band(z, J.spine2[2], 6), c = band(z, J.chest[2] - 1, 6);
  return [[B.pelvis, 1 - a], [B.spine1, a * (1 - b)], [B.spine2, a * b * (1 - c)], [B.chest, a * b * c]];
};
const NECK = [[0, 38.5, 14.5], [0, 50.5, 28.2]];
const alongNeck = (x, y, z) => {
  const d = [0, NECK[1][1] - NECK[0][1], NECK[1][2] - NECK[0][2]];
  const t = ((y - NECK[0][1]) * d[1] + (z - NECK[0][2]) * d[2]) / (d[1] ** 2 + d[2] ** 2);
  const a = smooth(-0.1, 0.42, t), b = smooth(0.34, 0.86, t), c = smooth(0.82, 1.2, t);
  return [[B.chest, 1 - a], [B.neck1, a * (1 - b)], [B.neck2, a * b * (1 - c)], [B.head, a * b * c]];
};
const alongTail = (x, y, z) => {
  const t = clamp((-25 - z) / 4.9 + 0.5, 0, 5.999), i = Math.floor(t), f = smooth(0.15, 0.85, t - i);
  return [[B.tail1 + i, 1 - f], [B.tail1 + Math.min(5, i + 1), f]];
};
/** Two bones of a limb, changing over at a joint. Names get the side added. */
const joint = (up, low, a, b, from = 0.35, to = 0.65) => ({ up, low, a, b, from, to });

/* ---------------------------------------------------------------- body */

const DOWN = [0, -1, 0];
const torso = [
  ell([0, 35.6, 10.5], [7.3, 9.4, 11.5], { k: 4, on: alongBack, flow: [0, -0.5, -1], long: 3.1 }),
  ell([0, 37, 0], [6.9, 8.2, 12], { k: 5, on: alongBack, flow: [0, -0.35, -1], long: 3.1 }),
  ell([0, 36.6, -9], [6.1, 7.2, 10], { k: 5, on: alongBack, flow: [0, -0.35, -1], long: 3.2 }),
  ell([0, 38, -18], [6.7, 7.2, 8], { k: 4, on: alongBack, flow: [0, -0.3, -1], long: 3 }),
  ell([0, 42, 10], [4.4, 4.4, 9], { k: 4, on: alongBack, flow: [0, -0.1, -1], long: 2.9 }),
  ell([0, 33.6, 18.6], [5.4, 7, 5.2], { k: 4, on: alongBack, flow: [0, -1, -0.05], long: 4.4 }),
  cone(NECK[0], NECK[1], 7.3, 5.5, { k: 5, on: alongNeck, flow: [0, -0.85, -0.55], long: 3.5 }),
  cone([0, 36, 19.5], [0, 47, 29.4], 4.7, 3.7, { k: 4, on: alongNeck, flow: [0, -1, 0], long: 4.2 }),
];
const shoulder = [
  ell([4.9, 37, 13], [3.2, 8.6, 5.4], { k: 3, dir: [0, -0.45, 1], bones: ["scap"], flow: [0, -0.85, -0.6], long: 2.7 }),
  cone([5.9, 33, 16.4], J.forearmL, 3.7, 2.7, { k: 3, bones: joint("humerus", "forearm", [5.9, 33, 16.4], J.forearmL, 0.8, 1.15), flow: [0, -1, -0.35], long: 2.3 }),
];
const foreleg = [
  cone(J.forearmL, [6.3, 11, 13.8], 2.9, 2.2, { k: 2, bones: joint("humerus", "forearm", J.forearmL, [6.3, 11, 13.8], -0.15, 0.2), flow: DOWN, long: 1.5 }),
  ell([6.3, 8.8, 14.1], [2.25, 2.6, 2.3], { k: 1.6, bones: joint("forearm", "pastern", [6.3, 11.5, 14], [6.3, 6, 14.4]), flow: DOWN, long: 1.1 }),
  cone([6.3, 8, 14.2], [6.3, 3.4, 15.2], 2.1, 2.2, { k: 1.4, bones: joint("pastern", "toesF", [6.3, 8, 14.2], [6.3, 2, 15.6], 0.6, 1), flow: [0, -1, 0.25], long: 0.9 }),
];
const paw = (x, z, toes, up) => [
  ell([x, 2.1, z + 1.1], [2.7, 1.85, 2.9], { k: 1.2, bones: [toes], flow: [0, -0.5, 1], long: 0.75 }),
  ell([x - 1.72, 1.6, z + 2.7], [1.08, 1.4, 1.75], { k: 0.55, bones: [toes], flow: [0, -0.6, 1], long: 0.65 }),
  ell([x - 0.62, 1.75, z + 3.6], [1.1, 1.55, 1.8], { k: 0.5, bones: [toes], flow: [0, -0.6, 1], long: 0.65 }),
  ell([x + 0.62, 1.75, z + 3.6], [1.1, 1.55, 1.8], { k: 0.5, bones: [toes], flow: [0, -0.6, 1], long: 0.65 }),
  ell([x + 1.72, 1.6, z + 2.7], [1.08, 1.4, 1.75], { k: 0.55, bones: [toes], flow: [0, -0.6, 1], long: 0.65 }),
  ell([x, 0.75, z + 0.7], [1.5, 0.7, 1.2], { k: 0.4, bones: [toes], flow: [0, 0, 1], long: 0, pad: 1 }),
];
const thigh = [
  ell([5.2, 31.6, -16.2], [3.7, 8.4, 6.5], { k: 3.4, dir: [0, 0.42, 1], bones: joint("femur", "tibia", [5.2, 36, -17], [6.7, 23, -12], 0.75, 1.15), flow: [0, -0.95, -0.4], long: 2.8 }),
];
const hindleg = [
  cone([6.5, 25, -12.4], [6.3, 14, -21.6], 3.7, 2.0, { k: 2.6, bones: joint("femur", "tibia", [6.5, 29, -12], [6.3, 14, -21.6], 0.1, 0.45), flow: [0, -1, -0.3], long: 1.9 }),
  ell([6.3, 12.8, -22.6], [1.8, 2.3, 2.1], { k: 1.6, bones: joint("tibia", "hock", [6.3, 15.4, -21.4], [6.3, 10.4, -22.4]), flow: DOWN, long: 1.1 }),
  cone([6.3, 12, -22.2], [6.3, 3.6, -19.9], 1.9, 2.05, { k: 1.4, bones: joint("hock", "toesH", [6.3, 12, -22.2], [6.3, 2, -19.4], 0.7, 1), flow: DOWN, long: 0.95 }),
];
const tailForm = [
  cone([0, 40.5, -22], [0, 42.6, -36], 2.7, 1.7, { k: 2.6, on: alongTail, flow: [0, 0, -1], long: 4.2 }),
  cone([0, 42.6, -36], TAIL_TIP, 1.7, 0.8, { k: 2, on: alongTail, flow: [0, 0, -1], long: 4.8 }),
];

/* ---------------------------------------------------------------- head */

const face = (p) => onHead(p);
const H = { on: () => [[B.head, 1]] };
const skull = [
  ell(face([0, 1.5, -1.1]), [6.35, 5.2, 6.1], { ...H, k: 2.5, flow: [0, 0.35, -1], long: 1.0 }),
  ell(face([0, -0.1, -3.6]), [4.9, 4.9, 4.3], { ...H, k: 2.5, flow: [0, -0.4, -1], long: 2.3 }),
  ell(face([3.7, -1.5, 0.6]), [2.8, 3.1, 3.8], { ...H, k: 1.8, flow: [0.5, -0.6, -1], long: 2.0 }),
  ell(face([2.4, 3.2, 3.85]), [1.95, 1.15, 1.45], { ...H, k: 1.9, dir: [0.35, 0.1, 1], flow: [0.3, 0.6, -1], long: 0.55 }),
  ell(face(EYE.at), [1.86, 1.8, 1.8], { ...H, k: 1.2, flow: [0.6, 0.1, -1], long: 0.4 }),
  ell(face([0, 0.4, 4.4]), [1.35, 1.5, 2], { ...H, k: 1.6, flow: [0, 0.5, -1], long: 0.42 }),
  cone(face([0, -1.2, 4.4]), face([0, -0.62, 8.3]), 2.45, 2.05, { ...H, k: 1.5, flow: [0.25, 0.2, -1], long: 0.36 }),
  ell(face([1.6, -1.75, 6.4]), [1.5, 1.75, 2.9], { ...H, k: 1.1, flow: [0.25, -0.12, -1], long: 0.42 }),
  ell(face([1.15, -1.25, 8.5]), [1.35, 1.45, 1.6], { ...H, k: 0.6, flow: [0.5, -0.1, -1], long: 0.3 }),
  ell(face([0, 0.35, 9.4]), [1.25, 0.95, 1.1], { ...H, k: 0.7, flow: [0, 0.3, -1], long: 0.24 }),
];
const jawBones = joint("head", "jaw", face([0, -2.4, 0.2]), turnJaw([0, -3.1, 4.5]), 0, 0.9);
const jaw = [
  cone(turnJaw([0, -2.9, 2.2]), turnJaw([0, -3.1, 7.1]), 2.3, 1.3, { k: 1.5, mid: jawBones, flow: [0.15, -0.4, -1], long: 0.7 }),
  ell(turnJaw([0, -3.0, 7.75]), [1.35, 0.92, 1.1], { k: 0.9, mid: jawBones, flow: [0.2, -0.3, -1], long: 0.34 }),
];
const earAt = (t, side = 0, off = 0) => {
  const o = norm(cross(EAR.along, [0, 0, 1])); // out of the flat of the ear
  return face([0, 1, 2].map((i) => EAR.at[i] + EAR.along[i] * t + (i === 2 ? side : 0) + o[i] * off));
};
const earBones = joint("ear1", "ear2", earAt(2), earAt(7), 0.15, 0.75);
const ear = [
  cone(face([3.9, 3.9, -1.0]), earAt(1.6), 1.35, 0.9, { k: 0.8, bones: ["ear1"], flow: [0.8, -0.6, 0], long: 1.4 }),
  leaf({ at: face(EAR.at), along: EAR.along, out: norm(cross(EAR.along, [0, 0, 1])), from: [2.4, 0.15, 3.0], to: [6.7, 0.6, 2.25], thick: 0.06, rim: 0.3, cup: -1, bones: earBones, flow: [0.8, -0.6, 0], long: 2.1 }),
];

/* ------------------------------------------------------------ the whole */

const fold = (list, x, y, z) => { let d = 1e3; for (const s of list) { const e = dist(s, x, y, z); d = d > 900 ? e : smin(d, e, s.k); } return d; };
const pawF = paw(6.3, 13.9, "toesF"), pawH = paw(6.3, -20.6, "toesH");

const eyeFrame = (() => { const f = EYE.look, r = norm(cross([0, 1, 0], f)); return { f, r, u: cross(f, r) }; })();
export { eyeFrame };
const eyeHole = ell(face(add(EYE.at, EYE.look.map((v) => v * 1.0))), [1.4, 1.3, 1.8], { dir: EYE.look });
const mouthTop = cone(face([0, -2.9, 2.6]), face([0, -2.7, 7.8]), 1.25, 1.05);
const mouthFloor = cone(turnJaw([0, -1.6, 3]), turnJaw([0, -2.0, 7.0]), 1.2, 0.85);

function headDist(x, y, z) {
  const hz = z - HEAD[2];
  let d = fold(skull, x, y, z);
  const j = fold(jaw, x, y, z);
  const ex = x - HEAD[0] - EYE.at[0], ey = y - HEAD[1] - EYE.at[1], ez = hz - EYE.at[2];
  d = smax(d, -dist(mouthTop, x, y, z), 0.5);
  const low = smax(j, -dist(mouthFloor, x, y, z), 0.5);
  d = smin(d, low, mix(2.4, 0.12, smooth(1.2, 4.6, hz)));
  d = smin(d, fold(ear, x, y, z), 0.9);
  d = smax(d, -dist(eyeHole, x, y, z), 0.3);
  d = smax(d, -(len(ex, ey, ez) - EYE.r * 0.96), 0.12);
  return d;
}

/** Distance from a point to his skin. Negative inside. */
export function skin(x, y, z) {
  x = Math.abs(x);
  let d = fold(torso, x, y, z);
  d = smin(d, fold(shoulder, x, y, z), 3.2);
  d = smin(d, fold(thigh, x, y, z), 3.2);
  if (y < 32) {
    let f = fold(foreleg, x, y, z), h = fold(hindleg, x, y, z);
    if (y < 8) { f = smin(f, fold(pawF, x, y, z), 1.2); h = smin(h, fold(pawH, x, y, z), 1.2); }
    d = smin(smin(d, f, 2.4), h, 2.6);
  }
  if (z < -14) d = smin(d, fold(tailForm, x, y, z), 2.6);
  if (y > 40 && z > 12) d = smin(d, headDist(x, y, z), 3);
  return d;
}

/** Every form that carries fur and bones, for working out what belongs where. */
export const FORMS = [...torso, ...shoulder, ...foreleg, ...pawF, ...thigh, ...hindleg, ...pawH, ...tailForm, ...skull, ...jaw, ...ear];
for (const s of [...pawF, ...pawH]) s.paw = 1;
for (const s of ear) s.ear = 1;
for (const s of skull) s.head = 1;
for (const s of jaw) s.jaw = 1;
for (const s of tailForm) s.tail = 1;
for (const s of [...foreleg, ...hindleg]) s.leg = 1;

/** The bones a form hands a point to, as [bone, share]. */
export function bonesOf(s, x, y, z, side) {
  const ax = Math.abs(x);
  if (s.on) return s.on(ax, y, z);
  const j = s.mid ?? s.bones;
  if (Array.isArray(j)) return [[B[j[0] + side], 1]];
  const d = [j.b[0] - j.a[0], j.b[1] - j.a[1], j.b[2] - j.a[2]];
  const t = ((ax - j.a[0]) * d[0] + (y - j.a[1]) * d[1] + (z - j.a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2);
  const f = smooth(j.from, j.to, t), sfx = s.mid ? "" : side;
  return [[B[j.up + sfx], 1 - f], [B[j.low + sfx], f]];
}

/* ------------------------------------------------- parts made on their own */

const NOSE = [0, 0.62, 10.05];
const n = (x, y, z) => face([NOSE[0] + x, NOSE[1] + y, NOSE[2] + z]);
const noseForms = [
  ell(n(0, 0, 0), [1.34, 0.9, 0.95], { k: 0.4 }),
  ell(n(0, 0.38, -0.55), [1.05, 0.56, 1.05], { k: 0.5 }),
  ell(n(0, -0.62, 0.1), [0.72, 0.6, 0.62], { k: 0.5 }),
  ell(n(0.76, -0.02, 0.2), [0.56, 0.63, 0.68], { k: 0.3 }),
];
const nostril = [
  ell(n(0.54, 0.02, 0.95), [0.27, 0.3, 0.52], { k: 0.15 }),
  cone(n(0.64, -0.07, 0.9), n(1.4, -0.27, 0.38), 0.18, 0.07, { k: 0.2 }),
];
const groove = cone(n(0, 0.0, 1.1), n(0, -1.3, 0.72), 0.07, 0.09);
export function nose(x, y, z) {
  x = Math.abs(x);
  let d = fold(noseForms, x, y, z);
  d = smax(d, -fold(nostril, x, y, z), 0.14);
  return smax(d, -dist(groove, x, y, z), 0.1);
}
export const noseBox = [n(-2, -1.5, -1.9), n(2, 1.3, 1.5)];
export const places = { face, turnJaw, earAt, J, NECK, mouthTop, mouthFloor };
export { add, cross, mix, len };
