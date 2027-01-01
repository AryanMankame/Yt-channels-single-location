// What he wants. One thing at a time, written down as a short story that the
// clock walks through: wait, go there, sit, look up. Touching him or calling
// him changes the story; left alone he makes up his own.
import { Vector3 } from "three";
import { clamp, mix, RUN, smooth, TROT, WALK, wrap } from "./moves.js";
import { BALL } from "./things.js";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), D = Math.PI / 180;
const CALM = { jaw: 0, tongue: 0, squint: 0, brow: 0, sad: 0, earBack: 0, earUp: 0, wag: 0.3, wagRate: 2, tail: 0, pawL: 0, pant: 0, lean: 0, crouch: 0, blink: 0, neck: 0, dip: 0, hold: 0 };
const GLAD = { wag: 0.95, wagRate: 3.6, earBack: 0.35, brow: 0.3, tail: 12 };
const KEEN = { wag: 0.6, wagRate: 4.2, earUp: 0.8, brow: 0.9, tail: 20 };
const MOUTH = V(0, 0.515, 0.41);

export class Mind {
  /** `eye` is where the person's eyes are, `say` tells a screen reader what he does. */
  constructor({ moves, things, eye, say = () => {}, still = false, random = Math.random }) {
    Object.assign(this, { moves, things, eye, say, still, random });
    this.home = V(); this.time = 0; this.alone = 0; this.joy = 0; this.pet = null; this.stroked = 0; this.tired = 0; this.story = null; this.waits = null; this.last = "";
    this.ball = { at: V(0.42, BALL, 0.34), v: V(), spin: V(), held: "", rest: true };
    this.moves.watch = V(0, 0.5, 3); this.feel();
  }
  chance(p) { return this.random() < p; }
  between(a, b) { return a + this.random() * (b - a); }
  feel(...m) { Object.assign(this.moves.mood, CALM, ...m); if (this.ball.held === "mouth") this.moves.mood.hold = 0.62; if (this.tired > 0.15) this.moves.mood.pant = Math.max(this.moves.mood.pant, clamp(this.tired)); }
  /** Watches something: a point, or a function giving one. */
  see(what) { this.sees = what; }
  get you() { return this.eye; }
  front(d = 0) { const a = V().subVectors(this.eye, this.home).setY(0).normalize(); return V().copy(this.home).addScaledVector(a, d); }

  /* ------------------------------------------------------ stories */

  begin(story, touched = true) {
    if (touched) this.alone = 0;
    if (this.things.fly.visible && !this.things.fly.userData.leaving) this.things.fly.userData.leaving = 0.01;
    this.moves.mood.pawL = 0; this.story = story; this.waits = null;
  }
  *to(point, pace, near = 0.07) { this.moves.go(point, pace, near); yield () => !this.moves.goal; }
  *turnTo(point) { this.moves.faceAt = V().copy(point); yield () => Math.abs(wrap(Math.atan2(this.moves.faceAt.x - this.moves.root.at.x, this.moves.faceAt.z - this.moves.root.at.z) / D - this.moves.root.yaw)) < 24; }
  *pose(name) { this.moves.take(name); yield 0.12; yield () => this.moves.ready; }
  *upright() { if (this.moves.pose === "belly") yield* this.pose("down"); if (this.moves.pose !== "stand") yield* this.pose("stand"); }
  *face() { this.see(() => this.you); if (this.moves.pose === "belly" || this.moves.pose === "sleep") yield* this.pose("down"); yield* this.turnTo(this.you); }

  *greet() {
    const m = this.moves; this.see(() => this.you);
    if (this.still) { m.place(this.home, this.yawToYou(), "sit"); this.feel(GLAD, { wag: 0.5 }); this.say("is sitting in the grass, looking at you."); yield 2; return; }
    const a = V().subVectors(this.home, this.eye).setY(0).normalize(), side = V(a.z, 0, -a.x), from = V().copy(this.home).addScaledVector(a, 6).addScaledVector(side, -0.55);
    m.place(from, Math.atan2(this.home.x - from.x, this.home.z - from.z) / D); this.feel(GLAD, { pant: 0.7 }); this.say("is running towards you.");
    yield* this.to(this.front(0.12), RUN, 0.16); m.act("hop"); yield* this.turnTo(this.you); this.feel(GLAD, { wag: 1.25, wagRate: 4.4, pant: 0.6 }); yield 1.5;
    yield* this.pose("sit"); this.feel(GLAD, { pant: 0.45 }); this.say("sits down in front of you, wagging."); yield 2.2; this.feel(GLAD, { wag: 0.6, wagRate: 2.8 }); yield 0.8; m.act("tiltL"); yield 3;
  }

