// Turns the shape into one file the page can load: a skin with bones, and for
// every point of it how long the coat is there, which way it lies and which of
// his colours it has.  node tools/sculpt.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier as M } from "meshoptimizer";
import { add, B, BONES, bonesOf, clamp, cross, dist, EAR, EYE, eyeFrame, FORMS, HEAD, JAW_OPEN, len, mix, norm, nose, noseBox, places, rad, skin, smooth } from "./shape.mjs";

await M.ready;
const t0 = Date.now();
const say = (m) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s`.padStart(6), m);

/* ------------------------------------------------------ shape to triangles */

function nets(f, lo, hi, h) {
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
  const D = new Float32Array(nx * ny * nz), S = 8;
  for (let c = 0; c < nz; c += S) for (let b = 0; b < ny; b += S) for (let a = 0; a < nx; a += S) {
    const d = f(lo[0] + (a + S / 2) * h, lo[1] + (b + S / 2) * h, lo[2] + (c + S / 2) * h);
    const far = Math.abs(d) > S * h * 0.87 * 1.7 + 0.3;
    for (let k = c; k < Math.min(c + S, nz); k++) for (let j = b; j < Math.min(b + S, ny); j++) for (let i = a; i < Math.min(a + S, nx); i++)
      D[i + nx * (j + ny * k)] = far ? Math.sign(d) : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  }
  const id = new Int32Array(D.length).fill(-1), P = [], I = [];
  const step = [1, nx, nx * ny];
  const ends = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [4, 5], [4, 6], [3, 7], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k);
    const v = [D[o], D[o + 1], D[o + nx], D[o + nx + 1], D[o + step[2]], D[o + step[2] + 1], D[o + step[2] + nx], D[o + step[2] + nx + 1]];
    let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m |= 1 << q;
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of ends) {
      if (v[a] < 0 === v[b] < 0) continue;
      const t = v[a] / (v[a] - v[b]);
      x += mix(a & 1, b & 1, t); y += mix((a >> 1) & 1, (b >> 1) & 1, t); z += mix(a >> 2, b >> 2, t); n++;
    }
    id[o] = P.length / 3;
    P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + nx * (j + ny * k);
    for (let a = 0; a < 3; a++) {
      const p = D[o] < 0, q = D[o + step[a]] < 0;
      if (p === q) continue;
      const u = step[(a + 1) % 3], v = step[(a + 2) % 3];
      const [c0, c1, c2, c3] = [id[o], id[o - u], id[o - u - v], id[o - v]];
      if (p) I.push(c0, c1, c2, c0, c2, c3); else I.push(c0, c2, c1, c0, c3, c2);
    }
  }
  return { P: new Float32Array(P), I: new Uint32Array(I) };
}

const grad = (f, x, y, z, e) => [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)].map((v) => v / (2 * e));
function settle(f, P, e, times = 3) {
  for (let i = 0; i < P.length; i += 3) for (let t = 0; t < times; t++) {
    const d = f(P[i], P[i + 1], P[i + 2]), g = grad(f, P[i], P[i + 1], P[i + 2], e), q = clamp(d / Math.max(0.2, g[0] ** 2 + g[1] ** 2 + g[2] ** 2), -e * 3, e * 3);
    for (let a = 0; a < 3; a++) P[i + a] -= g[a] * q;
  }
}
const normals = (f, P, e) => { const N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) N.set(norm(grad(f, P[i], P[i + 1], P[i + 2], e)), i); return N; };

/** Fewer triangles, with more kept where `care` says it matters. */
function thin({ P, I }, N, target, care) {
  const Q = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) { const c = care(P[i], P[i + 1], P[i + 2]); for (let a = 0; a < 3; a++) Q[i + a] = P[i + a] * c; }
  const A = new Float32Array(N.length);
  for (let i = 0; i < N.length; i += 3) { const c = care(P[i], P[i + 1], P[i + 2]); for (let a = 0; a < 3; a++) A[i + a] = N[i + a] * c; }
  const [J] = M.simplifyWithAttributes(I, Q, 3, A, 3, [0.012, 0.012, 0.012], null, target * 3, 1, ["RegularizeLight"]);
  const used = new Set(J), [remap, count] = M.compactMesh(J);
  const P2 = new Float32Array(count * 3);
  for (const i of used) P2.set(P.subarray(i * 3, i * 3 + 3), remap[i] * 3);
  return { P: P2, I: J };
}

/* -------------------------------------------------------------- the parts */

const parts = [];
const part = (kind, P, N, I, more) => { parts.push({ kind, P, N, I, ...more }); say(`${kind}: ${P.length / 3} points, ${I.length / 3} triangles`); };

{
  const raw = nets(skin, [-16.5, -0.9, -60], [16.5, 68.5, 44], 0.2);
  say(`raw skin ${raw.P.length / 3} points`);
  settle(skin, raw.P, 0.05, 2);
  const N = normals(skin, raw.P, 0.06);
  const near = (x, y, z) => len(x, y - HEAD[1], z - HEAD[2] - 2.5);
  const t = thin(raw, N, 19000, (x, y, z) => 1 + 1.5 * smooth(15, 9, near(x, y, z)) + 0.5 * smooth(8, 4, y));
  settle(skin, t.P, 0.04, 3);
  part("skin", t.P, normals(skin, t.P, 0.06), t.I);
}
{
  const raw = nets(nose, ...noseBox, 0.07);
  settle(nose, raw.P, 0.02, 2);
  const t = thin(raw, normals(nose, raw.P, 0.03), 1500, () => 1);
  settle(nose, t.P, 0.02, 2);
  part("nose", t.P, normals(nose, t.P, 0.03), t.I);
}

/** A sheet of rows and columns, closed round if asked. */
function sheet(rows, cols, at, o = {}) {
  const P = [], I = [], w = o.round ? cols : cols + 1;
  for (let r = 0; r <= rows; r++) for (let c = 0; c < w; c++) P.push(...at(r / rows, c / cols, r, c));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * w + c, b = r * w + ((c + 1) % w), d = a + w, e = b + w;
    if (o.flip) I.push(a, b, d, b, e, d); else I.push(a, d, b, b, d, e);
  }
  return { P: new Float32Array(P), I: new Uint32Array(I) };
}
function faceNormals({ P, I }) {
  const N = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map((i) => P.subarray(i * 3, i * 3 + 3));
    const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    for (const i of [I[t], I[t + 1], I[t + 2]]) for (let k = 0; k < 3; k++) N[i * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.set(norm([N[i], N[i + 1], N[i + 2]]), i);
  return N;
}
const mirror = ({ P, I }, s) => s > 0 ? { P, I } : { P: P.map((v, i) => (i % 3 === 0 ? -v : v)), I: I.map((_, i) => I[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]) };

// Eyelids: pieces of a ball a little bigger than the eye. Turning them about the corners of the eye shuts it.
for (const [side, s] of [["L", 1], ["R", -1]]) for (const up of [1, -1]) {
  const { f, r, u } = eyeFrame, E = add(HEAD, EYE.at);
  const edge = (a) => up > 0 ? 36 - 9 * a * a - 6 * a : 31 - 9 * a * a + 3 * a;
  const g = sheet(9, 22, (v, h, row) => {
    const a = h * 2 - 1, phi = rad(a * 84);
    const lam = rad(edge(a) + [0, 0, 3.5, 9, 18, 30, 45, 62, 80, 98][row]);
    const R = EYE.r + [-0.03, 0.09, 0.15, 0.13, 0.12, 0.12, 0.12, 0.1, 0.06, 0][row];
    return [0, 1, 2].map((i) => E[i] + R * (Math.sin(phi) * r[i] + Math.cos(phi) * (Math.cos(lam) * f[i] + up * Math.sin(lam) * u[i])));
  }, { flip: up > 0 });
  const m = mirror(g, s), N = faceNormals(m);
  part("lid", m.P, N, m.I, { bone: B[(up > 0 ? "lidU" : "lidL") + side], row: (i) => Math.floor(i / 23), up });
}

// Tongue, lying in the lower jaw.
{
  const g = sheet(24, 14, (u, h) => {
    const v = 1 - (1 - u) ** 1.5, z = mix(1.2, 7.3, v), a = h * 2 * Math.PI;
    const w = 1.12 * (1 + 0.12 * Math.sin(v * 3)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.8) / 0.2) ** 2)) + 0.001;
    const top = Math.max(0, Math.sin(a)), c = Math.cos(a);
    return places.turnJaw([w * c, -2.28 + 0.3 * Math.sin(a) * (w > 0.05 ? 1 : 0) - 0.16 * top * Math.exp(-((c / 0.22) ** 2)), z]);
  }, { round: true, flip: true });
  part("tongue", g.P, faceNormals(g), g.I, { v: (i) => 1 - (1 - Math.floor(i / 14) / 24) ** 1.5 });
}

// Teeth and claws: small curved cones.
const spike = (at, to, r, bend = [0, 0, 0]) => {
  const d = norm([0, 1, 2].map((i) => to[i] - at[i])), x = norm(cross(d, [0.3, 0.2, 1])), y = cross(d, x);
  return sheet(4, 7, (v, h) => {
    const a = h * 2 * Math.PI, w = r * Math.sqrt(1 - v ** 1.6 * 0.998);
    return [0, 1, 2].map((i) => mix(at[i], to[i], v) + bend[i] * v * v + w * (Math.cos(a) * x[i] + Math.sin(a) * y[i]));
  }, { round: true, flip: false });
};
for (const s of [1, -1]) {
  const low = (x, y, z) => places.turnJaw([x * s, y, z]), high = (x, y, z) => places.face([x * s, y, z]);
  const teeth = [
    [high(1.15, -1.9, 7.9), high(1.22, -3.0, 8.15), 0.24, "head"],
    ...[0.16, 0.44, 0.7].map((x, i) => [high(x, -1.8, 9.1 - i * 0.16), high(x, -2.42, 9.2 - i * 0.16), 0.14, "head"]),
    ...[6.4, 5.4, 4.4].map((z, i) => [high(1.5 + i * 0.1, -1.9, z), high(1.48 + i * 0.1, -2.75, z), 0.3, "head"]),
    ...[5.9, 4.9, 4.0].map((z, i) => [low(1.15 + i * 0.1, -2.5, z), low(1.18 + i * 0.1, -2.02, z), 0.24, "jaw"]),
  ];
  for (const [a, b, r, bone] of teeth) { const g = spike(a, b, r); parts.push({ kind: "tooth", P: g.P, N: faceNormals(g), I: g.I, bone: B[bone] }); }
  for (const [toes, z] of [["toesF", 13.9], ["toesH", -20.6]]) for (const [dx, dz] of [[-1.76, 4.15], [-0.64, 5.1], [0.64, 5.1], [1.76, 4.15]]) {
    const g = spike([(6.3 + dx) * s, 1.55, z + dz], [(6.3 + dx * 1.08) * s, 0.75, z + dz + 1.05], 0.27, [0, -0.15, 0]);
    parts.push({ kind: "claw", P: g.P, N: faceNormals(g), I: g.I, bone: B[toes + (s > 0 ? "L" : "R")] });
  }
}

// Collar: a band laid round the neck, just outside the skin.
const COLLAR = (() => {
  const [a, b] = places.NECK, ax = norm([0, b[1] - a[1], b[2] - a[2]]);
  const tilt = rad(-9), axis = [0, ax[1] * Math.cos(tilt) - ax[2] * Math.sin(tilt), ax[1] * Math.sin(tilt) + ax[2] * Math.cos(tilt)];
  return { at: [0, mix(a[1], b[1], 0.56), mix(a[2], b[2], 0.56)], axis, front: [0, -axis[2], axis[1]] };
})();
const collarOff = (p) => (p[0] - COLLAR.at[0]) * COLLAR.axis[0] + (p[1] - COLLAR.at[1]) * COLLAR.axis[1] + (p[2] - COLLAR.at[2]) * COLLAR.axis[2];
{
  const rows = [[-0.85, 0.3], [-0.9, 0.62], [-0.72, 0.74], [0, 0.76], [0.72, 0.74], [0.9, 0.62], [0.85, 0.3]], n = 72;
  const reach = Array.from({ length: n }, (_, c) => {
    const a = (c / n) * 2 * Math.PI, d = [0, 1, 2].map((i) => Math.sin(a) * [1, 0, 0][i] + Math.cos(a) * COLLAR.front[i]);
    let t = 2; while (t < 16 && skin(COLLAR.at[0] + d[0] * t, COLLAR.at[1] + d[1] * t, COLLAR.at[2] + d[2] * t) < 0) t += 0.03;
    return { t, d };
  });
  const even = (c) => { let s = 0, w = 0; for (let k = -5; k <= 5; k++) { const q = 6 - Math.abs(k); s += q * reach[(c + k + n) % n].t; w += q; } return Math.max(s / w, reach[c].t); };
  const g = sheet(rows.length - 1, n, (v, h, r, c) => {
    const [o, out] = rows[r], t = even(c % n) + out;
    return [0, 1, 2].map((i) => COLLAR.at[i] + COLLAR.axis[i] * o + reach[c % n].d[i] * t);
  }, { round: true, flip: true });
  part("collar", g.P, faceNormals(g), g.I);
  COLLAR.hang = [0, 1, 2].map((i) => COLLAR.at[i] - COLLAR.axis[i] * 0.7 + COLLAR.front[i] * (even(0) + 0.9));
  BONES[B.tag].at = COLLAR.hang;
}

/* ------------------------------------------------------ what goes where */

const KIND = { skin: 0, nose: 1, lid: 2, tongue: 3, tooth: 4, claw: 5, collar: 6 };
const count = parts.reduce((a, p) => a + p.P.length / 3, 0), tris = parts.reduce((a, p) => a + p.I.length / 3, 0);
const out = {
  position: new Float32Array(count * 3), normal: new Int8Array(count * 4), flow: new Int8Array(count * 4),
  bones: new Uint8Array(count * 4), weights: new Uint8Array(count * 4),
  tone: new Uint8Array(count * 4), // light, dark, points, shade
  coat: new Uint8Array(count * 4), // length, width, thickness, bare
  more: new Uint8Array(count * 4), // mouth, kind, warm, -
  index: new Uint16Array(tris * 3),
};
if (count > 65535) throw new Error("too many points");

/** How open a point is to the sky around it, from 0 to 1. */
function open(p, n, reach = 7) {
  let s = 0, w = 0;
  for (let i = 1; i <= 6; i++) {
    const h = (reach * i) / 6, k = 1 / i;
    s += k * clamp(Math.max(0, skin(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h); w += k;
  }
  return s / w;
}

function describe(p, n) {
  const [x, y, z] = p, side = x >= 0 ? "L" : "R", ax = Math.abs(x), sg = x >= 0 ? 1 : -1;
  const ds = FORMS.map((s) => dist(s, ax, y, z)), low = Math.min(...ds);
  const W = new Float32Array(BONES.length), flow = [0, 0, 0];
  const r = { long: 0, leg: 0, paw: 0, ear: 0, head: 0, jaw: 0, tail: 0, pad: 0 };
  let sum = 0;
  FORMS.forEach((s, i) => {
    const w = Math.exp(-(ds[i] - low) / (s.head || s.jaw || s.paw || s.ear ? 0.3 : 0.9));
    if (w < 0.004) return;
    sum += w;
    const both = ax < 1.6 && !s.on ? smooth(-1.6, 1.6, x) : x >= 0 ? 1 : 0;
    if (both > 0) for (const [b, k] of bonesOf(s, x, y, z, "L")) W[b] += w * k * both;
    if (both < 1) for (const [b, k] of bonesOf(s, x, y, z, "R")) W[b] += w * k * (1 - both);
    const f = norm(s.flow);
    flow[0] += w * f[0] * sg * smooth(0, 0.8, ax); flow[1] += w * f[1]; flow[2] += w * f[2];
    r.long += w * s.long;
    for (const k of ["leg", "paw", "ear", "head", "jaw", "tail", "pad"]) if (s[k]) r[k] += w;
  });
  for (const k in r) r[k] /= sum;
  for (let b = 0; b < W.length; b++) W[b] /= sum;
  const h = [ax - HEAD[0], y - HEAD[1], z - HEAD[2]]; // from the middle of the head
  const face = r.head + r.jaw, e = [h[0] - EYE.at[0], h[1] - EYE.at[1], h[2] - EYE.at[2]], eye = len(...e);
  const away = norm(e), pull = face * 2.2 * Math.exp(-(((eye - EYE.r) / 0.9) ** 2));
  flow[0] += pull * away[0] * sg; flow[1] += pull * away[1]; flow[2] += pull * away[2] * 0.3;

  // Brows, the one part of his face that says the most.
  const brow = face * Math.exp(-(len(h[0] - 2.3, h[1] - 3.15, h[2] - 4.9) ** 2) / 1.5);
  if (brow > 0.02) { const b = B["brow" + side]; for (let i = 0; i < W.length; i++) W[i] *= 1 - brow * 0.9; W[b] += brow * 0.9; }

  // Coat length.
  let long = r.long;
  const back = clamp(-n[2]), under = clamp(-n[1]), body = clamp(1 - face - r.ear - r.leg - r.paw - r.tail);
  long += r.leg * 2.2 * smooth(0.35, 0.95, back) * smooth(7, 15, y); // feathers behind the legs
  long += body * 2.2 * smooth(0.3, 0.9, back) * smooth(40, 30, y) * smooth(-14, -20, z);
  long += r.tail * 2.6 * smooth(-0.2, 0.7, under);
  long += r.ear * 0.9 * smooth(6, 9, (h[0] - EAR.at[0]) * EAR.along[0] + (h[1] - EAR.at[1]) * EAR.along[1]);
  const off = collarOff(p), neck = smooth(0.6, 0.2, face) * smooth(12, 17, z) * smooth(33, 38, y);
  long *= 1 - neck * 0.78 * smooth(1.9, 0.9, Math.abs(off));
  long *= 1 - neck * 0.74 * smooth(0.3, 1.0, off) * smooth(7, 3, off);

  // Bare places: rims of the eyes, lips, the inside of the mouth. Short hair under the paws.
  const top = Math.abs(dist(places.mouthTop, ax, y, z)), floor = Math.abs(dist(places.mouthFloor, ax, y, z));
  const hollow = Math.min(top, floor);
  const throat = smooth(1.45, 1.1, h[0]) * smooth(1.4, 1.0, hollow) * smooth(5.4, 4.6, h[2]); // the wall at the back, between tongue and palate
  const mouth = face * Math.max(smooth(0.3, 0.08, hollow), throat) * smooth(0.3, 1.1, h[2]);
  const lips = face * smooth(0.55, 0.3, hollow) * smooth(1.6, 2.8, h[2]);
  const rim = face * smooth(0.16, 0.06, eye - EYE.r);
  const sole = r.paw * smooth(0.35, 0.75, under) * smooth(1.5, 0.9, y);
  const snout = face * smooth(1.35, 1.0, len(h[0] * 0.9, h[1] - 0.55, h[2] - 10.15));
  const bare = clamp(Math.max(mouth, lips, rim, snout)); long = mix(long, 0.28, sole);
  long = mix(long, Math.min(long, 0.26), face * smooth(1.1, 0.45, eye - EYE.r)); long = mix(long, Math.min(long, 0.13), face * smooth(0.45, 0.25, eye - EYE.r));
  long = mix(long, Math.min(long, 0.28), face * smooth(1.7, 0.9, hollow) * smooth(2, 3.4, h[2]));

  // Colour. Light: cream. Dark: the deeper shade on ears and back. Points: the
  // places that are tan on a black dog and white on a street dog.
  const chest = smooth(12, 20, z) * smooth(47, 38, y) * smooth(0.1, 0.8, n[2] - Math.abs(n[0]) * 0.25) * body;
  const belly = body * smooth(0.1, 0.75, under);
  const inner = r.leg * smooth(0.1, 0.8, -n[0] * sg);
  const pants = body * smooth(-15, -21, z) * smooth(0.1, 0.8, back) * smooth(42, 34, y);
  const muzzle = face * smooth(5.6, 7.6, h[2] - 0.25 * Math.max(0, h[1]));
  const cheek = face * smooth(-0.5, -3, h[1]) * smooth(-1, 3, h[2]);
  const chin = r.jaw, tailUnder = r.tail * smooth(-0.3, 0.8, under);
  const light = clamp(Math.max(chest, belly * 0.95, inner * 0.8, pants * 0.85, muzzle * 0.62, cheek * 0.5, chin * 0.7, tailUnder * 0.9, r.paw * 0.6, r.leg * 0.3, face * 0.1 * smooth(2.4, 1.7, eye)));
  const saddle = body * smooth(0.25, 0.9, n[1]) * smooth(46, 40, 50 - y);
  const dark = clamp(Math.max(r.ear * (0.45 + 0.5 * smooth(5, 10, h[0])), saddle * 0.55, face * 0.28 * smooth(1.6, 0.2, ax) * smooth(3, 7, h[2]) * smooth(0.2, 0.8, n[1])));
  const spot = face * smooth(0.95, 0.55, len(h[0] - 2.35, (h[1] - 3.2) * 1.2, h[2] - 4.9));
  const points = clamp(Math.max(spot, face * smooth(4.6, 5.8, h[2]) * smooth(1.5, 0.4, h[1]), chin, cheek * 0.8, chest * smooth(2.0, 4.0, ax + (36 - y) * 0.2), r.leg * smooth(19, 14, y), r.paw, pants * 0.7, tailUnder * 0.5, belly * 0.5));
  return { W, flow, long, bare, mouth, light, dark, points, r, face, lips, snout };
}

let at = 0, io = 0;
for (const q of parts) {
  const n = q.P.length / 3, info = [];
  for (let i = 0; i < n; i++) {
    const p = [...q.P.subarray(i * 3, i * 3 + 3)], nn = [...q.N.subarray(i * 3, i * 3 + 3)];
    info.push({ p, n: nn, ...(q.kind === "skin" || q.kind === "collar" ? describe(p, nn) : { W: null, flow: [0, 0, -1], long: 0, bare: 1, mouth: 0, light: 0, dark: 0, points: 0, r: {}, face: 0 }) });
  }
  if (q.kind === "skin") {
    // Let bones share the skin more evenly, except on the head, and comb the coat smooth.
    const near = Array.from({ length: n }, () => new Set());
    for (let t = 0; t < q.I.length; t += 3) for (let a = 0; a < 3; a++) { near[q.I[t + a]].add(q.I[t + ((a + 1) % 3)]); near[q.I[t + ((a + 1) % 3)]].add(q.I[t + a]); }
    for (let pass = 0; pass < 14; pass++) {
      const next = info.map((v, i) => {
        const k = 0.5 * (1 - smooth(0.15, 0.6, v.face)) * (1 - 0.7 * v.r.ear), W = new Float32Array(v.W.length), m = near[i].size;
        for (const j of near[i]) for (let b = 0; b < W.length; b++) W[b] += info[j].W[b] / m;
        return v.W.map((w, b) => mix(w, W[b], k));
      });
      info.forEach((v, i) => (v.W = next[i]));
    }
    for (const v of info) v.flow = flat(v.flow, v.n);
    for (let pass = 0; pass < 5; pass++) {
      const next = info.map((v, i) => { const s = [...v.flow]; for (const j of near[i]) for (let a = 0; a < 3; a++) s[a] += info[j].flow[a] * 0.5; return flat(s, v.n); });
      info.forEach((v, i) => (v.flow = next[i]));
    }
  }
  info.forEach((v, i) => {
    const o = at + i, W = v.W;
    out.position.set(v.p.map((c) => c / 100), o * 3);
    out.normal.set([...v.n.map((c) => Math.round(c * 127)), 0], o * 4);
    let light = v.light, bare = v.bare, long = v.long, wide = 0, thick = 0, warm = 0;
    let bones = [[0, 1]];
    if (W) bones = [...W].map((w, b) => [b, w]).filter(([, w]) => w > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4);
    else if (q.kind === "nose") bones = [[B.head, 1]];
    else if (q.kind === "tongue") {
      const t = q.v(i), a = smooth(0.15, 0.5, t), b = smooth(0.5, 0.78, t), c = smooth(0.74, 0.98, t);
      bones = [[B.jaw, 1 - a], [B.tongue1, a * (1 - b)], [B.tongue2, b * (1 - c)], [B.tongue3, b * c]];
    } else bones = [[q.bone, 1]];
    if (q.kind === "lid") {
      const row = q.row(i);
      bare = row < 2 ? 1 : row === 2 ? 0.7 : 0; long = row >= 2 ? 0.2 : 0; light = 0.05; v.flow = flat([0, q.up, -0.3], v.n);
      v.face = 1;
    }
    const sum = bones.reduce((a, [, w]) => a + w, 0);
    let left = 255;
    bones.forEach(([b, w], k) => { const u = k === bones.length - 1 ? left : Math.round((w / sum) * 255); left -= u; out.bones[o * 4 + k] = b; out.weights[o * 4 + k] = u; });
    // Fine hair on the face, broader locks on the body.
    const fine = Math.max(v.face, (v.r.paw ?? 0) * 0.7);
    wide = mix(0.235, 0.088, fine); wide = mix(wide, 0.15, (v.r.ear ?? 0) * 0.9); wide = mix(wide, 0.15, (v.r.leg ?? 0) * 0.9);
    thick = mix(0.262, 0.122, fine); thick = mix(thick, 0.18, (v.r.ear ?? 0) * 0.9); thick = mix(thick, 0.19, (v.r.leg ?? 0) * 0.9); // spacing
    const lift = mix(mix(mix(20, 12, fine), 15, v.r.leg ?? 0), 30, v.r.tail ?? 0) / 90;
    out.flow.set([...v.flow.map((c) => Math.round(clamp(c, -1, 1) * 127)), Math.round(lift * 127)], o * 4);
    const shade = q.kind === "skin" ? open(v.p, v.n) : q.kind === "collar" ? 0.85 : 1;
    const byte = (k) => Math.round(clamp(k) * 255);
    out.tone.set([byte(light), byte(v.dark), byte(v.points), byte(shade)], o * 4);
    out.coat.set([byte(long / 8), byte(wide / 0.5), byte(thick / 0.5), byte(bare)], o * 4);
    out.more.set([byte(v.mouth), KIND[q.kind], byte(warm), q.kind === "lid" ? q.row(i) * 25 : 0], o * 4);
  });
  for (let i = 0; i < q.I.length; i++) out.index[io + i] = q.I[i] + at;
  q.from = io; q.size = q.I.length; io += q.I.length; at += n;
}
function flat(f, n) { const d = f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; const r = [f[0] - d * n[0], f[1] - d * n[1], f[2] - d * n[2]]; return len(...r) < 1e-4 ? norm(cross(n, [1, 0, 0.1])) : norm(r); }

/* ------------------------------------------------------------- one file */

const cm = (p) => p.map((v) => +(v / 100).toFixed(5));
// Lines in the face that the mesh is too coarse for: the corners of the mouth, and the one under the nose.
const onSkin = (p) => { let q = [...p]; for (let k = 0; k < 12; k++) { const e = 0.02, d = skin(...q), g = norm([0, 1, 2].map((i) => { const a = [...q], b = [...q]; a[i] += e; b[i] -= e; return skin(...a) - skin(...b); })); q = q.map((v, i) => v - g[i] * d); } return q; };
const line = (pts, r) => { const s = pts.map((p) => onSkin(places.face(p))); return s.slice(1).map((b, i) => [...cm(s[i]), r[i] / 100, ...cm(b), r[i + 1] / 100]); };
const creases = [...line([[2.3, -3.3, 5.0], [3.0, -3.1, 4.3], [3.6, -2.8, 4.0], [4.05, -2.35, 3.85], [4.3, -1.85, 3.8]], [0.13, 0.13, 0.12, 0.09, 0.04]), ...line([[0, -0.7, 10.2], [0, -1.5, 10.1], [0, -2.5, 9.7]], [0.09, 0.08, 0.07])];
say(`lines in the face ${creases.map((c) => c.slice(0, 3).map((v, i) => (v * 100 - HEAD[i]).toFixed(1)).join(" ")).join(" | ")}`);
// The pads under his paws: one broad one and four toes.
const pads = [13.9, -20.6].flatMap((z) => [[[5.5, 0.2, z + 0.5], [7.1, 0.2, z + 0.5], 0.84], ...[[-1.74, 2.6], [-0.62, 3.55], [0.62, 3.55], [1.74, 2.6]].map(([x, d]) => [[6.3 + x, 0.25, z + d], [6.3 + x, 0.25, z + d + 0.6], 0.48])]).map(([a, b, r]) => [...cm(a), r / 100, ...cm(b), r / 100]);
const head = { creases, pads, bones: BONES.map((b) => ({ name: b.name, parent: b.parent ? B[b.parent] : -1, at: cm(b.at) })), head: cm(HEAD), jawOpen: JAW_OPEN, eye: { at: cm(add(HEAD, EYE.at)), r: EYE.r / 100, look: EYE.look }, collar: { hang: cm(COLLAR.hang), front: COLLAR.front, axis: COLLAR.axis }, count, skin: [parts[0].from, parts[0].size], lids: [parts[2].from, parts.slice(2, 6).reduce((a, p) => a + p.size, 0)], data: {} };
let offset = 0;
const chunks = [];
for (const [k, a] of Object.entries(out)) { head.data[k] = { type: a.constructor.name, offset, length: a.length }; chunks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); offset += a.byteLength; const pad = (4 - (offset % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); offset += pad; } }
let text = JSON.stringify(head); while ((Buffer.byteLength(text) + 4) % 4) text += " ";
const size = Buffer.alloc(4); size.writeUInt32LE(Buffer.byteLength(text));
mkdirSync(new URL("../page/", import.meta.url), { recursive: true });
const file = Buffer.concat([size, Buffer.from(text), ...chunks]);
writeFileSync(new URL("../page/dog.json", import.meta.url), JSON.stringify({ dog: Buffer.from(file).toString("base64") }));
say(`dog.json, before packing ${(file.length / 1024).toFixed(0)} KB, ${count} points, ${tris} triangles, ${BONES.length} bones`);
