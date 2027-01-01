// How he moves. Something else decides what he wants; this turns it into steps,
// poses and small movements, sixty times a second, without anything jumping.
import { Vector3 } from "three";
import { newPaw, pawAt, POSES, STAND, turn } from "./rig.js";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), D = Math.PI / 180, TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
/** Up and down once: 0 at both ends, 1 from `a` to `b`. */
const hill = (u, a = 0.3, b = 0.7) => smooth(0, a, u) * smooth(1, b, u);

/** Goes to a target without overshooting, and without ever changing speed suddenly. */
export class Spring {
  constructor(x = 0, rate = 8) { this.x = x; this.v = 0; this.rate = rate; }
  to(target, dt, rate = this.rate) { const e = Math.exp(-rate * dt), d = this.x - target, k = (this.v + rate * d) * dt; this.x = target + (d + k) * e; this.v = (this.v - rate * k) * e; return this.x; }
}

// Ways of going, slow to fast. `off`: when each paw lands (FL FR HL HR), `duty`: how much of a stride it stays down.
const GAITS = [
  { v: 0, off: [0.25, 0.75, 0, 0.5], duty: 0.7, often: 1.35, lift: 0.032 },
  { v: 0.75, off: [0.25, 0.75, 0, 0.5], duty: 0.62, often: 1.8, lift: 0.042 },
  { v: 1.2, off: [0.5, 1, 0, 0.5], duty: 0.52, often: 2.25, lift: 0.055 },
  { v: 2.3, off: [0.5, 1, 0, 0.5], duty: 0.44, often: 2.75, lift: 0.07 },
  { v: 3.1, off: [0.5, 0.62, 0, 0.12], duty: 0.35, often: 3.15, lift: 0.09 },
];
function gait(v) {
  let i = 0; while (i < GAITS.length - 2 && v > GAITS[i + 1].v) i++;
  const a = GAITS[i], b = GAITS[i + 1], t = clamp((v - a.v) / (b.v - a.v));
  return { off: a.off.map((x, k) => mix(x, b.off[k], t)), duty: mix(a.duty, b.duty, t), often: mix(a.often, b.often, t) + Math.max(0, v - 3.1) * 0.2, lift: mix(a.lift, b.lift, t) };
}
export const WALK = 0.72, TROT = 1.6, RUN = 3.5;

const RATE = { stand: 8.5, sit: 7.5, down: 6.5, sleep: 3.5, bow: 8, belly: 5.2 };
const MOOD = { jaw: 0, tongue: 0, squint: 0, brow: 0, sad: 0, earBack: 0, earUp: 0, wag: 0.25, wagRate: 2.2, tail: 0, pawL: 0, pant: 0, lean: 0, crouch: 0, blink: 0, neck: 0, dip: 0, hold: 0 };