  *idle() {
    const m = this.moves, far = m.root.at.distanceTo(this.home);
    if (this.still) { this.feel({ wag: 0.3 }); this.see(() => this.you); yield this.between(4, 8); return; }
    if (this.ball.held === "mouth") { yield* this.upright(); yield* this.bring(); return; }
    if (far > 0.9) { yield* this.upright(); this.feel(GLAD, { wag: 0.5 }); this.see(() => this.you); yield* this.to(this.front(0), TROT); }
    if (this.alone > 80) { yield* this.sleep(); return; }
    const low = m.pose === "down" || m.pose === "sit", fetchable = this.ball.rest && !this.ball.held;
    const all = { look: 3, sit: m.pose === "stand" ? 2.4 : 0, lie: m.pose === "sit" ? 1.6 : m.pose === "stand" ? 0.9 : 0, sniff: low ? 0.7 : 1.6, stretch: low ? 0.9 : 0.5, shake: low ? 0.3 : 0.8, fly: this.time > 25 && !this.things.fly.visible ? 1.5 : 0, offer: fetchable && this.time > 12 ? 1.3 : 0, yawn: m.pose === "down" ? 1.2 : 0.2 };
    delete all[this.last]; let n = this.random() * Object.values(all).reduce((s, x) => s + x, 0), what = "look"; for (const k in all) { n -= all[k]; if (n <= 0) { what = k; break; } }
    this.last = what; yield* this[what]();
  }
  *look() { this.feel({ wag: this.between(0.2, 0.7), wagRate: this.between(1.8, 3), pant: this.chance(0.55) ? 0.4 : 0 }); yield* this.face(); yield this.between(1, 2.5); if (this.chance(0.55)) this.moves.act(this.chance(0.5) ? "tiltL" : "tiltR"); yield 2.4; if (this.chance(0.4)) { const p = this.around(2.5, 0.3); this.see(p); this.feel({ earUp: 0.7, wag: 0.15 }); yield this.between(1, 2.2); this.see(() => this.you); this.feel({ wag: 0.5, wagRate: 2.6 }); } yield this.between(1, 3); }
  *sit() { this.feel({ wag: 0.4, pant: this.chance(0.5) ? 0.4 : 0 }); yield* this.face(); yield* this.pose("sit"); this.say("sits down."); yield this.between(3, 7); }
  *lie() { this.feel({ wag: 0.25, wagRate: 1.6 }); yield* this.face(); yield* this.pose("down"); this.say("lies down."); yield this.between(5, 11); }
  *yawn() { this.feel({ wag: 0.05 }); this.moves.act("yawn"); yield 2.6; this.moves.act("lick"); yield 1.5; }
  *shake() { yield* this.upright(); this.feel({ wag: 0 }); this.moves.act("shake"); this.say("shakes himself."); yield 1.5; this.feel({ wag: 0.6, wagRate: 3 }); yield 1.5; }
  *stretch() { yield* this.upright(); yield* this.face(); this.feel({ wag: 0.15, squint: 0.35 }); yield* this.pose("bow"); this.moves.act("yawn"); this.say("has a long stretch."); yield 2.3; yield* this.pose("stand"); yield 0.5; if (this.chance(0.5)) yield* this.shake(); }
  *sniff() {
    yield* this.upright(); const p = this.around(0.75); this.feel({ neck: -34, wag: 0.3, wagRate: 2.6, earUp: 0.2 });
    const ahead = () => { const r = this.moves.root; return V(r.at.x + Math.sin(r.yaw * D) * 0.62, 0.02, r.at.z + Math.cos(r.yaw * D) * 0.62); };
    this.see(ahead); this.moves.go(p, WALK * 0.8); this.say("sniffs about in the grass."); yield () => !this.moves.goal;
    this.feel({ dip: 0.75, wag: 0.35, wagRate: 3 }); yield 0.4; this.moves.act("sniff"); yield 1.5; this.moves.act("sniff"); yield 1.3; if (this.chance(0.3)) { this.feel({ wag: 0.2 }); this.moves.act("sneeze"); yield 1.4; }
    this.feel({ wag: 0.6, wagRate: 2.8 }); this.see(() => this.you); yield 0.4; yield* this.turnTo(this.you); yield 1.5;
  }
  *sleep() {
    yield* this.face(); this.feel({ wag: 0.1 }); this.moves.act("yawn"); yield 2.2; yield* this.pose("down"); yield 2.5; this.feel({ blink: 0.55, wag: 0 }); yield 2; this.feel({ blink: 1, wag: 0, earBack: 0.2 }); yield* this.pose("sleep"); this.say("has fallen asleep. Touch him to wake him."); this.asleep = true;
    for (;;) { yield this.between(6, 14); if (this.chance(0.5)) { this.moves.act("kick"); this.moves.kicks = 3; } else { this.feel({ blink: 1, wag: 0.35, wagRate: 2.4, earBack: 0.2 }); yield 1.2; this.feel({ blink: 1, wag: 0, earBack: 0.2 }); } }
  }
  *wake() { this.asleep = false; this.feel({ wag: 0.3, blink: 0.3 }); this.see(() => this.you); yield* this.pose("down"); this.moves.act("yawn"); this.say("wakes up."); yield 2.1; this.feel(GLAD, { wag: 0.6 }); yield 0.5; }

