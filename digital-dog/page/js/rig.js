// His skeleton. Takes one plain list of numbers (how high the hips are, how far
// the jaw is open...) and four paws, and works out where every bone goes.
// Lengths are metres, angles are degrees. Up, left and forwards are positive.
import { Matrix4, Quaternion, Vector3 } from "three";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), D = Math.PI / 180;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const tmp = Array.from({ length: 12 }, () => new Quaternion());
/** Nose up, turn left, tilt to the left, in one go. */
const turn = (up, left = 0, tilt = 0, q = new Quaternion()) =>
  q.setFromAxisAngle(Y, left * D).multiply(tmp[0].setFromAxisAngle(X, -up * D)).multiply(tmp[1].setFromAxisAngle(Z, tilt * D));

/** The body at rest, standing. Every pose is a list of differences from this. */
export const STAND = {
  hipsX: 0, hipsY: 0.333, hipsZ: -0.17, pitch: 0, roll: 0, hipsYaw: 0, hipsRoll: 0,
  arch: 0, bend: 0, twist: 0, chestRoll: 0, breath: 0,
  scap: 0, neck: 4, neckOut: 0,
  foreX: 0.063, foreZ: 0.158, foreY: 0.025, foreLay: 104.7, foreDroop: 0,
  hindX: 0.064, hindZ: -0.196, hindY: 0.025, hindLay: 107.6, hindDroop: 0,
  knees: 0.15, kneeUp: 0.1, air: 0, // where the knees point: out, and up
  pawL: 0, // left front paw offered, 0 to 1
  tail: 12, tailCurl: 5, wag: 0, wagRate: 0,
  jaw: 0, tongue: 0, blink: 0, squint: 0, brow: 0, sad: 0, earBack: 0, earUp: 0, sniff: 0,
};

export const POSES = {
  stand: {},
  sit: { hipsY: 0.112, hipsZ: -0.105, pitch: 49, arch: 15, neck: -10, foreZ: 0.155, foreX: 0.058, hindX: 0.088, hindZ: 0.004, hindLay: 176, knees: 0.42, kneeUp: 0.12, tail: -4, tailCurl: 2 },
  down: { hipsY: 0.118, hipsZ: -0.14, pitch: 5, arch: -3, scap: 0.035, neck: 6, foreX: 0.072, foreZ: 0.352, foreY: 0.022, foreLay: 174, hindX: 0.108, hindZ: -0.078, hindLay: 177, knees: 0.62, kneeUp: 0.16, tail: -2, tailCurl: 2 },
  sleep: { hipsY: 0.108, hipsZ: -0.14, pitch: 2, hipsRoll: 10, arch: 3, scap: 0.04, neck: -66, foreX: 0.07, foreZ: 0.36, foreY: 0.022, foreLay: 175, hindX: 0.11, hindZ: -0.075, hindLay: 178, knees: 0.66, kneeUp: 0.14, tail: -6, tailCurl: 1, blink: 1 },
  bow: { hipsY: 0.348, hipsZ: -0.2, pitch: -30, arch: -12, scap: 0.02, neck: 34, foreX: 0.085, foreZ: 0.27, foreY: 0.022, foreLay: 172, hindX: 0.074, hindZ: -0.235, hindLay: 104, tail: 52, tailCurl: 10 },
  belly: { hipsY: 0.118, hipsZ: -0.15, pitch: -2, roll: 172, arch: 8, scap: 0.0, neck: -8, air: 1, knees: 0.9, tail: 0, tailCurl: 0 },
};
for (const k in POSES) POSES[k] = { ...STAND, ...POSES[k] };

/** How much bigger the head is than it was sculpted. */
export const BIG = 1.2;
/** And how much shorter and thicker the legs are. */
const SHORT = 0.87, THICK = 1.05;