/** Small movements that run on their own once started. u goes 0 to 1, t is seconds, a collects what to add. */
const GESTURES = {
  blink: { long: 0.17, f: (u, a) => { a.blink += hill(u, 0.42, 0.55); } },
  blinkSlow: { long: 0.75, f: (u, a) => { a.blink += hill(u, 0.35, 0.6); } },
  yawn: { long: 2.1, f: (u, a) => { const k = hill(u, 0.42, 0.72); a.jaw += k * 1.25; a.tongue += k * 0.55; a.squint += k * 0.9; a.blink += hill(u, 0.45, 0.68) * 0.9; a.up += k * 16; a.earBack += k * 0.8; a.tilt += Math.sin(u * 9) * k * 3; } },
  shake: { long: 1.25, f: (u, a, t) => { const k = hill(u, 0.14, 0.6), w = t * TAU * 5.6; a.tilt += Math.sin(w) * 21 * k; a.chestRoll += Math.sin(w - 1) * 15 * k; a.hipsRoll += Math.sin(w - 2.1) * 9 * k; a.twist += Math.sin(w - 1.5) * 9 * k; a.blink += k; a.up -= 9 * k; a.tail += 5 * k; a.hipsY -= 0.012 * k; } },
  lick: { long: 0.75, f: (u, a) => { const k = hill(u, 0.3, 0.6); a.jaw += k * 0.34; a.tongue += Math.sin(u * Math.PI) * 1.05; a.lickUp += k; } },
  chew: { long: 1.7, f: (u, a, t) => { const k = hill(u, 0.08, 0.9); a.jaw += k * (0.17 + 0.17 * Math.sin(t * 21)); a.up -= k * 5; a.tilt += Math.sin(t * 10.5) * k * 4; a.squint += k * 0.35; } },
  snap: { long: 0.32, f: (u, a) => { a.jaw += hill(u, 0.35, 0.5) * 1.05; a.up += hill(u, 0.4, 0.6) * 9; a.neckOut += hill(u, 0.4, 0.55) * 0.035; } },
  bark: { long: 0.3, f: (u, a) => { const k = hill(u, 0.25, 0.4); a.jaw += k * 0.95; a.up += k * 11; a.neckOut += k * 0.022; a.hipsY += k * 0.012; a.pitch += k * 3; a.earBack += k * 0.5; } },
  sneeze: { long: 1.25, f: (u, a) => { const k = hill(u, 0.5, 0.56), b = hill(clamp((u - 0.52) / 0.4), 0.15, 0.4); a.up += k * 17 - b * 34; a.squint += k; a.blink += k * 0.7 + b; a.jaw += k * 0.3 + b * 0.35; a.earBack += b; a.neckOut += b * 0.03; } },
  sniff: { long: 1.3, f: (u, a, t) => { const k = hill(u, 0.12, 0.85); a.up += Math.sin(t * 24) * 1.6 * k; a.sniff += k; } },
  tiltL: { long: 2.3, f: (u, a) => { const k = hill(u, 0.13, 0.86); a.tilt += 21 * k; a.earUp += k; a.brow += k * 0.8; } },
  tiltR: { long: 2.3, f: (u, a) => { const k = hill(u, 0.13, 0.86); a.tilt -= 21 * k; a.earUp += k; a.brow += k * 0.8; } },
  hop: { long: 0.42, f: (u, a) => { a.hop += Math.sin(clamp((u - 0.18) / 0.82) * Math.PI) * 0.085; a.crouch += hill(u, 0.12, 0.2) * 0.05; a.pitch += Math.sin(u * TAU) * 7; } },
  kick: { long: 0.9, f: (u, a, t) => { a.kick += hill(u, 0.1, 0.85) * Math.sin(t * TAU * 7.5); } },
};

export class Moves {
  constructor(rig, random = Math.random) {
    this.rig = rig; this.random = random;
    this.root = { at: V(), yaw: 0 }; this.speed = 0; this.turning = 0; this.phase = 0;
    this.goal = null; this.pace = WALK; this.near = 0.06; this.faceAt = null;
    this.pose = "stand"; this.base = {}; for (const k in STAND) this.base[k] = new Spring(STAND[k]);
    this.mood = { ...MOOD }; this.felt = {}; for (const k in MOOD) this.felt[k] = new Spring(MOOD[k], 9);
    this.paws = [0, 1, 2, 3].map((i) => ({ ...newPaw(), at: V(), yaw: 0, lay2: 104, droop2: 0, h: 0, step: null, air: false, i }));
    this.look = { up: new Spring(0, 9), left: new Spring(0, 9), tilt: new Spring(0, 9) };
    this.watch = V(0, 0.5, 3); this.eyesOn = V(0, 0.5, 3); this.peek = null; this.lookDown = 0;
    this.acts = []; this.time = 0; this.nextBlink = 1.5; this.breath = 0; this.s = { ...STAND }; this.drag = V(); this.was = V(); this.shift = 0; this.sway = 0;
    this.place(V(), 0);
  }