  /** A butterfly comes by, and sits on his nose. */
  *fly() {
    const f = this.things.fly, m = this.moves, tip = () => m.rig.point("head", V(0, 0.566, 0.416)); yield* this.face(); if (m.pose === "stand") yield* this.pose("sit");
    const from = this.around(1.9, 0.8); f.visible = true; f.userData = { leaving: 0, still: false, t: 0, at: from.clone(), v: V() }; f.position.copy(from); this.see(() => f.position); this.feel(KEEN, { wag: 0.25, tail: 0 }); this.say("is watching a butterfly.");
    let t = 0; yield (dt) => { t += dt; const u = smooth(0, 5.5, t), goal = tip(), loose = (1 - u) * 0.32 + 0.004; goal.x += Math.sin(t * 1.9) * loose; goal.z += Math.cos(t * 1.3) * loose + loose * 0.4; goal.y += 0.016 + Math.abs(Math.sin(t * 2.7)) * loose * 0.5 + (1 - u) * 0.1; this.hover(f, goal, dt, mix(1.6, 5, u)); return t > 5.6 && f.position.distanceTo(tip()) < 0.05; };
    f.userData.still = true; this.feel({ wag: 0, earUp: 0.5, brow: 1 }); this.say("has a butterfly on his nose."); let s = 0; yield (dt) => { s += dt; const p = tip(); f.position.lerp(p.setY(p.y + 0.006), 1 - Math.exp(-14 * dt)); f.rotation.set(0.15, m.root.yaw * D, 0); return s > 2.9; };
    m.act("sneeze"); let z = 0; yield (dt) => { z += dt; f.position.copy(tip()).y += 0.006; return z > 0.62; };
    f.userData.still = false; f.userData.leaving = 0.01; f.userData.v.set(0, 1.3, 0).addScaledVector(V(Math.sin(m.root.yaw * D), 0, Math.cos(m.root.yaw * D)), 0.9); this.say("sneezes. The butterfly flies off."); yield 1.6; this.feel({ wag: 0.3, earUp: 0.3 }); yield 1.2; this.see(() => this.you); this.feel({ wag: 0.7, wagRate: 3 }); m.act("tiltR"); yield 2.5;
  }
  hover(f, goal, dt, k) { const u = f.userData; u.v.addScaledVector(V().subVectors(goal, f.position), k * 2.2 * dt).multiplyScalar(Math.exp(-2.2 * dt)); f.position.addScaledVector(u.v, dt); f.position.y += Math.sin(this.time * 17) * 0.0012; if (u.v.lengthSq() > 0.002) { const want = Math.atan2(u.v.x, u.v.z); f.rotation.set(-0.25, f.rotation.y + wrap((want - f.rotation.y) / D) * D * Math.min(1, dt * 7), 0); } }