export class Rig {
  constructor(head) {
    this.head = head;
    this.bind = head.bones.map((b) => V(...b.at));
    this.up = head.bones.map((b) => b.parent);
    this.id = Object.fromEntries(head.bones.map((b, i) => [b.name, i]));
    this.p = this.bind.map((b) => b.clone());
    this.q = this.bind.map(() => new Quaternion());
    this.size = this.bind.map(() => V(1, 1, 1));
    this.out = new Float32Array(this.bind.length * 12);
    this.step = this.bind.map((b, i) => (this.up[i] < 0 ? b.clone() : b.clone().sub(this.bind[this.up[i]])));
    const big = new Set(); head.bones.forEach((b, i) => { if (b.name === "head" || big.has(b.parent)) big.add(i); });
    for (const i of big) { this.size[i].setScalar(BIG); if (this.up[i] !== this.id.neck2) this.step[i].multiplyScalar(BIG); }
    // A puppy has a short neck and big feet.
    for (const n of ["neck2", "head"]) this.step[this.id[n]].multiplyScalar(0.74);
    for (const n of ["toesFL", "toesFR", "toesHL", "toesHR"]) this.size[this.id[n]].setScalar(1.1);
    for (const s of ["L", "R"]) for (const limb of [["humerus", "forearm", "pastern", "toesF"], ["femur", "tibia", "hock", "toesH"]]) for (let i = 0; i < 3; i++) { const size = V(THICK, SHORT, THICK); this.size[this.id[limb[i] + s]].copy(size); this.step[this.id[limb[i + 1] + s]].multiply(size); }
    this.limb = {};
    for (const s of ["L", "R"]) {
      this.limb[`F${s}`] = this.chain(`humerus${s}`, `forearm${s}`, `pastern${s}`, `toesF${s}`);
      this.limb[`H${s}`] = this.chain(`femur${s}`, `tibia${s}`, `hock${s}`, `toesH${s}`);
    }
    const e = head.eye, f = V(...e.look), r = V().crossVectors(Y, f).normalize();
    this.eye = [1, -1].map((s) => ({ at: V(e.at[0] * s, e.at[1], e.at[2]).sub(this.bind[this.id.head]).multiplyScalar(BIG), look: V(f.x * s, f.y, f.z), hinge: V(r.x, r.y * s, r.z * s), gaze: V(0, 0, 1) }));
    this.ear = [0, 1].map(() => ({ swing: 0, v: 0, fore: 0, w: 0 }));
    this.headWas = V(); this.headV = V(); this.headQ = new Quaternion();
    this.tailLag = 0; this.time = 0; this.wagged = 0; this.panted = 0;
  }
  chain(a, b, c, d) {
    const A = V(), K = this.step[this.id[b]].clone(), C = K.clone().add(this.step[this.id[c]]), T = C.clone().add(this.step[this.id[d]]), dir = V().subVectors(C, A).normalize(), out = V().subVectors(K, A);
    out.addScaledVector(dir, -out.dot(dir)).normalize();
    const side = V().crossVectors(dir, out), basis = (from, to, n) => this.basis(V().subVectors(to, from).normalize(), n).invert();
    return { ids: [a, b, c, d].map((n) => this.id[n]), l: [A.distanceTo(K), K.distanceTo(C), C.distanceTo(T)], back: [basis(A, K, side), basis(K, C, side), basis(C, T, X)], flip: Math.sign(side.x) };
  }
  basis(dir, side, q = new Quaternion()) {
    const x = V().copy(side).addScaledVector(dir, -side.dot(dir)).normalize(), z = V().crossVectors(x, dir);
    return q.setFromRotationMatrix(new Matrix4().makeBasis(x, dir, z));
  }
  /** Hangs a bone on its parent, turned by `q` and moved by `off`. */
  hang(i, q, off) {
    const u = this.up[i], s = V().copy(this.step[i]); if (off) s.add(off);
    this.p[i].copy(s.applyQuaternion(this.q[u])).add(this.p[u]);
    this.q[i].copy(this.q[u]); if (q) this.q[i].multiply(q);
  }

