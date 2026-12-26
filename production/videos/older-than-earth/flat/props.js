// Everything the parts share: you, Earth, rocks, clock, stars, dots, animals. Part 1 has its own older copy of the first half.
import * as K from './kit.js';
const { THREE, C, V, W, seg, win, lerp, clamp, back, rng, cam, toScreen, chip, cross, card, big, ui, at, group, mesh, std, sprite, pts, TEX } = K;
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const load = (n, srgb = true) => new THREE.TextureLoader().loadAsync(`../assets/${n}.jpg`).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; });
const [day, relief, heat] = await Promise.all([load('day'), load('relief', false), load('heat', false)]);

// you
const you = group(), B = K.body(you), bone = K.bones(you), red = K.blood(you), heartGlow = sprite(TEX.gold, .5, you); heartGlow.position.set(0, 1.31, .06);
const dots = K.bodyDots(9000, you, .115);
const place = (x, y, s, ry = 0) => { you.visible = true; you.position.set(x, y, 0); you.scale.setScalar(s); you.rotation.set(0, ry, 0); };
const show = (shell, o = {}) => { B.visible = shell > 0; B.mat.uniforms.uA.value = shell; bone.visible = !!o.bone; bone.mat.opacity = o.bone || 1; red.visible = !!o.red; heartGlow.visible = !!o.glow; heartGlow.scale.setScalar(o.glow || .01); dots.visible = !!o.dots; };
// atoms leave the body: k 0 = body, 1 = spread out
const scatter = (k, t, far = 1.1) => { const { a, home: h, dir: d } = dots; for (let i = 0; i < 9000; i++) { const q = clamp(k * 1.5 - .5 * d[i * 4 + 3]), e = q * q * (3 - 2 * q) * far * (.3 + d[i * 4 + 3]), w = .006 * (1 + 6 * q); for (let j = 0; j < 3; j++) a[i * 3 + j] = h[i * 3 + j] + d[i * 4 + j] * e + w * Math.sin(t * 2 + i + j * 2); } dots.up(); };

// Earth, and the same Earth without its seas, then molten
const seaTex = (() => { const w = 1024, h = 512, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; g.drawImage(relief.image, 0, 0, w, h); const r = g.getImageData(0, 0, w, h).data.slice(); g.drawImage(day.image, 0, 0, w, h); const I = g.getImageData(0, 0, w, h), d = I.data; for (let i = 0; i < d.length; i += 4) { const e = r[i] / 255, l = (d[i] + d[i + 1] + d[i + 2]) / 765, k = e < .5 ? .38 + e * .9 : .72 + l * .55; d[i] = 178 * k; d[i + 1] = 128 * k; d[i + 2] = 88 * k; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const earth = group(), globe = new THREE.SphereGeometry(1, 96, 64), eDay = mesh(globe, new THREE.MeshLambertMaterial({ map: day, emissive: '#ffffff', emissiveMap: day, emissiveIntensity: .75 }), earth), eDry = mesh(globe, new THREE.MeshLambertMaterial({ map: seaTex, transparent: true, emissive: '#ffffff', emissiveMap: seaTex, emissiveIntensity: .35 }), earth), eHot = mesh(globe, new THREE.MeshBasicMaterial({ transparent: true, color: '#ffffff' }), earth);
eDry.scale.setScalar(1.002); eHot.scale.setScalar(1.004);
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.drawImage(heat.image, 0, 0, 1024, 512); const I = g.getImageData(0, 0, 1024, 512), d = I.data; for (let i = 0; i < d.length; i += 4) { const h = d[i] / 255, k = clamp((h - .2) / .6); d[i] = 70 + 185 * k; d[i + 1] = 14 + 175 * k * k; d[i + 2] = 8 + 70 * k ** 4; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; eHot.material.map = t; }
const air = sprite(TEX.blue, 3, earth), hotAir = sprite(TEX.fire, 3.3, earth); air.renderOrder = hotAir.renderOrder = -1;
const planet = (dry, hot, a = 1) => { earth.visible = true; eDry.visible = dry > 0; eDry.material.opacity = dry; eHot.visible = hot > 0; eHot.material.opacity = hot; air.visible = hot < 1; air.material.opacity = (1 - dry * .8) * (1 - hot); hotAir.visible = hot > 0; hotAir.material.opacity = hot; };
// people standing on it, and your atoms around it
const crowd = group(), pm = std('#7cc8ff', { emissive: '#2f8dff', emissiveIntensity: .7 }), men = [-.62, -.42, -.21, 0, .2, .41, .63].map((a, i) => { const p = group(crowd), m = mesh(K.bodyShape(), pm, p); p.position.set(Math.sin(a), Math.cos(a), 0); p.rotation.z = -a; m.scale.setScalar(.21 + .02 * (i % 3)); m.position.y = -.004; m.rotation.y = i * .7 - 2; return p; });
const mine = pts(420, .24, '#38BDF8'), MR = (() => { const R = rng(9); return [...Array(420)].map(() => [R() * 6.283, (R() - .5) * 1.5, 1.35 + R() * 1.4, .3 + R() * .5]); })();
const rubble = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#4a3a34', emissive: '#ff3a08', emissiveIntensity: .45, roughness: .9, flatShading: true }), 700); rubble.frustumCulled = false; K.scene.add(rubble);
const RD = (() => { const R = rng(21); return [...Array(700)].map(() => { const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u), r = Math.cbrt(R()); return { d: V(s * Math.cos(a), u, s * Math.sin(a)), r, s: .025 + .055 * R() ** 2, q: R() }; }); })(), dummy = new THREE.Object3D();

// the breath: puffs of tiny dots from the mouth
const puff = pts(1500, .085, ['#cfe8ff', '#7cc8ff', '#ffffff']), PR = (() => { const R = rng(31); return [...Array(1500)].map(() => [R(), R() - .5, R() - .5, R() - .5, R()]); })();

// birthday cake
const cake = group(), cream = std('#fff3e2'), pink = std('#f472b6'), flames = []; mesh(new THREE.CylinderGeometry(2.25, 2.25, .12, 64), std('#dbe4f0', { metalness: .3, roughness: .25 }), cake, 0, -.06); mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.0, 64), pink, cake, 0, .5); mesh(new THREE.CylinderGeometry(1.15, 1.15, .8, 64), cream, cake, 0, 1.4);
for (const [r, y, n, m] of [[1.68, 1.0, 26, cream], [1.68, .06, 30, cream], [1.13, 1.8, 18, pink], [1.17, 1.05, 20, pink]]) for (let i = 0; i < n; i++) mesh(new THREE.SphereGeometry(.13, 16, 12), m, cake, r * Math.cos(i / n * 6.283), y, r * Math.sin(i / n * 6.283));
for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, x = .68 * Math.cos(a), z = .68 * Math.sin(a); mesh(new THREE.CylinderGeometry(.055, .055, .7, 16), std(['#38bdf8', '#f5c451', '#a78bfa'][i % 3]), cake, x, 2.15, z); const f = sprite(TEX.gold, .7, cake); f.position.set(x, 2.66, z); flames.push(f); }

