// Puts him in the meadow and keeps everything going.
import * as T from "three";
import { body, COATS, load, wear } from "./coat.js";
import { keeper } from "./keep.js";
import { light } from "./light.js";
import { Mind } from "./mind.js";
import { clamp, mix, Moves, smooth } from "./moves.js";
import { Rig } from "./rig.js";
import { things as makeThings } from "./things.js";
import { Touch } from "./touch.js";
import { meadow } from "./world.js";

const $ = (id) => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const calm = matchMedia("(prefers-reduced-motion: reduce)"), canvas = $("meadow");
const DOG_BYTES = 919602;

// How much to draw, best first. Slow devices move down the list by themselves.
const LEVELS = [{ px: 2, hair: 1, grass: 1 }, { px: 2, hair: 0.72, grass: 0.8 }, { px: 1.6, hair: 0.52, grass: 0.62 }, { px: 1.3, hair: 0.38, grass: 0.45 }, { px: 1, hair: 0.27, grass: 0.32 }];

/** Where the person stands and looks. */
class View {
  constructor(camera) { this.camera = camera; this.az = 0.42; this.el = 0.11; this.dist = 2.9; this.to = { az: 0.42, el: 0.11, dist: 2.9 }; this.mid = V(0, 0.33, 0); this.spin = 0; this.fov = 28; this.lift = 0; this.rise = 0; }
  around(dx, dy) { const k = 260 / Math.max(320, Math.min(canvas.clientWidth, 900)); this.to.az -= dx * 0.011 * k; this.to.el = clamp(this.to.el + dy * 0.006 * k, 0.035, 1.05); }
  nearer(k) { this.to.dist = clamp(this.to.dist * k, 1.05, 4.4); }
  /** Fits the picture to the screen. The row of buttons takes the same room on every screen, so a low one shows more around him. */
  shape(w, h) { const tall = h > w, room = 1 + Math.max(0, 76 / h - 0.09) * 1.1; this.fov = (Math.atan(Math.tan(((tall ? 14.5 : 12.5) * Math.PI) / 180) * room) * 360) / Math.PI; this.camera.aspect = w / h; this.lift = Math.min(h * 0.105, 42); this.w = w; this.h = h; this.camera.fov = this.fov; this.camera.setViewOffset(w, h, 0, this.lift, w, h); this.camera.updateProjectionMatrix(); }
  /** `high` is how high his head is, `over` how much to look down on him. */
  update(dt, root, home, high, over = 0) {
    const k = 1 - Math.exp(-10 * dt); this.az += (this.to.az - this.az) * k; this.el += (this.to.el - this.el) * k; this.dist += (this.to.dist - this.dist) * k;
    const d = V().subVectors(root, home).setY(0), far = d.length(), part = mix(0.9, 0.42, smooth(0.4, 4, far)), want = V().copy(home).addScaledVector(d, part); want.y = mix(mix(0.3, high, 0.55), high - 0.03, smooth(2.2, 1.1, this.dist));
    this.mid.lerp(want, 1 - Math.exp(-3.2 * dt)); this.rise += (over * (1 - smooth(0.2, 0.7, this.el)) - this.rise) * (1 - Math.exp(-2.4 * dt));
    const c = this.camera, el = this.el + this.rise; c.position.set(Math.sin(this.az) * Math.cos(el), Math.sin(el), Math.cos(this.az) * Math.cos(el)).multiplyScalar(this.dist).add(this.mid); c.position.y = Math.max(0.1, c.position.y); c.lookAt(this.mid); c.updateMatrixWorld();
  }
}