  /** Puts him somewhere at once. */
  place(at, yaw, pose = "stand") {
    this.root.at.copy(at); this.root.yaw = yaw; this.speed = this.turning = 0; this.goal = null; this.pose = pose; this.was.copy(at);
    for (const k in STAND) { this.base[k].x = POSES[pose][k]; this.base[k].v = 0; }
    for (const p of this.paws) { const w = this.home(p.i); p.at.copy(w.p).setY(0); p.h = w.p.y; p.q.copy(w.q); p.yaw = yaw; p.lay2 = w.lay; p.droop2 = w.droop; p.step = null; p.air = false; }
  }
  home(i) { return pawAt(i, POSES[this.pose], this.root, this.rig, newPaw()); }
  go(to, pace = WALK, near = 0.06) { this.faceAt = null; this.goal = V().copy(to).setY(0); this.pace = pace; this.near = near; if (this.pose !== "stand") this.take("stand"); }
  halt() { this.goal = null; }
  take(pose) { this.pose = pose; }
  act(name) { this.acts.push({ name, t: 0, ...GESTURES[name] }); }
  acting(name) { return this.acts.some((a) => a.name === name); }
  get moving() { return !!this.goal || this.speed > 0.03 || Math.abs(this.turning) > 6; }
  /** Settled: where he wanted to be, in the pose he wanted. */
  get ready() { return !this.moving && this.paws.every((p) => !p.step) && Math.abs(this.base.hipsY.x - POSES[this.pose].hipsY) < 0.006 && Math.abs(this.base.pitch.x - POSES[this.pose].pitch) < 2; }
  get low() { return this.pose === "down" || this.pose === "sleep" || this.pose === "belly"; }

  travel(dt) {
    const r = this.root; let want = 0, turnTo = null, to = null;
    const up = this.base.hipsY.x > STAND.hipsY * 0.9 && this.base.air.x < 0.1; // on his feet
    if (this.goal) {
      to = V().subVectors(this.goal, r.at).setY(0); const d = to.length();
      if (d < this.near && this.speed < 0.5) { this.goal = null; to = null; }
      else { turnTo = Math.atan2(to.x, to.z) / D; want = Math.min(this.pace, Math.sqrt(2 * (this.pace > 2 ? 5.6 : 2.6) * Math.max(0, d - this.near * 0.6)) + 0.1); }
    }
    if (!this.goal && this.faceAt && this.pose !== "belly" && this.pose !== "sleep") {
      const a = wrap(Math.atan2(this.faceAt.x - r.at.x, this.faceAt.z - r.at.z) / D - r.yaw), slack = this.turningTo ? 3 : this.pose === "stand" ? 20 : 34;
      this.turningTo = Math.abs(a) > slack; if (this.turningTo) turnTo = r.yaw + a;
    } else this.turningTo = false;
    const off = turnTo === null ? 0 : wrap(turnTo - r.yaw);
    if (want) want *= this.speed > 1.2 ? mix(1, 0.45, smooth(25, 110, Math.abs(off))) : smooth(this.pace > 2 ? 115 : 75, this.pace > 2 ? 35 : 20, Math.abs(off));
    if (!up) want = 0;
    const gain = want > this.speed ? (this.pace > 2 ? 6.5 : 2.6) : this.speed > 1.8 ? 7.5 : 4.5;
    this.speed += clamp(want - this.speed, -gain * dt, gain * dt);
    const fast = this.pose !== "stand" ? 60 : mix(this.goal && this.pace > 2 ? 270 : 150, 260, smooth(0.5, 2.5, this.speed)), rate = turnTo === null || (!up && this.pose === "stand") ? 0 : clamp(off * 4.5, -fast, fast);
    this.turning += clamp(rate - this.turning, -900 * dt, 900 * dt);
    r.yaw = wrap(r.yaw + this.turning * dt);
    r.at.x += Math.sin(r.yaw * D) * this.speed * dt; r.at.z += Math.cos(r.yaw * D) * this.speed * dt;
  }

