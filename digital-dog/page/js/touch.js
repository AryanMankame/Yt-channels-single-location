// Fingers and mouse. On him: stroking. On the ball: pick it up and throw it.
// On the grass: a tap calls him there, a drag walks around him.
import { Quaternion, Raycaster, Vector2, Vector3 } from "three";
import { clamp } from "./moves.js";
import { BALL } from "./things.js";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const both = (zone, bone, [x, y, z], r) => [[zone, `${bone}L`, [x, y, z], r], [zone, `${bone}R`, [-x, y, z], r]];
// Round places that together make up his body, in the standing shape.
const SPOTS = [
  ["nose", "head", [0, 0.552, 0.4195], 0.018], ["muzzle", "head", [0, 0.53, 0.385], 0.042], ["head", "head", [0, 0.56, 0.305], 0.07],
  ["neck", "neck1", [0, 0.41, 0.19], 0.082], ["neck", "neck2", [0, 0.45, 0.24], 0.075],
  ["body", "chest", [0, 0.375, 0.1], 0.104], ["body", "spine2", [0, 0.375, 0.02], 0.1], ["body", "spine1", [0, 0.375, -0.08], 0.09], ["body", "pelvis", [0, 0.38, -0.175], 0.088],
  ...both("ear", "ear1", [0.063, 0.57, 0.308], 0.03), ...both("ear", "ear2", [0.1, 0.543, 0.309], 0.033),
  ...both("leg", "femur", [0.055, 0.31, -0.16], 0.068), ...both("leg", "tibia", [0.065, 0.2, -0.165], 0.036), ...both("leg", "hock", [0.063, 0.075, -0.21], 0.03), ...both("paw", "toesH", [0.063, 0.025, -0.18], 0.04),
  ...both("leg", "humerus", [0.058, 0.3, 0.165], 0.05), ...both("leg", "forearm", [0.063, 0.165, 0.132], 0.034), ...both("paw", "pastern", [0.063, 0.055, 0.148], 0.032), ...both("paw", "toesF", [0.063, 0.022, 0.17], 0.042),
  ...[2, 3, 4, 5, 6].map((i) => ["tail", `tail${i}`, [0, 0.415 + (i - 1) * 0.007, -0.25 - (i - 0.5) * 0.049], 0.034]),
];