async function start(kept) {
  const word = $("word"), bar = $("bar");
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); } catch { word.textContent = "This browser can't show 3D, so he can't come out here. Try another browser, or turn on hardware acceleration."; bar.hidden = true; return; }
  renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.autoClear = false; renderer.info.autoReset = true;
  const fonts = document.fonts?.load('700 40px "Baloo 2"').catch(() => {});
  const data = await load("./dog.json", (n) => { bar.firstElementChild.style.width = `${Math.min(70, (n / DOG_BYTES) * 70)}%`; });
  word.textContent = "Here he comes…"; await new Promise((r) => setTimeout(r, 30));

  const scene = new T.Scene(), dark = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 0.05, 90), view = new View(camera);
  const field = meadow(renderer), rig = new Rig(data.head), dog = await body(data, rig.out, (k) => { bar.firstElementChild.style.width = `${70 + k * 30}%`; }), stuff = makeThings(), moves = new Moves(rig);
  scene.add(field.group, dog.group, stuff.group); dark.add(dog.shadow, stuff.shade);

  const rt = new T.WebGLRenderTarget(1024, 1024, { depthBuffer: true }); rt.depthTexture = new T.DepthTexture(1024, 1024, T.UnsignedIntType); rt.depthTexture.compareFunction = T.LessEqualCompare; rt.depthTexture.minFilter = rt.depthTexture.magFilter = T.LinearFilter;
  const sun = new T.OrthographicCamera(-0.72, 0.72, 0.72, -0.72, 0.1, 5);

  let name = "", coat = "golden";
  const tell = (text) => { $("news").textContent = `${name || "Your dog"} ${text}`; };
  view.update(1, V(), V(), 0.5); const mind = new Mind({ moves, things: stuff, eye: camera.position, say: tell, still: calm.matches });
  const touch = new Touch({ canvas, camera, rig, mind, hair: dog.hair, view });

  /* ---- size and quality */
  const touchy = matchMedia("(pointer: coarse)").matches; let level = touchy ? 1 : 0;
  const quality = (n) => { level = clamp(n, 0, LEVELS.length - 1); const q = LEVELS[level]; dog.thick(q.hair); field.thick(q.grass); size(); };
  function size() { const w = canvas.parentElement.clientWidth, h = canvas.parentElement.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LEVELS[level].px)); renderer.setSize(w, h, false); view.shape(w, h); const tan = Math.tan((view.fov * Math.PI) / 360), px = h * renderer.getPixelRatio(); light.uPixel.value = (2 * tan) / px; field.scale.value = px / tan / 2; }
  quality(level); let drawn = false; new ResizeObserver(() => { size(); if (drawn) draw(); }).observe(canvas.parentElement);

  /* ---- one moment */
  const feet = light.uFeet.value; let time = 0;
  function step(dt) {
    time += dt; if (!calm.matches) { light.uTime.value = time; const g = 0.45 + 0.35 * Math.sin(time * 0.31) + 0.2 * Math.sin(time * 0.83 + 1); light.uBreeze.value.set(0.8 * g, -0.35 * g); } else light.uBreeze.value.set(0.2, -0.1);
    touch.update(dt); mind.update(dt); moves.update(dt); stuff.update(rig, dt, time); dog.hair.uDrag.value.copy(moves.drag);
    view.update(dt, moves.root.at, mind.home, rig.p[rig.id.head].y, moves.pose === "belly" ? 0.32 : 0); field.focus.set(view.mid.x, view.mid.z);
    moves.paws.forEach((p, i) => feet[i].set(p.p.x, p.p.y, p.p.z, 0.05)); const hip = rig.p[rig.id.pelvis], chest = rig.p[rig.id.chest]; feet[4].set(hip.x, hip.y - 0.1, hip.z, 0.14); feet[5].set(chest.x, chest.y - 0.13, chest.z, 0.15); feet[6].set(stuff.ball.position.x, stuff.ball.position.y - 0.02, stuff.ball.position.z, 0.05);
    rig.eyes(moves.eyesOn, dog.turn);
  }
  function draw() {
    const mid = V().copy(moves.root.at).setY(0.26); sun.position.copy(light.uSun.value).multiplyScalar(2.5).add(mid); sun.lookAt(mid); sun.updateMatrixWorld(); light.uShadowMap.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse);
    light.uShadow.value = null; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(dark, sun); renderer.setRenderTarget(null); light.uShadow.value = rt.depthTexture;
    light.uEye.value.copy(camera.position); dog.eye.uniforms.uCamUp.value.set(0, 1, 0).applyQuaternion(camera.quaternion); dog.eye.uniforms.uCamSide.value.set(1, 0, 0).applyQuaternion(camera.quaternion);
    renderer.clear(); renderer.render(scene, camera); drawn = true;
  }
  let last = 0, running = true;
  function frame(now) {
    if (!running) return; requestAnimationFrame(frame); const ms = now - last; last = now; if (ms > 400 || ms <= 0) { step(1 / 60); draw(); return; }
    pace(ms); step(Math.min(0.05, ms / 1000)); draw();
  }
  // Too slow for a while: draws less, until it is smooth. Where that doesn't help (a phone
  // saving its battery shows 30 pictures a second whatever there is to draw) it goes back.
  let sum = 0, trial = null; const times = [];
  function pace(ms) {
    times.push(ms); sum += ms; if (times.length < 14 || sum < 800) return;
    // The few slowest pictures are hiccups, not the pace.
    const most = times.sort((a, b) => a - b).slice(0, Math.ceil(times.length * 0.8)), mean = most.reduce((a, b) => a + b) / most.length; times.length = sum = 0;
    if (mean < 21) { trial = null; return; }
    if (trial?.over) { if (mean < trial.ms * 1.5) return; trial = null; }
    if (trial && mean > trial.ms * 0.88) { if (++trial.n < 3 && level < LEVELS.length - 1) quality(level + 1); else { if (mean > trial.ms * 0.95) quality(trial.level); trial = { over: true, ms: mean }; } return; }
    if (level === LEVELS.length - 1) return;
    trial = { level, ms: mean, n: 1 }; quality(level + (mean > 48 ? 2 : 1));
  }
  document.addEventListener("visibilitychange", () => { last = performance.now(); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); running = false; word.textContent = "The picture was lost. Reload the page and he'll be back."; $("wait").hidden = false; });

  /* ---- name and coat */
  const box = $("who"), field_ = $("name"), open = (yes) => { box.hidden = !yes; $("call").setAttribute("aria-expanded", yes); if (yes) field_.focus(); else if (touchy) document.activeElement?.blur(); else $("call").focus(); };
  const show = () => { $("called").textContent = name || "Name your dog"; stuff.engrave(name); wear(coat); $("worn").textContent = COATS[coat].name; for (const r of document.querySelectorAll("[name=coat]")) r.checked = r.value === coat; if (document.activeElement !== field_) field_.value = name; };
  const store = keeper((d) => { name = clean(d.name); coat = COATS[d.coat] ? d.coat : "golden"; show(); });
  function clean(s) { return String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 14); }
  $("coats").append(...Object.entries(COATS).map(([k, c]) => { const l = document.createElement("label"), i = document.createElement("input"), s = document.createElement("span"); i.type = "radio"; i.name = "coat"; i.value = k; i.id = `coat-${k}`; s.textContent = l.title = c.name; l.style.setProperty("--coat", c.swatch); l.style.setProperty("--coat2", c.second ?? c.swatch); l.append(i, s); return l; }));
  $("coats").addEventListener("change", (e) => { coat = e.target.value; show(); store.save({ name, coat }); });
  field_.addEventListener("input", () => { name = clean(field_.value); show(); store.save({ name, coat }); });
  $("call").addEventListener("click", () => open(box.hidden)); box.addEventListener("submit", (e) => { e.preventDefault(); open(false); if (name) { tell("has a new name tag."); mind.begin(mind.noticed()); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) open(false); }); canvas.addEventListener("pointerdown", () => { if (!box.hidden) { box.hidden = true; $("call").setAttribute("aria-expanded", false); document.activeElement?.blur(); } });
  show(); fonts?.then(() => stuff.engrave(name));

  /* ---- buttons, keys and the one hint */
  const DO = { sit: () => mind.begin(mind.ask("sit")), down: () => mind.begin(mind.ask("down")), paw: () => mind.begin(mind.ask("paw")), belly: () => mind.begin(mind.ask("belly")), ball: () => touch.toss(), treat: () => mind.begin(mind.treat()) };
  $("ask").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { mind.release(); DO[b.dataset.do]?.(); } });
  let petting = 0; $("pet").addEventListener("click", () => { clearInterval(petting); let n = 0; petting = setInterval(() => { if (++n > 50) { clearInterval(petting); mind.release(); return; } mind.stroke("head", 0.3, 0.02); }, 50); });
  canvas.addEventListener("keydown", (e) => { const k = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -22], ArrowDown: [0, 22] }[e.key]; if (k) { e.preventDefault(); view.around(...k); } if (e.key === "+" || e.key === "=") view.nearer(0.88); if (e.key === "-") view.nearer(1.14); });
  const used = new Set(), hint = $("hint"); touch.onUse = (what) => { used.add(what); if (used.has("stroke") && used.has("throw")) hint.classList.add("gone"); };
  setTimeout(() => hint.classList.add("gone"), 24000);

  // After a new version of the page he carries on where he was.
  if (kept?.az !== undefined) { const { az, el, dist } = kept; Object.assign(view.to, { az, el, dist }); Object.assign(view, { az, el, dist }); }
  window.claude?.hot?.snapshot?.(() => ({ az: view.to.az, el: view.to.el, dist: view.to.dist, met: true }));
  if (kept?.met) { moves.place(V(), mind.yawToYou(), "sit"); mind.begin(mind.content(), false); } else mind.begin(mind.greet());
  step(1 / 60); draw(); document.body.classList.add("here"); setTimeout(() => ($("wait").hidden = true), 700);
  requestAnimationFrame((t) => { last = t; frame(t + 16); });
  window.dog = { mind, moves, view, touch, rig, stuff, dog, field, renderer, step, draw, quality, pace, level: () => level, pause() { running = false; }, go() { running = true; last = performance.now(); requestAnimationFrame(frame); } };
}

const hot = window.claude?.hot, go = (d) => start(d).catch((e) => { console.error(e); $("word").textContent = "He couldn't get here. Check the connection and reload the page."; $("bar").hidden = true; });
if (hot?.ready) hot.ready(go); else go(hot?.data ?? {});