// clock
const clock = group(), white = std('#e8eef8', { roughness: .3 }); mesh(new THREE.TorusGeometry(2.35, .11, 24, 128), std('#3B82F6', { metalness: .4, roughness: .3, emissive: '#1d4ed8', emissiveIntensity: .5 }), clock); mesh(new THREE.CircleGeometry(2.3, 96), new THREE.MeshBasicMaterial({ color: '#0b1220' }), clock, 0, 0, -.05);
for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, l = i % 5 ? .1 : .3, m = mesh(new THREE.BoxGeometry(i % 5 ? .025 : .07, l, .04), white, clock, (2.12 - l / 2) * Math.sin(a), (2.12 - l / 2) * Math.cos(a)); m.rotation.z = -a; }
const hand = (l, w, m, z) => { const g = group(clock), b = mesh(new THREE.BoxGeometry(w, l, .05), m, g, 0, l / 2 - .2, z); return g; }, hh = hand(1.45, .13, white, .06), mh = hand(2.05, .085, white, .12), sh = hand(2.15, .035, std('#EF4444', { emissive: '#EF4444', emissiveIntensity: .6 }), .18); mesh(new THREE.SphereGeometry(.13, 24, 16), white, clock, 0, 0, .15);
const trail = pts(900, .17, '#7cc8ff'), TR = (() => { const R = rng(13); return [...Array(900)].map(() => [R() * 6.283, 2.7 + R() * 5.5, R(), R()]); })();


export { you, B, bone, red, heartGlow, dots, place, show, scatter, earth, eDay, eDry, eHot, planet, rubble, crowd, men, mine, MR, clock, trail, dummy, puff, PR };
export const ALL = [you, earth, crowd, mine, rubble, puff, cake, clock, trail];
export const own = (o) => { ALL.push(o); return o; }; // everything in ALL is hidden before each frame