  /* ------------------------------------------------------ asked for */

  *ask(what) {
    const m = this.moves; if (this.asleep) yield* this.wake(); if (this.ball.held === "mouth") this.drop();
    if (what === "belly") { yield* this.face(); this.feel(GLAD, { wag: 0.5 }); if (m.pose !== "down" && m.pose !== "belly") yield* this.pose("down"); yield* this.pose("belly"); this.feel({ wag: 0.6, wagRate: 2.6, jaw: 0.3, tongue: 0.5, earBack: 0.3 }); this.say("rolls onto his back. Stroke his belly."); this.bellyUntil = this.time + 9; yield () => this.time > this.bellyUntil; this.feel(GLAD, { wag: 0.5 }); yield* this.pose("down"); yield* this.pose("stand"); yield* this.shake(); return; }
    this.feel(KEEN, { wag: 0.5, tail: 0 }); yield* this.face();
    if (what === "sit") { if (m.pose === "down") yield 0.1; yield* this.pose("sit"); this.say("sits."); }
    if (what === "down") { yield* this.pose("down"); this.say("lies down."); }
    if (what === "paw") { yield* this.pose("sit"); this.feel(KEEN, { pawL: 1, wag: 0.7, tail: 0 }); this.say("gives you his paw."); yield 3.4; this.feel(GLAD, { wag: 0.7 }); }
    this.feel(GLAD, { wag: 0.85, pant: 0.35 }); yield 3; this.feel({ wag: 0.45, wagRate: 2.4 }); yield this.between(4, 7);
  }
  *come(point) {
    if (this.asleep) yield* this.wake(); yield* this.upright(); this.feel(GLAD, { wag: 0.6 }); this.home.copy(point).setY(0).clampLength(0, 30); const far = this.moves.root.at.distanceTo(this.home); this.see(() => (this.moves.goal ? V(this.home.x, 0.2, this.home.z) : this.you)); this.say("comes over.");
    yield* this.to(this.home, far > 1.1 ? TROT : WALK); this.see(() => this.you); yield* this.turnTo(this.you); this.feel(GLAD, { wag: 0.8, pant: 0.3 }); yield 2.5;
  }
  *treat() {
    const m = this.moves, b = this.things.biscuit; if (this.asleep) yield* this.wake(); if (this.ball.held === "mouth") this.drop();
    this.see(() => this.you); m.halt(); if (m.low) yield* this.pose("sit"); yield* this.turnTo(this.you);
    // Held out to him, a little to the right of his face.
    const f = V().subVectors(this.home, this.eye).setY(0).normalize(), lips = () => m.rig.point("head", V(0, 0.522, 0.415)), from = V().lerpVectors(this.eye, lips(), 0.42).addScaledVector(V(-f.z, 0, f.x), 0.045); from.y -= 0.13; b.visible = true; b.position.copy(from); b.scale.setScalar(0.01); this.see(() => b.position); this.feel(KEEN, { wag: 0.8 }); this.say("sees a biscuit.");
    let t = 0; yield (dt) => { t += dt; b.scale.setScalar(smooth(0, 0.25, t) * 1.15); b.rotation.set(0.3, this.time * 1.2, Math.sin(this.time * 3) * 0.2); return t > 0.75; };
    t = 0; let bit = false; yield (dt) => { t += dt / 0.72; const u = Math.min(1, t); b.position.lerpVectors(from, lips(), u); b.position.y += Math.sin(u * Math.PI) * 0.24; b.rotation.x += dt * 9; if (!bit && u > 0.72) { bit = true; m.act("snap"); } return u >= 1; };
    b.visible = false; this.see(() => this.you); this.feel(GLAD, { wag: 1 }); this.say("catches it."); yield 0.1; m.act("chew"); yield 1.8; m.act("lick"); yield 0.9; if (this.chance(0.5)) m.act("lick"); this.joy = Math.min(1, this.joy + 0.25); yield 1.2; this.feel(KEEN, { wag: 0.6, tail: 0 }); m.act(this.chance(0.5) ? "tiltL" : "tiltR"); yield 3;
  }