  /** Paws while going somewhere or turning on his feet: each lifts, swings to where it will be needed, and stays put while it carries him. */
  stride(dt, g, v) {
    const r = this.root; this.phase = (this.phase + g.often * dt) % 1;
    const go = clamp(v / 0.5), much = clamp(0.35 + v * 0.5, 0.35, 1);
    for (const p of this.paws) {
      const front = p.i < 2, side = p.i % 2 ? -1 : 1, f = (this.phase + g.off[p.i]) % 1, stand = front ? STAND.foreLay : STAND.hindLay;
      p.step = null;
      if (f < g.duty) {
        if (p.air) { p.air = false; p.h = 0.025; p.droop2 = 0; }
        const k = f / g.duty; p.lay2 = stand + (0.5 - k) * (front ? 32 : 36) * go; p.droop2 = smooth(0.78, 1, k) * 16 * go; p.h = mix(p.h, 0.025 + smooth(0.8, 1, k) * 0.01 * go, 0.5);
      } else {
        if (!p.air) { p.air = true; p.from = p.at.clone(); p.fromYaw = p.yaw; p.h0 = p.h; p.start = f; }
        const u = clamp((f - p.start) / Math.max(0.05, 1 - p.start)), left = (1 - f) / g.often, hold = g.duty / g.often;
        // Where he will be when this paw comes down, and half a stance further.
        const yaw = r.yaw + this.turning * left, mid = (r.yaw + this.turning * left * 0.5) * D, ahead = (yaw + this.turning * hold * 0.5) * D, reach = Math.min(0.19, this.speed * hold * 0.5);
        const narrow = mix(1, 0.72, smooth(0.8, 3, v)), x = (front ? STAND.foreX : STAND.hindX) * side * narrow, z = front ? STAND.foreZ : STAND.hindZ, c = Math.cos(yaw * D), s = Math.sin(yaw * D);
        const to = V(r.at.x + Math.sin(mid) * this.speed * left + x * c + z * s + Math.sin(ahead) * reach, 0, r.at.z + Math.cos(mid) * this.speed * left - x * s + z * c + Math.cos(ahead) * reach);
        const e = u * u * (3 - 2 * u); p.at.lerpVectors(p.from, to, e); p.yaw = p.fromYaw + wrap(yaw - p.fromYaw) * e;
        const high = Math.sin(Math.PI * Math.pow(u, 0.82)); p.h = mix(p.h0, 0.025, u) + high * g.lift * (front ? 1 : 0.85);
        const curl = Math.sin(Math.PI * clamp(u * 1.18)) * much;
        p.lay2 = mix(stand - (front ? 16 : 18) * go, stand + (front ? 16 : 18) * go, e) - curl * (front ? 40 : 10); p.droop2 = curl * (front ? 62 : 40) + (1 - u) * 14 * go - smooth(0.8, 1, u) * smooth(1.01, 0.95, u) * 8;
      }
      turn(0, p.yaw, 0, p.q);
    }
  }

  /** Paws while staying: they step into the places the pose asks for, one after another. */
  settle(dt) {
    let busy = this.paws.filter((p) => p.step).length;
    for (const p of this.paws) {
      const w = this.home(p.i); p.air = false;
      if (!p.step) {
        const d = Math.hypot(w.p.x - p.at.x, w.p.z - p.at.z), lay = Math.abs(w.lay - p.lay2), up = Math.abs(p.h - w.p.y);
        if ((d > 0.022 || lay > 5 || up > 0.006 || Math.abs(p.droop2 - w.droop) > 4) && busy < (this.changed > 0 ? 4 : 2)) { busy++; p.step = { u: 0, long: clamp(0.2 + d * 0.9, 0.2, 0.44), from: p.at.clone(), q: p.q.clone(), lay: p.lay2, droop: p.droop2, h: p.h, lift: clamp(d * 0.28, 0.004, 0.05), wait: this.changed > 0 ? (p.i % 2 ? 0.1 : 0) + (p.i > 1 ? 0 : 0.06) : 0 }; }
      }
      const s = p.step; if (!s) continue;
      if (s.wait > 0) { s.wait -= dt; continue; }
      s.u = Math.min(1, s.u + dt / s.long); const e = smooth(0, 1, s.u), arc = Math.sin(Math.PI * s.u);
      p.at.lerpVectors(s.from, V(w.p.x, 0, w.p.z), e); p.q.copy(s.q).slerp(w.q, e); p.lay2 = mix(s.lay, w.lay, e); p.droop2 = mix(s.droop, w.droop, e) + arc * s.lift * 500; p.h = mix(s.h, w.p.y, e) + arc * s.lift;
      if (s.u >= 1) p.step = null;
    }
    for (const p of this.paws) { const f = V(0, 0, 1).applyQuaternion(p.q); p.yaw = Math.atan2(f.x, f.z) / D; }
  }