// colour every body dot: f(i, height 0..1, random 0..1) -> [r,g,b]
const dc = dots.geometry.attributes.color; export const DR = (() => { const R = rng(404); return [...Array(9000)].map(() => R()); })();
export const paint = (f) => { for (let i = 0; i < 9000; i++) { const q = f(i, dots.home[i * 3 + 1] / 1.75, DR[i]); dc.array.set(q, i * 3); } dc.needsUpdate = true; };
export const RGB = { blue: [.12, .55, 1], cyan: [.3, .8, 1], white: [.8, .9, 1], gold: [1, .66, .18], orange: [1, .32, .06], red: [1, .12, .1], purple: [.62, .28, 1], grey: [.45, .5, .56], dim: [.05, .08, .14], bone: [.95, .88, .72] };
export const mix = (a, b, k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k));

// Earth going backwards into rocks: k 0 = whole hot planet, 1 = a wide cloud of rocks
export const rocks = (k, t, s, x, y, wide = 1) => { rubble.visible = k > 0; const e = 1 - (1 - k) ** 1.6; RD.forEach((q, i) => { const r = s * q.r * (1 + wide * e * (.3 + q.q)), a = t * .09 * (1 + q.q) + k * .4; dummy.position.copy(q.d).multiplyScalar(r).applyAxisAngle(V(.1, 1, 0).normalize(), a); dummy.position.y = dummy.position.y * lerp(1, .5, e) + y; dummy.position.x += x; dummy.rotation.set(a * 3 + i, i, a * 2); dummy.scale.setScalar(q.s * s * lerp(1.7, .8, e)); dummy.updateMatrix(); rubble.setMatrixAt(i, dummy.matrix); }); rubble.instanceMatrix.needsUpdate = true; rubble.material.emissiveIntensity = lerp(.7, .03, seg(k, 0, .6)); };
// clock on the left, hands running backwards from time r0, and the big counter on the right
export const runBack = (t, r0) => { const u = Math.max(0, t - r0), turn = 2.2 * u * u / (u + .9); clock.visible = true; clock.position.set(-2.8, -.55, 0); clock.rotation.set(-.08, .32, 0); clock.scale.setScalar(.95); sh.rotation.z = -1 + turn * 2.4; mh.rotation.z = -1.05 + turn * 1.3; hh.rotation.z = 1.05 + turn * .25; trail.visible = u > 0; trail.material.opacity = seg(u, 0, .8) * .7; TR.forEach(([a, r, z, q], i) => { const w = a + turn * (.12 + q * .15); trail.a.set([-2.8 + r * Math.cos(w), -.55 + r * Math.sin(w), -1.5 + z], i * 3); }); trail.up(); cam(0, .1, 8.8, 0, -.1, 0); };
export const years2 = (n) => Math.round(n).toLocaleString('en-US');
export const counter = (n, a, x = 1370, y = 510) => { big(n < 1 ? 'TODAY' : years2(n), x, y, a, 88, C.gold, K.MONO); big('years ago', x, y + 115, n < 1 ? 0 : a, 58, C.white); };