  /** `s` is the pose, `root` where he stands and faces, `paws` FL FR HL HR, `look` the head's own direction. */
  solve(s, root, paws, look, dt) {
    const { id, p, q } = this; this.time += dt; this.wagged += dt * s.wagRate;
    const face = turn(0, root.yaw);
    p[id.pelvis].set(s.hipsX, s.hipsY, s.hipsZ).applyQuaternion(face).add(root.at);
    q[id.pelvis].copy(face).multiply(tmp[2].setFromAxisAngle(Z, (s.roll + s.hipsRoll) * D)).multiply(turn(s.pitch, s.hipsYaw));
    for (const n of ["spine1", "spine2", "chest"]) this.hang(id[n], turn(-s.arch / 3, s.bend / 3, s.twist / 3 + s.chestRoll / 3));
    const puff = 1 + s.breath * 0.02;
    this.size[id.chest].set(puff, 1 + s.breath * 0.013, 1); this.size[id.spine2].set(1 + s.breath * 0.026, 1 + s.breath * 0.016, 1); this.size[id.spine1].set(1 + s.breath * 0.016, 1, 1);

    // Head first decides where it looks; the neck shares the way there.
    const inv = tmp[3].copy(q[id.chest]).invert(), want = turn(look.up, look.left, look.tilt).multiply(tmp[4].identity());
    want.premultiply(face);
    // On his back the head goes over with the rest of him.
    if (s.air > 0) want.slerp(tmp[4].copy(q[id.chest]).multiply(turn(-18 + look.up * 0.3, look.left * 0.4, 22)), s.air * 0.9);
    const rel = V(0, 0, 1).applyQuaternion(want).applyQuaternion(inv), relUp = Math.asin(clamp(rel.y, -1, 1)) / D, relLeft = Math.atan2(rel.x, Math.max(0.05, rel.z)) / D;
    this.hang(id.neck1, turn(s.neck * 0.55 + relUp * 0.16, relLeft * 0.26), V(0, 0, s.neckOut * 0.5));
    this.hang(id.neck2, turn(s.neck * 0.45 + relUp * 0.2, relLeft * 0.3), V(0, 0, s.neckOut * 0.5));
    this.hang(id.head, null);
    q[id.head].copy(want);

    // Face.
    const H = id.head;
    this.hang(id.jaw, turn(28.5 - s.jaw * 33.5, 0));
    const t = s.tongue, pant = Math.sin(this.time * 21) * 4 * t;
    this.hang(id.tongue1, turn(-1 - t), V(0, t * 0.001, t * 0.008));
    this.hang(id.tongue2, turn(-t * 6 + pant * 0.5), V(0, t * 0.0015, t * 0.012));
    this.hang(id.tongue3, turn(-t * 62 + pant), V(0, 0, t * 0.01));
    this.size[id.tongue3].set(1 + t * 0.12, 1, 1 + t * 0.95).multiplyScalar(BIG);
    for (const [k, side] of [["L", 1], ["R", -1]]) {
      const e = this.eye[side > 0 ? 0 : 1];
      const shut = clamp(s.blink, 0, 1);
      const gazeDown = clamp(-e.gaze.y, -0.35, 0.5) * 26;
      this.hang(id[`lidU${k}`], tmp[5].setFromAxisAngle(e.hinge, (gazeDown + s.squint * 13 + shut * (50 - gazeDown - s.squint * 13) - s.brow * 5) * D));
      this.hang(id[`lidL${k}`], tmp[6].setFromAxisAngle(e.hinge, (gazeDown * 0.45 - s.squint * 13 - shut * 15) * D));
      this.hang(id[`brow${k}`], tmp[7].setFromAxisAngle(Z, side * (-s.sad * 20) * D), V(side * -0.001 * s.sad, 0.0028 * s.brow + 0.002 * s.sad - shut * 0.0012 - s.squint * 0.001, 0));
    }
    this.ears(s, dt);

    // Tail: aimed by eye, kept off the ground, each joint a beat behind the one before.
    const q0 = new Quaternion(), T0 = id.tail1, pelvisYaw = root.yaw + s.hipsYaw + s.bend * -0.2;
    const belly = clamp(s.roll / 90, 0, 1);
    for (let i = 0; i < 6; i++) {
      const wave = Math.sin(this.wagged * 6.2832 - i * 0.55) * s.wag * (i === 0 ? 17 : 15 - i) * (i === 0 ? 1 : 1);
      this.wagSum = i ? this.wagSum + wave : wave + this.tailLag;
      const up = s.tail - 8 + s.tailCurl * i, d = turn(0, pelvisYaw + 0, 0, q0);
      const q1 = turn(-up, this.wagSum + this.tailLag * i * 0.35);
      this.hang(T0 + i, null);
      q[T0 + i].copy(d).multiply(q1);
      if (belly > 0) q[T0 + i].slerp(tmp[8].copy(q[id.pelvis]).multiply(turn(-4, this.wagSum)), belly);
      // Tip of this joint under the grass: lift it.
      const end = V(0, 0.007, -0.049).applyQuaternion(q[T0 + i]), low = p[T0 + i].y + end.y - 0.03 + i * 0.002;
      if (low < 0) { const a = Math.asin(clamp((end.y - low) / 0.05, -0.9, 0.9)) - Math.asin(clamp(end.y / 0.05, -1, 1)); q[T0 + i].multiply(tmp[9].setFromAxisAngle(X, a)); }
    }

    // Legs.
    for (const [i, k] of [[0, "FL"], [1, "FR"]]) this.leg(this.limb[k], paws[i], s, true, i ? -1 : 1, root);
    for (const [i, k] of [[2, "HL"], [3, "HR"]]) this.leg(this.limb[k], paws[i], s, false, i === 3 ? -1 : 1, root);

    // Name tag: hangs straight down whatever he does, and swings a little.
    this.hang(id.tag, null);
    this.write();
  }