  update(dt) {
    const { rig, root, base, s, mood } = this; this.time += dt;
    if (this.poseWas !== this.pose) { this.poseWas = this.pose; this.changed = 0.5; } this.changed = Math.max(0, (this.changed ?? 0) - dt);
    this.travel(dt);
    const spin = Math.abs(this.turning) * D * 0.19, v = this.speed + spin, going = this.pose === "stand" && (this.speed > 0.03 || Math.abs(this.turning) > 6);
    const g = gait(v), amount = (this.going ??= new Spring(0, 12)).to(going ? 1 : 0, dt);

    // The pose, and how he feels, each on its own spring.
    const want = POSES[this.pose], rate = RATE[this.pose];
    for (const k in base) base[k].to(want[k], dt, k === "air" || k === "roll" ? rate * 0.9 : rate);
    for (const k in this.felt) this.felt[k].to(mood[k], dt, k === "pawL" ? 9 : k === "lean" ? 5 : 8);
    for (const k in base) s[k] = base[k].x;
    const m = {}; for (const k in this.felt) m[k] = this.felt[k].x;

    const a = { blink: 0, jaw: 0, tongue: 0, squint: 0, earBack: 0, earUp: 0, brow: 0, up: 0, left: 0, tilt: 0, chestRoll: 0, hipsRoll: 0, twist: 0, tail: 0, hipsY: 0, pitch: 0, neckOut: 0, lickUp: 0, sniff: 0, hop: 0, crouch: 0, kick: 0 };
    for (const x of this.acts) { x.t += dt; x.f(Math.min(1, x.t / x.long), a, x.t); }
    this.acts = this.acts.filter((x) => x.t < x.long);
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.act(mood.squint > 0.3 ? "blinkSlow" : "blink"); this.nextBlink = this.random() < 0.18 ? 0.28 : 1.6 + this.random() * 4; }

    // Body while going: it rises and falls with the steps, and in a gallop the back folds and stretches.
    const w = this.phase * TAU, walk = amount * smooth(1.25, 0.7, v), trot = amount * smooth(0.8, 1.3, v) * smooth(3.1, 2.3, v), run = amount * smooth(2.3, 3.1, v), arch = Math.cos(w - 0.86 * TAU) * 15 * run;
    s.hipsY += walk * Math.cos(2 * w) * -0.005 * clamp(v) + trot * Math.cos(2 * (w - 0.24 * TAU)) * -0.013 + run * (Math.cos(w - 0.36 * TAU) * 0.012 + Math.cos(2 * (w - 0.36 * TAU)) * 0.014 - 0.02) + a.hipsY + a.hop - (m.crouch + a.crouch) - 0.008 * trot;
    s.pitch += run * Math.cos(w - 0.18 * TAU) * 6.5 + arch * 0.5 + walk * Math.sin(2 * w + 0.8) * 0.9 + a.pitch + m.crouch * -40;
    s.arch += arch + 4 * run; s.hipsRoll += walk * Math.sin(w) * 2.4 + a.hipsRoll; s.chestRoll += walk * Math.sin(w - 1.57) * -4 + a.chestRoll; s.twist += a.twist;
    const sway = walk * Math.sin(w + 0.3) * 3.4 * clamp(v / 0.4);
    s.hipsYaw += sway; s.bend += -sway * 1.5 + clamp(this.turning * 0.13, -20, 20) * (this.pose === "stand" ? 1 : 0.4);
    s.roll += clamp(this.turning * this.speed * 0.022, -9, 9) * (1 - s.air) + m.lean * (this.low ? 0.4 : 1);
    s.neck += -7 * run - 3 * trot + m.neck - 50 * m.dip; s.pitch -= 12 * m.dip; s.scap += 0.02 * m.dip; s.neckOut += a.neckOut + run * 0.012;
    s.tail += trot * 8 + run * 4 + m.tail + a.tail;