  /* ------------------------------------------------------ the ball */

  /** Somewhere near home, never behind the person. */
  around(r, y = 0) { const a = V().subVectors(this.home, this.eye).setY(0).normalize(), k = this.between(-2, 2), c = Math.cos(k), s = Math.sin(k); return V(this.home.x + (a.x * c + a.z * s) * r * this.between(0.6, 1), y, this.home.z + (a.z * c - a.x * s) * r * this.between(0.6, 1)); }
  mouth() { return this.moves.rig.point("head", V(MOUTH.x, MOUTH.y - 0.004, MOUTH.z)); }
  drop() { const b = this.ball, r = this.moves.root; if (b.held !== "mouth") return; b.held = ""; b.rest = false; b.at.copy(this.mouth()); { const s = Math.sin(r.yaw * D), c = Math.cos(r.yaw * D), k = this.chance(0.5) ? 0.19 : -0.19; b.v.set(s * 0.1 + c * k, 0.1, c * 0.1 - s * k); } this.moves.mood.hold = 0; this.moves.act("lick"); }
  /** The person picked up the ball. */
  *tease() { if (this.asleep) yield* this.wake(); this.see(() => this.ball.at); yield* this.upright(); this.feel(KEEN); yield* this.turnTo(this.you); if (!this.still) { yield* this.pose("bow"); this.feel(KEEN, { wag: 1.1, wagRate: 4.6, tail: 0 }); } for (;;) yield 1; }
  /** Throws the ball. He goes after it. */
  throw(v) { const b = this.ball; b.held = ""; b.rest = false; b.v.copy(v); b.spin.set(this.between(-9, 9), this.between(-9, 9), this.between(-9, 9)); this.begin(this.fetch()); }
  /** Mouth down to the grass, from 0 to 1. */
  reach(k) { this.moves.mood.dip = k * 1.25; this.moves.mood.crouch = k * 0.05; }
  *fetch() {
    const m = this.moves, b = this.ball; if (this.asleep) yield* this.wake(); this.see(() => b.at); this.feel(KEEN); this.say("runs after the ball."); if (m.pose === "belly") yield* this.pose("down"); m.faceAt = null; m.take("stand"); yield 0.12;
    // Runs to where the ball is going to be, mouth first.
    let hold = 0, tries = 0;
    for (;;) {
      yield (dt) => { const d = V().subVectors(b.at, m.root.at).setY(0), far = d.length(), lead = clamp(far / 3.4, 0, 0.7), to = V().copy(b.at).addScaledVector(V(b.v.x, 0, b.v.z), lead), off = V().subVectors(to, m.root.at).setY(0).normalize(); to.addScaledVector(off, -0.35); m.goal = to.setY(0); m.pace = far > 1.1 ? RUN : far > 0.65 ? TROT : WALK; m.near = 0.05; this.reach(smooth(1.3, 0.5, far)); const gap = this.mouth().distanceTo(b.at); hold += dt; return (gap < 0.1 && b.at.y < 0.4) || (far < 0.45 && m.speed < 0.3 && b.v.length() < 0.3) || hold > 12; };
      m.halt(); this.reach(1); this.see(() => b.at); let t = 0; yield (dt) => { t += dt; return this.mouth().distanceTo(b.at) < 0.06 || t > 0.6; };
      if (this.mouth().distanceTo(b.at) < 0.13 || ++tries > 1 || hold > 12) break;
      const back = V(Math.sin(m.root.yaw * D), 0, Math.cos(m.root.yaw * D)); this.reach(0); yield* this.to(V().copy(m.root.at).addScaledVector(back, -0.3), WALK);
    }
    m.act("snap"); yield 0.13; b.held = "mouth"; b.grab = 0; b.from = b.at.clone(); this.tired = Math.min(1.2, this.tired + 0.3); this.feel(GLAD, { tail: 22 }); this.say("has the ball."); yield 0.25; yield* this.bring();
  }
  /** Carries the ball to the person, drops it and waits for the next throw. */
  *bring() {
    const m = this.moves, b = this.ball; this.feel(GLAD, { tail: 22 });
    this.see(() => this.you); yield* this.to(this.front(0.02), m.root.at.distanceTo(this.home) > 1.6 ? RUN * 0.85 : TROT, 0.1); yield* this.turnTo(this.you); this.feel(GLAD, { wag: 1.1, wagRate: 4.2 }); yield 0.7;
    this.see(() => b.at); this.drop(); this.say("drops the ball in front of you."); this.feel(GLAD, KEEN, { wag: 0.9 }); yield 0.7;
    if (this.chance(0.6)) { yield* this.pose("bow"); this.see(() => this.you); m.act("bark"); yield 0.5; m.act("bark"); yield 1.1; this.see(() => b.at); yield 1.5; yield* this.pose("stand"); } else yield* this.pose("sit");
    for (let i = 0; i < 3; i++) { this.see(() => this.you); yield this.between(0.9, 1.6); this.see(() => b.at); yield this.between(0.8, 1.4); } this.see(() => this.you); yield 1;
  }
  /** Fetches the ball on his own and asks for a game. */
  *offer() { const d = V().subVectors(this.ball.at, this.moves.root.at).setY(0).length(); if (this.ball.held || d < 0.3) { yield* this.look(); return; } yield* this.fetch(); }