  leg(c, paw, s, front, side, root) {
    const { p, q } = this, [a, b, w, t] = c.ids, lay = paw.lay * D;
    const fwd = V(0, 0, 1).applyQuaternion(paw.q), up = V(0, 1, 0).applyQuaternion(paw.q), lat = V(1, 0, 0).applyQuaternion(paw.q);
    const C = V().copy(paw.p).addScaledVector(fwd, Math.cos(lay) * c.l[2]).addScaledVector(up, Math.sin(lay) * c.l[2]);
    const trunk = front ? this.id.chest : this.id.pelvis;
    if (front) {
      const sc = this.up[a], chest = q[this.id.chest];
      const ahead = V().subVectors(C, p[this.id.chest]).applyQuaternion(tmp[10].copy(chest).invert()).z - 0.03;
      this.hang(sc, turn(clamp(ahead * 95, -16, 24), 0, side * s.scap * 120), V(side * s.scap * -0.05, s.scap, 0));
    }
    this.hang(a, null);
    const A = p[a], dir = V().subVectors(C, A); let d = dir.length(); dir.divideScalar(d || 1);
    const [l1, l2] = c.l, max = (l1 + l2) * 0.999; if (d > max) { C.copy(A).addScaledVector(dir, max); d = max; } d = Math.max(d, Math.abs(l1 - l2) + 0.004);
    const hint = front ? V(side * 0.14, -0.25, -1).applyQuaternion(q[trunk]) : V(side * s.knees, s.kneeUp, 1).applyQuaternion(turn(0, root.yaw, 0, tmp[10]).slerp(q[trunk], s.air));
    hint.addScaledVector(dir, -hint.dot(dir)).normalize();
    const u = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - u * u));
    const K = V().copy(A).addScaledVector(dir, u).addScaledVector(hint, h), n = V().crossVectors(dir, hint);
    this.basis(V().subVectors(K, A).normalize(), n, q[a]).multiply(c.back[0]);
    p[b].copy(K); this.basis(V().subVectors(C, K).normalize(), n, q[b]).multiply(c.back[1]);
    p[w].copy(C); this.basis(V().subVectors(paw.p, C).normalize(), lat, q[w]).multiply(c.back[2]);
    p[t].copy(paw.p); q[t].copy(paw.q).multiply(turn(-paw.droop));
  }

  ears(s, dt) {
    const { id, p, q } = this, H = id.head, now = p[H];
    const v = V().subVectors(now, this.headWas).divideScalar(Math.max(dt, 1e-3)); if (v.length() > 12) v.set(0, 0, 0);
    const acc = V().subVectors(v, this.headV).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 60); this.headV.lerp(v, 0.5); this.headWas.copy(now);
    const inv = tmp[11].copy(q[H]).invert(), spin = new Quaternion().copy(q[H]).multiply(this.headQ.clone().invert()); this.headQ.copy(q[H]);
    const w = V(spin.x, spin.y, spin.z).multiplyScalar(2 / Math.max(dt, 1e-3)).clampLength(0, 40).applyQuaternion(inv);
    acc.applyQuaternion(inv);
    const down = V(0, -1, 0).applyQuaternion(inv); // where things hang, from the head's side
    for (const [k, side] of [["L", 1], ["R", -1]]) {
      const e = this.ear[side > 0 ? 0 : 1];
      // swing: out from the cheek. fore: towards the nose.
      const rest = clamp(down.x * side, -0.6, 1) * 42, restFore = clamp(down.z, -1, 1) * 30;
      const push = -acc.x * side * 1.1 + Math.abs(w.y) * 2.4 - w.z * side * 5 + Math.max(0, -acc.y) * 0.7, pushF = -acc.z * 1.0 + w.x * 4;
      const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
      for (let i = 0; i < steps; i++) {
        e.v += ((rest - e.swing) * 190 + push * 60 - e.v * 13) * h; e.swing = clamp(e.swing + e.v * h, -14, 105);
        e.w += ((restFore - e.fore) * 170 + pushF * 60 - e.w * 13) * h; e.fore = clamp(e.fore + e.w * h, -60, 60);
      }
      const fold = -6 + s.earUp * 13 - s.earBack * 14, tip = -47 + s.earUp * 2 + s.earBack * 8;
      const q1 = new Quaternion().setFromAxisAngle(Z, side * (fold + e.swing * 0.45) * D), q2 = new Quaternion().setFromAxisAngle(Z, side * (tip + e.swing * 0.55) * D);
      q1.premultiply(tmp[5].setFromAxisAngle(Y, side * (s.earBack * 34 - s.earUp * 12) * D)).multiply(tmp[6].setFromAxisAngle(Y, side * 0));
      const f1 = tmp[7].setFromAxisAngle(X, -(e.fore * 0.4) * D), f2 = tmp[8].setFromAxisAngle(X, -(e.fore * 0.5) * D);
      this.hang(id[`ear1${k}`], q1.multiply(f1), V(0, s.earUp * 0.003 - s.earBack * 0.002, -s.earBack * 0.004));
      this.hang(id[`ear2${k}`], q2.multiply(f2));
    }
  }

  /** Where a point given in the standing shape is now. */
  point(bone, at, out = V()) { const i = this.id[bone]; return out.copy(at).sub(this.bind[i]).multiply(this.size[i]).applyQuaternion(this.q[i]).add(this.p[i]); }

  write() {
    const m = new Matrix4(), o = this.out, e = m.elements;
    for (let i = 0; i < this.p.length; i++) {
      m.compose(this.p[i], this.q[i], this.size[i]);
      const b = this.bind[i], k = i * 12;
      for (let r = 0; r < 3; r++) { o[k + r * 4] = e[r]; o[k + r * 4 + 1] = e[r + 4]; o[k + r * 4 + 2] = e[r + 8]; o[k + r * 4 + 3] = e[r + 12] - (e[r] * b.x + e[r + 4] * b.y + e[r + 8] * b.z); }
    }
  }
  /** Turns the eyeballs to a point in the world, as far as eyes go. */
  eyes(target, mats) {
    const H = this.id.head, inv = tmp[9].copy(this.q[H]).invert(), m = new Matrix4();
    this.eye.forEach((e, i) => {
      const at = V().copy(e.at).applyQuaternion(this.q[H]).add(this.p[H]), d = V().subVectors(target, at).applyQuaternion(inv).normalize();
      const yaw = clamp(Math.atan2(d.x, d.z), -0.5, 0.5), pitch = clamp(Math.asin(clamp(d.y, -1, 1)), -0.38, 0.36);
      e.gaze.set(Math.sin(yaw), Math.sin(pitch), Math.cos(yaw));
      const q = turn(pitch / D, yaw / D).premultiply(this.q[H]);
      mats[i].copy(m.compose(at, q, V(BIG, BIG, BIG)));
    });
  }
}