    // A wag that is big enough moves the whole back half.
    const big = smooth(0.45, 1, m.wag) * (1 - run), back = Math.sin(rig.wagged * TAU + 0.5) * 7 * big; s.hipsYaw += back; s.bend -= back * 1.25;
    s.wag = m.wag * (1 - run * 0.7) * (this.pose === "belly" ? 0.5 : 1); s.wagRate = m.wagRate;
    // Standing still, weight moves from leg to leg.
    this.shift += dt * 0.22; const idle = 1 - amount; s.hipsX += Math.sin(this.shift * TAU) * 0.006 * idle * (this.low ? 0 : 1); s.hipsRoll += Math.sin(this.shift * TAU) * 1.1 * idle * (this.low ? 0 : 1);

    const pace = mix(this.pose === "sleep" ? 0.24 : 0.36, 3.1, clamp(m.pant)); this.breath += dt * pace; const b = Math.sin(this.breath * TAU);
    s.breath = b * mix(this.pose === "sleep" ? 1.5 : 1, 0.75, m.pant);
    s.jaw = clamp(Math.max(m.hold, m.jaw + a.jaw + m.pant * (0.86 + 0.1 * b)), 0, 1.3); s.tongue = clamp(Math.max(m.tongue, m.pant * (1.05 + 0.1 * b)) + a.tongue, 0, 1.1) * (1 - clamp(m.hold * 2)); s.lickUp = a.lickUp;
    s.blink = clamp(Math.max(s.blink, m.blink) + a.blink); s.squint = clamp(m.squint + a.squint); s.brow = m.brow + a.brow; s.sad = m.sad;
    s.earBack = m.earBack + a.earBack + run * 0.5; s.earUp = m.earUp + a.earUp; s.pawL = clamp(m.pawL); s.sniff = a.sniff;

    if (going) this.stride(dt, g, v); else this.settle(dt);
    for (const p of this.paws) {
      p.p.set(p.at.x, p.h + a.hop, p.at.z); p.lay = p.lay2; p.droop = p.droop2 + a.hop * 300;
      const free = Math.max(smooth(0, 0.3, s.air), p.i === 0 ? smooth(0, 0.12, s.pawL) : 0);
      if (free > 0) { const t = pawAt(p.i, s, root, rig, newPaw()); p.p.lerp(t.p, free); p.q.slerp(t.q, free); p.lay = mix(p.lay, t.lay, free); p.droop = mix(p.droop, t.droop, free); }
      if (a.kick && p.i === (this.kicks ?? 3)) { p.p.y += a.kick * 0.022; p.p.addScaledVector(V(0, 0, 1).applyQuaternion(p.q), a.kick * 0.016); p.droop += a.kick * 14; }
    }

    // Head: eyes get there first, the head follows, the neck shares the way.
    const H = rig.p[rig.id.head], at = V().subVectors(this.watch, H), far = Math.hypot(at.x, at.z);
    let left = wrap(Math.atan2(at.x, at.z) / D - root.yaw), up = Math.atan2(at.y, far) / D; const reach = smooth(165, 120, Math.abs(left)); left = clamp(left, -78, 78) * reach; up = clamp(up, -62, 42);
    if (this.pose === "sleep") { left = 7; up = -7; }
    const quick = this.acting("shake") ? 14 : mix(7.5, 11, clamp(this.speed));
    this.look.left.to(left * (1 - s.air * 0.2), dt, quick); this.look.up.to(up + this.lookDown, dt, quick); this.look.tilt.to(0, dt);
    const look = { up: this.look.up.x + a.up - m.lean * 0, left: this.look.left.x + a.left, tilt: this.look.tilt.x + a.tilt + m.lean * 0.9 };
    rig.tailLag = mix(rig.tailLag, clamp(-this.turning * 0.13, -26, 26), 1 - Math.exp(-7 * dt));
    rig.solve(s, root, this.paws, look, dt);

    // Hair trails behind when he runs.
    const vel = V().subVectors(rig.p[rig.id.chest], this.was).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 5); this.was.copy(rig.p[rig.id.chest]); this.drag.lerp(vel.multiplyScalar(0.12), 1 - Math.exp(-9 * dt));
  }
}