// stars: a mottled bright ball with a glow. .set(x,y,r,hex,glow)
const mott = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.drawImage(heat.image, 0, 0, 1024, 512); const I = g.getImageData(0, 0, 1024, 512), d = I.data; for (let i = 0; i < d.length; i += 4) { const v = 205 + 50 * clamp(d[i] / 255); d[i] = d[i + 1] = d[i + 2] = v; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const soft = K.glowTex('rgba(255,255,255,.75)', 'rgba(255,255,255,.26)'), TC = new THREE.Color();
export function star() { const g = own(group()), m = mesh(globe, new THREE.MeshBasicMaterial({ map: mott, toneMapped: false, transparent: true }), g), h = sprite(soft, 1, g); h.renderOrder = -1; g.ball = m; g.halo = h; g.set = (x, y, r, col, glow = 1, a = 1, z = 0) => { g.visible = a > 0 && r > 0; g.position.set(x, y, z); m.scale.setScalar(r); m.material.color.set(col); m.material.opacity = a; h.scale.setScalar(r * 4.4); h.material.color.set(col); h.material.opacity = Math.min(1, glow) * a; return g; }; return g; }
export const mixHex = (a, b, k) => '#' + new THREE.Color(a).lerp(TC.set(b), clamp(k)).getHexString();
// an exploding shell of dots. .set(x,y,k 0..1,radius,opacity)
export function burst(n = 5000, cols = ['#ff7a2a', '#ffb347', '#ffffff', '#38BDF8'], size = .12, seed = 5) { const m = own(pts(n, size, cols)), R = rng(seed), d = []; for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u), f = 1 + .22 * Math.sin(a * 5 + u * 7) + .15 * Math.sin(a * 11 - u * 13); d.push([s * Math.cos(a), u, s * Math.sin(a), (.25 + .75 * Math.cbrt(R())) * f]); } m.dirs = d; m.set = (x, y, k, r, op = 1, t = 0) => { m.visible = k > 0 && op > 0; const e = 1 - (1 - clamp(k)) ** 2.4; for (let i = 0; i < n; i++) { const q = d[i], w = r * e * q[3]; m.a[i * 3] = x + q[0] * w + .03 * Math.sin(t + i); m.a[i * 3 + 1] = y + q[1] * w; m.a[i * 3 + 2] = q[2] * w; } m.up(); m.material.opacity = op; return m; }; return m; }
export const flash = own(sprite(TEX.gold, 1)); export const pow = (x, y, r, a) => { flash.visible = a > .01; flash.position.set(x, y, .5); flash.scale.setScalar(r); flash.material.opacity = a; };
// a big cold cloud of soft dust. .set(amount, t)
export function cloud(n = 7000) { const g = own(group()), a = pts(n, .21, ['#5b8fd9', '#8f7bd6', '#3f6fb0', '#c79bd8', '#ffffff'], g), h = pts(90, 6.4, ['#2f5ea8', '#5a3a9c', '#1f4c8c', '#6a3f9a'], g, soft), R = rng(61), P = []; const f = () => { const x = (R() + R() + R() - 1.5) * 11, y = (R() + R() - 1) * 3.4 + 1.0 * Math.sin(x * .7) - .3, z = (R() - .6) * 7; return [x, y, z]; }; for (let i = 0; i < n; i++) P.push(f()); h.a.set([...Array(90)].flatMap(f)); h.up(); g.set = (k, t, dx = 0) => { g.visible = k > 0; a.material.opacity = k * .85; h.material.opacity = k * .42; g.rotation.y = .05 * Math.sin(t * .1); h.position.x = t * .04; for (let i = 0; i < n; i++) { const p = P[i]; a.a[i * 3] = p[0] + .25 * Math.sin(t * .15 + p[1] * 1.3) + dx; a.a[i * 3 + 1] = p[1] + .22 * Math.sin(t * .12 + p[0]); a.a[i * 3 + 2] = p[2]; } a.up(); }; return g; }
// little balls (protons red, neutrons grey), used for atoms' centres
const bg = new THREE.SphereGeometry(1, 28, 20); export const PM = std('#ef4444', { roughness: .35 }), NM = std('#aeb8c6', { roughness: .35 }), ball = (m, r, p, x = 0, y = 0, z = 0) => { const q = mesh(bg, m, p, x, y, z); q.scale.setScalar(r); return q; };
export const clump = (n, r) => { const o = [], k = r * 1.75 * Math.cbrt(n) * .5; for (let i = 0; i < n; i++) { const y = n === 1 ? 0 : 1 - 2 * (i + .5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y); o.push(V(s * Math.cos(a) * k, y * k, s * Math.sin(a) * k)); } return o; };

// models
const GL = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export async function model(name, h, clip) { const g = await GL.loadAsync(`models/${name}.glb`), o = own(group()), s = g.scene, q = group(o); q.add(s); s.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; } }); let mx, len = 1; if (clip) { const a = g.animations.find((x) => x.name.endsWith(clip)); mx = new THREE.AnimationMixer(s); mx.clipAction(a).play(); len = a.duration; mx.setTime(0); } s.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(s, true), z = b.getSize(V()), c = b.getCenter(V()), k = h / z.y; s.position.set(-c.x * k, -b.min.y * k, -c.z * k); s.scale.multiplyScalar(k); o.pose = (t) => mx && mx.setTime(((t % len) + len) % len); o.meshes = []; s.traverse((m) => m.isMesh && o.meshes.push(m)); return o; }
// your atoms inside an animal or a thing: dots that follow its skin
export function inside(o, n = 500, size = .16, col = '#38BDF8') { const p = own(pts(n, size, col)), R = rng(88), pick = [], tot = o.meshes.reduce((a, m) => a + m.geometry.attributes.position.count, 0); p.material.depthTest = false; for (let i = 0; i < n; i++) { let k = Math.floor(R() * tot), j = 0; while (k >= o.meshes[j].geometry.attributes.position.count) k -= o.meshes[j++].geometry.attributes.position.count; pick.push([j, k, R() * .35, R() * 6.28]); } const v = V(), c = V(); p.set = (t, op = 1) => { p.visible = op > 0; p.material.opacity = op; o.updateMatrixWorld(true); pick.forEach(([j, k, f, a], i) => { const m = o.meshes[j]; m.getVertexPosition(k, v).applyMatrix4(m.matrixWorld); if (i) { c.fromArray(p.a, ((i * 7) % i) * 3); v.lerp(c, f * .4); } p.a.set([v.x + .03 * Math.sin(t + a), v.y + .03 * Math.cos(t + a), v.z], i * 3); }); p.up(); }; return p; }
export const flat = std; // plain materials