/** Where a paw belongs in a pose, in the world. i: FL FR HL HR. */
export function pawAt(i, s, root, rig, out) {
  const front = i < 2, side = i % 2 ? -1 : 1, k = front ? "fore" : "hind";
  const face = turn(0, root.yaw + (front ? 0 : side * clamp(s.knees * 12, 0, 14)));
  out.q.copy(face); out.lay = s[`${k}Lay`]; out.droop = s[`${k}Droop`];
  out.p.set(s[`${k}X`] * side, s[`${k}Y`], s[`${k}Z`]).applyQuaternion(turn(0, root.yaw)).add(root.at);
  if (i === 0 && s.pawL > 0) {
    const e = s.pawL, up = V(0.03, 0.25, 0.335).applyQuaternion(turn(0, root.yaw)).add(root.at);
    out.p.lerp(up, e); out.p.y += Math.sin(e * Math.PI) * 0.03; out.lay = out.lay + (196 - out.lay) * e; out.droop = out.droop + (34 - out.droop) * e;
  }
  if (s.air > 0) {
    // On his back: legs folded above him, paws hanging.
    const b = rig.id[front ? "chest" : "pelvis"], loose = Math.sin(rig.time * 1.3 + i * 1.7) * 0.008;
    const at = (front ? V(0.07 * side, -0.215 + loose, 0.12) : V(0.105 * side, -0.235 + loose, 0.055)).applyQuaternion(rig.q[b]).add(rig.p[b]);
    out.p.lerp(at, s.air); out.q.slerp(rig.q[b], s.air);
    out.lay += ((front ? 62 : 140) - out.lay) * s.air; out.droop += ((front ? 62 : 24) - out.droop) * s.air;
  }
  return out;
}
export const newPaw = () => ({ p: V(), q: new Quaternion(), lay: 104, droop: 0 });
export { turn };