  /* ------------------------------------------------------ being touched */

  /** A hand on him. `zone` is where, `side` which side of him, `move` how far it went. */
  stroke(zone, side, move) {
    if (!this.pet) { this.pet = { zone, side, t: 0, kick: 0 }; if (this.asleep) { this.begin(this.wake()); } this.say(zone === "belly" ? "loves that." : "leans into your hand."); }
    this.pet.zone = zone; this.pet.side = mix(this.pet.side, side, 0.2); this.pet.t2 = 0; this.stroked += move; this.alone = 0; this.joy = Math.min(1, this.joy + move * 0.45);
  }
  release() { if (this.pet) { this.pet = null; this.after = 1.1; } }
  tap(zone) {
    const m = this.moves; this.alone = 0; if (this.asleep) return this.begin(this.wake());
    if (zone === "nose" || zone === "muzzle") { m.act("blink"); this.begin(this.boop()); } else if (zone === "paw" && m.pose !== "belly") this.begin(this.ask("paw")); else if (zone === "tail") this.begin(this.startled()); else this.begin(this.noticed());
  }
  *boop() { this.see(() => this.you); this.feel({ wag: 0.2, brow: 1, earUp: 0.4 }); yield 0.35; if (this.chance(0.3)) { this.moves.act("sneeze"); yield 1.3; } else { this.moves.act("lick"); yield 0.8; } this.feel(GLAD, { wag: 0.9 }); this.say("licks his nose."); yield 2.5; }
  *noticed() { this.see(() => this.you); this.feel(GLAD, { wag: 0.8 }); yield* this.face(); if (this.chance(0.5)) this.moves.act(this.chance(0.5) ? "tiltL" : "tiltR"); yield 3; }
  *startled() { const r = this.moves.root, back = V(r.at.x - Math.sin(r.yaw * D), 0.35, r.at.z - Math.cos(r.yaw * D)); this.see(back); this.feel({ brow: 1, earUp: 0.6, wag: 0.1 }); yield 1.1; this.see(() => this.you); this.feel(GLAD, { wag: 1, wagRate: 4 }); yield 2.5; }

  yawToYou() { return Math.atan2(this.eye.x - this.home.x, this.eye.z - this.home.z) / D; }

  /* ------------------------------------------------------ the clock */