export class Touch {
  constructor({ canvas, camera, rig, mind, hair, view }) {
    Object.assign(this, { canvas, camera, rig, mind, hair, view });
    this.ray = new Raycaster(); this.points = new Map(); this.mode = ""; this.hand = V(); this.way = V(); this.press = 0; this.onUse = () => {};
    const on = (n, f) => canvas.addEventListener(n, f, { passive: false });
    on("pointerdown", (e) => this.down(e)); on("pointermove", (e) => this.move(e)); on("pointerup", (e) => this.up(e)); on("pointercancel", (e) => this.up(e, true)); on("contextmenu", (e) => e.preventDefault());
    on("wheel", (e) => { e.preventDefault(); view.nearer(Math.exp(clamp(e.deltaY, -120, 120) * 0.0014)); });
  }
  aim(x, y) { const r = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), this.camera); return this.ray.ray; }
  /** What part of him a ray meets first. */
  meets(ray, grow = 0.012) {
    let best = null;
    for (const [zone, bone, at, r] of SPOTS) {
      const c = this.rig.point(bone, V(...at)), R = r * (this.rig.size[this.rig.id[bone]].x > 1.15 ? 1.2 : 1) + grow, b = V().subVectors(ray.origin, c), h = b.dot(ray.direction), q = h * h - b.lengthSq() + R * R;
      if (q < 0) continue; const t = -h - Math.sqrt(q); if (t > 0 && (!best || t < best.t - (zone === "nose" ? 0.02 : 0))) best = { t, zone, at: V().copy(ray.origin).addScaledVector(ray.direction, t) };
    }
    if (best && this.mind.moves.pose === "belly" && !["head", "ear", "muzzle", "nose"].includes(best.zone)) best.zone = "belly";
    return best;
  }
  ball(x, y) {
    const b = this.mind.ball; if (b.held === "mouth") return false;
    const p = V().copy(b.at).project(this.camera), r = this.canvas.getBoundingClientRect(), d = Math.hypot(r.left + ((p.x + 1) / 2) * r.width - x, r.top + ((1 - p.y) / 2) * r.height - y);
    const size = (BALL / V().copy(b.at).distanceTo(this.camera.position) / Math.tan((this.camera.fov * Math.PI) / 360)) * r.height * 0.5;
    return p.z < 1 && d < Math.max(30, size * 1.5);
  }

  down(e) {
    e.preventDefault(); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* gone already */ }
    this.points.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, trail: [[e.timeStamp, e.clientX, e.clientY]] });
    if (this.points.size === 2) { this.finish(); this.mode = "pinch"; return; } if (this.points.size > 2) return;
    const hit = this.meets(this.aim(e.clientX, e.clientY));
    if (this.ball(e.clientX, e.clientY) && !(hit && hit.t < this.mind.ball.at.distanceTo(this.camera.position) - 0.05)) { this.mode = "ball"; this.mind.ball.held = "hand"; this.mind.ball.rest = false; this.hold = this.aim(e.clientX, e.clientY).clone(); this.mind.begin(this.mind.tease()); }
    else if (hit) { this.mode = "pet"; this.hit = hit; this.hand.copy(hit.at); this.far = hit.t; this.pressing = false; }
    else this.mode = "walk";
    this.canvas.style.cursor = "grabbing";
  }
  move(e) {
    const p = this.points.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse") this.canvas.style.cursor = this.ball(e.clientX, e.clientY) || this.meets(this.aim(e.clientX, e.clientY)) ? "grab" : "default"; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.trail.push([e.timeStamp, e.clientX, e.clientY]); if (p.trail.length > 24) p.trail.shift();
    if (this.mode === "pinch") { const [a, b] = [...this.points.values()], was = Math.hypot(a.x - b.x, a.y - b.y); p.x = e.clientX; p.y = e.clientY; const now = Math.hypot(a.x - b.x, a.y - b.y); if (was > 8 && now > 8) this.view.nearer(was / now); this.view.around(dx * 0.5, dy * 0.5); return; }
    p.x = e.clientX; p.y = e.clientY;
    if (this.mode === "walk") this.view.around(dx, dy);
    else if (this.mode === "ball") this.hold = this.aim(p.x, p.y).clone();
    else if (this.mode === "pet" && (this.pressing || Math.hypot(p.x - p.x0, p.y - p.y0) > 7)) { this.pressing = true; this.feel(p.x, p.y); }
  }
  /** The hand goes over him from where it was to where the finger is now. */
  feel(x, y) {
    const ray = this.aim(x, y), hit = this.meets(ray, 0.02), to = hit ? hit.at : V().copy(ray.origin).addScaledVector(ray.direction, this.far); if (hit) { this.far = hit.t; this.hit = hit; }
    const d = V().subVectors(to, this.hand), n = d.length(); this.hand.copy(to); if (!hit && n > 0) { this.press *= 0.9; return; }
    if (n > 0.0015) this.way.lerp(d.divideScalar(n), 0.35);
    const c = this.rig.id.chest, side = clamp(V().subVectors(to, this.rig.p[c]).applyQuaternion(new Quaternion().copy(this.rig.q[c]).invert()).x / 0.09, -1, 1);
    this.press = 1; this.mind.stroke(this.hit.zone, side, Math.min(0.2, n)); this.onUse("stroke");
  }
  up(e, lost = false) {
    const p = this.points.get(e.pointerId); if (!p) return; this.points.delete(e.pointerId); this.canvas.style.cursor = "";
    if (this.mode === "pinch") { this.mode = this.points.size ? "pinch" : ""; return; }
    const quick = e.timeStamp - p.t0 < 350 && Math.hypot(p.x - p.x0, p.y - p.y0) < 9 && !lost;
    if (this.mode === "ball") this.release(p, quick);
    else if (this.mode === "pet") { if (quick) { this.mind.tap(this.hit.zone); this.onUse("tap"); } else this.mind.release(); }
    else if (this.mode === "walk" && quick) { const r = this.aim(p.x, p.y), t = -r.origin.y / r.direction.y; if (r.direction.y < -0.01 && t < 9) { this.mind.begin(this.mind.come(V().copy(r.origin).addScaledVector(r.direction, t))); this.onUse("come"); } }
    this.finish();
  }
  finish() { if (this.mode === "pet") this.mind.release(); if (this.mode === "ball" && this.mind.ball.held === "hand") this.release(null, false); this.mode = ""; this.pressing = false; this.hold = null; }
  release(p, quick) {
    const f = V(0, 0, -1).applyQuaternion(this.camera.quaternion).setY(0).normalize(), r = V(-f.z, 0, f.x); let sx = 0, sy = 0;
    if (p) { const end = p.trail[p.trail.length - 1], from = p.trail.find(([t]) => end[0] - t < 110) ?? end, dt = Math.max(0.016, (end[0] - from[0]) / 1000), h = this.canvas.clientHeight; sx = (end[1] - from[1]) / h / dt; sy = (from[2] - end[2]) / h / dt; }
    if (quick) return this.toss(); this.hold = null;
    if (sy > 0.4 || Math.abs(sx) > 0.7) { const up = clamp(sy, 0, 3.2); this.mind.throw(V().addScaledVector(f, clamp(1.1 + up * 1.75, 1.1, 5.4)).addScaledVector(r, clamp(sx * 1.5, -3, 3)).setY(clamp(1.3 + up * 0.55, 1.3, 2.9))); this.onUse("throw"); }
    else { this.mind.ball.held = ""; this.mind.throw(V().addScaledVector(f, 0.5)); }
  }
  /** A throw without a flick, for the button. */
  toss() {
    const m = this.mind, b = m.ball; if (b.held === "mouth") { m.drop(); m.begin(m.noticed()); return; }
    const f = V(0, 0, -1).applyQuaternion(this.camera.quaternion).setY(0).normalize(), r = V(-f.z, 0, f.x); b.at.copy(this.camera.position).addScaledVector(f, 0.9).addScaledVector(r, 0.22); b.at.y = Math.max(0.25, this.camera.position.y - 0.28);
    m.throw(V().addScaledVector(f, 3.6 + m.random() * 1.2).addScaledVector(r, (m.random() - 0.5) * 2.6).setY(2.3)); this.onUse("throw");
  }
  update(dt) {
    const k = 1 - Math.exp(-12 * dt), b = this.mind.ball; if (this.mode === "pet") { const p = [...this.points.values()][0]; if (p && !this.pressing && performance.now() - p.t0 > 380) { this.pressing = true; } if (this.pressing && p) this.mind.pet || this.feel(p.x, p.y); }
    const on = this.mode === "pet" && this.pressing ? this.press : 0, H = this.hair.uHand.value, S = this.hair.uStroke.value; if (on) { const n = Math.min(1, k * 2.2); H.x += (this.hand.x - H.x) * (S.w < 0.05 ? 1 : n); H.y += (this.hand.y - H.y) * (S.w < 0.05 ? 1 : n); H.z += (this.hand.z - H.z) * (S.w < 0.05 ? 1 : n); S.x = this.way.x; S.y = this.way.y; S.z = this.way.z; }
    S.w += (on - S.w) * (on ? k : k * 0.35);
    if (b.held === "hand" && this.hold) { const to = V().copy(this.hold.origin).addScaledVector(this.hold.direction, 1.15); to.y = Math.max(BALL, to.y); b.at.lerp(to, 1 - Math.exp(-22 * dt)); b.v.set(0, 0, 0); }
  }
}