  update(dt) {
    const m = this.moves; this.time += dt; this.alone += dt; this.joy = Math.max(0, this.joy - dt * 0.03); this.tired = Math.max(0, this.tired - dt * (m.moving ? 0.01 : 0.045));
    if (this.pet) this.stroking(dt);
    else if (this.after > 0) { this.after -= dt; m.mood.lean *= Math.exp(-4 * dt); if (this.after <= 0) { m.lookDown = 0; this.begin(m.pose === "belly" ? this.ask("belly") : this.content()); } }
    else this.tell(dt);
    const see = typeof this.sees === "function" ? this.sees() : this.sees; if (see) { m.watch.lerp(see, 1 - Math.exp(-16 * dt)); m.eyesOn.copy(see); }
    this.roll(dt); const f = this.things.fly; if (f.visible && f.userData.leaving) { const u = f.userData; u.leaving += dt; u.v.addScaledVector(V(0.5, 0.9 + Math.sin(this.time * 5) * 0.8, -0.6), dt * 1.6).clampLength(0, 1.7); f.position.addScaledVector(u.v, dt); f.rotation.y = Math.atan2(u.v.x, u.v.z); if (u.leaving > 6) f.visible = false; }
  }
  *content() { this.feel(GLAD, { wag: 0.7, wagRate: 2.8 }); this.see(() => this.you); yield 2.5; this.feel({ wag: 0.4, wagRate: 2.2 }); yield this.between(2, 5); }
  tell(dt) {
    for (let i = 0; i < 8; i++) {
      if (typeof this.waits === "number") { this.waits -= dt; if (this.waits > 0) return; this.waits = null; } else if (this.waits) { if (!this.waits(dt)) return; this.waits = null; }
      if (!this.story) this.story = this.idle();
      const n = this.story.next(); if (n.done) this.story = null; else this.waits = n.value; dt = 0;
    }
  }
  /** While a hand is on him everything else waits. */
  stroking(dt) {
    const m = this.moves, p = this.pet; p.t += dt; p.t2 = (p.t2 ?? 0) + dt; m.halt(); m.faceAt = null;
    const calm = smooth(0, 0.6, p.t), head = p.zone === "head" || p.zone === "ear" || p.zone === "muzzle" || p.zone === "nose", live = smooth(0.9, 0.2, p.t2);
    this.feel({ squint: (head ? 0.75 : 0.45) * calm, blink: head ? 0.72 * calm * live : 0, earBack: 0.7 * calm, wag: mix(0.45, 0.85, this.joy), wagRate: mix(2, 2.9, this.joy), jaw: p.zone === "belly" ? 0.4 : 0.1, tongue: p.zone === "belly" ? 0.65 : 0, lean: clamp(-p.side * 7, -7, 7) * calm * live, brow: 0.2 });
    m.lookDown = mix(m.lookDown, head ? 9 * live : p.zone === "neck" ? 14 * live : 0, 1 - Math.exp(-6 * dt)); this.see(() => this.you);
    if (p.zone === "belly") { this.bellyUntil = this.time + 5; p.kick -= dt; if (p.kick < 0 && live > 0.5) { m.kicks = p.side > 0 ? 2 : 3; m.act("kick"); p.kick = this.between(0.75, 1.3); } }
    // The longer it goes on, the further down he goes.
    if (m.ready) { if (m.pose === "stand" && p.t > 2.4) m.take("sit"); else if (m.pose === "sit" && p.t > 7) m.take("down"); else if (m.pose === "down" && p.t > 12 && !head) { m.take("belly"); this.say("rolls over for a belly rub."); } }
  }
  /** The ball's own small world: falls, bounces, rolls, lies still. */
  roll(dt) {
    const b = this.ball, o = this.things.ball;
    if (b.held === "mouth") { b.grab = Math.min(1, (b.grab ?? 1) + dt * 9); const at = this.mouth(); b.at.lerpVectors(b.from ?? at, at, b.grab); }
    else if (b.held === "" && !b.rest) {
      const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
      for (let i = 0; i < n; i++) {
        b.v.y -= 7.5 * h; b.at.addScaledVector(b.v, h);
        if (b.at.y < BALL) { b.at.y = BALL; if (b.v.y < -0.35) { b.v.y *= -0.5; b.v.x *= 0.78; b.v.z *= 0.78; } else { b.v.y = 0; const k = Math.exp(-2.1 * h); b.v.x *= k; b.v.z *= k; } }
      }
      const v = V(b.v.x, 0, b.v.z), far = v.length(); if (far > 1e-3) { o.quaternion.premultiply(o.quaternion.clone().setFromAxisAngle(V(v.z / far, 0, -v.x / far), (far * dt) / BALL)); }
      if (far < 0.03 && b.at.y <= BALL + 1e-4 && Math.abs(b.v.y) < 0.05) { b.rest = true; b.v.set(0, 0, 0); }
    }
    o.position.copy(b.at);
  }
}
export { RUN, TROT, WALK };
