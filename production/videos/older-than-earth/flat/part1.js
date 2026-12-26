// Part 1, 0:00-0:28. All times are seconds in this part, from audio/words.json (Rasalgethi).
import * as K from './kit.js';
const { THREE, C, V, W, seg, win, lerp, clamp, back, rng, cam, toScreen, chip, cross, card, big, ui, group, mesh, std, sprite, pts, TEX } = K;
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
const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 140); conf.frustumCulled = false; K.scene.add(conf); { const R = rng(3), q = ['#38BDF8', '#F5C451', '#f472b6', '#22C55E', '#ffffff']; conf.d = [...Array(140)].map((_, i) => { conf.setColorAt(i, new THREE.Color(q[i % 5])); return [(R() - .5) * 9, 2.5 + R() * 3.5, (R() - .5) * 4, R() * 6.283, R()]; }); }

// clock
const clock = group(), white = std('#e8eef8', { roughness: .3 }); mesh(new THREE.TorusGeometry(2.35, .11, 24, 128), std('#3B82F6', { metalness: .4, roughness: .3, emissive: '#1d4ed8', emissiveIntensity: .5 }), clock); mesh(new THREE.CircleGeometry(2.3, 96), new THREE.MeshBasicMaterial({ color: '#0b1220' }), clock, 0, 0, -.05);
for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, l = i % 5 ? .1 : .3, m = mesh(new THREE.BoxGeometry(i % 5 ? .025 : .07, l, .04), white, clock, (2.12 - l / 2) * Math.sin(a), (2.12 - l / 2) * Math.cos(a)); m.rotation.z = -a; }
const hand = (l, w, m, z) => { const g = group(clock), b = mesh(new THREE.BoxGeometry(w, l, .05), m, g, 0, l / 2 - .2, z); return g; }, hh = hand(1.45, .13, white, .06), mh = hand(2.05, .085, white, .12), sh = hand(2.15, .035, std('#EF4444', { emissive: '#EF4444', emissiveIntensity: .6 }), .18); mesh(new THREE.SphereGeometry(.13, 24, 16), white, clock, 0, 0, .15);
const trail = pts(900, .17, '#7cc8ff'), TR = (() => { const R = rng(13); return [...Array(900)].map(() => [R() * 6.283, 2.7 + R() * 5.5, R(), R()]); })();

// the chain of stops that leads to you
const chain = group(), NX = [-5.35, -3.95, -2.55, -1.15, .25, 1.65, 3.05], nodes = NX.map((x, i) => { const m = mesh(new THREE.SphereGeometry(.40, 40, 28), std('#24406e', { emissive: '#38BDF8', emissiveIntensity: 0 }), chain, x, -.35); m.gl = sprite(TEX[i ? 'blue' : 'gold'], 1.9, chain); m.gl.position.set(x, -.35, -.3); return m; }), links = NX.map((x, i) => { const m = mesh(new THREE.CylinderGeometry(.05, .05, .6, 12), std('#24406e', { emissive: '#38BDF8', emissiveIntensity: 0 }), chain, x + .70, -.35); m.rotation.z = Math.PI / 2; return m; });
const grey = new THREE.Color('#24406e'), cy = new THREE.Color('#38BDF8'), gd = new THREE.Color('#F5C451'), rd = new THREE.Color('#EF4444'), lit = (m, col, k) => { m.material.color.copy(grey).lerp(col, k); m.material.emissive.copy(col); m.material.emissiveIntensity = .28 * k; };
const LIT = [24.84, 25.03, 25.22, 25.42, 25.65, 25.90, 26.18], HOLD = 26.86; // HOLD: one stop fails

const years = (n) => Math.round(n).toLocaleString('en-US');
const full = (t) => { B.mat.uniforms.uB.value = .035; };

K.part({
  breaks: ['with', 'were', 'had', 'or'],
  boxes: ['older', 'oldest', 'calcium', 'iron', 'losing', 'birthday', 'pieces', 'people', 'oceans', 'ground', 'oldest#2', 'backwards', 'every#2', 'happen', "wouldn't"],
  things: [you, earth, crowd, mine, rubble, puff, cake, conf, clock, trail, chain],
  shots: [
    { at: 0, draw(t) { // your body next to the Earth
      place(-2.75, -3.35, 2.95, -.25 + t * .16); show(1, { glow: .45 + .06 * Math.sin(t * 6) }); full(); planet(0, 0); earth.position.set(2.75, -.55, 0); earth.scale.setScalar(2.05); earth.rotation.set(.15, 3.2 + t * .22, 0); cam(0, .1, lerp(10.4, 9.5, seg(t, 0, 2.5)), 0, -.35, 0);
      return () => { const h = toScreen(V(-2.1, .3, .3)), e = toScreen(V(2.75, -2.5, 0)); chip('Your atoms: older', h[0] + 330, 330, back(t, 1.02), { accent: C.gold, at: toScreen(V(-2.75, .52, .2)) }); chip('Earth: 4.5 billion years', e[0], 960, back(t, 1.80), { accent: C.cyan }); }; } },
    { at: 2.50, draw(t) { // what is the oldest thing in there?
      const k = seg(t, 2.5, 4.9); place(0, -3.35, 2.95, lerp(-.35, .1, k)); show(1, { glow: lerp(.35, .62, seg(t, 3.2, 3.8)) + .05 * Math.sin(t * 7) }); cam(0, lerp(-.2, .5, k), lerp(8.6, 5.0, k), 0, lerp(-.4, .56, k), 0);
      return () => { const p = toScreen(V(0, .515, .2)); big('?', p[0] + 330, p[1], back(t, 3.31), 330, C.gold); chip('The oldest thing inside you', W / 2, 960, seg(t, 3.7, 3.95), { accent: C.gold }); }; } },
    { at: 4.86, draw(t) { // not the calcium
      const k = seg(t, 4.8, 6.9); place(-1.5, -3.35, 2.95, lerp(-.55, .15, k)); show(.55, { bone: 1 }); bone.mat.emissiveIntensity = .12 + .45 * win(t, 5.3, 6.4, .3); cam(-.1, .3, lerp(7.3, 6.6, k), -.1, .24, 0);
      return () => { card('Ca', 20, 'Calcium', 1330, 560, back(t, 5.30), C.bone, seg(t, 6.1, 6.3)); chip('In your bones', 1330, 830, back(t, 5.90), { accent: C.bone }); cross(1490, 385, seg(t, 6.10, 6.28), 74); }; } },
    { at: 6.78, draw(t) { // not the iron
      const k = seg(t, 6.7, 8.8); place(1.5, -3.35, 2.95, lerp(.5, -.15, k)); show(.55, { red: 1 }); red.mat.uniforms.uW.value = lerp(-.05, 1.5, seg(t, 6.8, 7.7)); red.mat.uniforms.uT.value = t; red.heart.visible = true; cam(.1, .3, lerp(7.3, 6.6, k), .1, .24, 0);
      return () => { card('Fe', 26, 'Iron', 590, 560, back(t, 7.32), '#F87171', seg(t, 7.97, 8.15)); chip('In your blood', 590, 830, back(t, 7.75), { accent: C.red }); cross(750, 385, seg(t, 7.97, 8.15), 74); }; } },
    { at: 8.60, draw(t) { // a little leaves with every breath
      const k = seg(t, 8.6, 12.2); place(-1.15, -4.1, 2.95, 1.571 - .12); const br = Math.max(win(t, 8.5, 10.1, .5), win(t, 10.2, 12.2, .5)); show(1, { glow: .28 }); puff.visible = true;
      for (let i = 0; i < 1500; i++) { const [q, a, b, c, d] = PR[i], st = i % 2 ? 8.75 : 10.45, u = (t - st - q * .7) / 1.9, on = u > 0 && u < 1; const s = 1 - (1 - clamp(u)) ** 2; puff.a.set(on ? [-.70 + 3.6 * s * (.55 + .6 * d), .56 - .12 * s + (.10 + 1.25 * s) * a + .10 * Math.sin(t * 2 + q * 20) * s, (.08 + 1.1 * s) * b] : [0, -90, 0], i * 3); } puff.up(); puff.material.opacity = .9;
      cam(lerp(.35, .6, k), .25, lerp(6.0, 5.4, k), lerp(.35, .6, k), .22, 0);
      return () => { chip('A little leaves with every breath', 1290, 850, back(t, 9.44), { accent: C.cyan }); }; } },
    { at: 12.25, note: false, draw(t) { // you have a birthday
      cake.visible = true; cake.position.set(0, -2.0, 0); cake.scale.setScalar(1.12 * lerp(.82, 1, back(t, 12.25, .5))); cake.rotation.y = t * .5; flames.forEach((f, i) => f.scale.set(.55 + .08 * Math.sin(t * 17 + i * 2), .85 + .12 * Math.sin(t * 21 + i * 3), 1)); conf.visible = t > 12.8;
      conf.d.forEach(([x, y, z, a, q], i) => { const u = t - 12.8; dummy.position.set(x + .3 * Math.sin(u * 3 + a), y + 1.2 - u * (2.2 + 2 * q), z); dummy.rotation.set(u * 5 + a, a, u * 4 * q); dummy.scale.setScalar(1); dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); }); conf.instanceMatrix.needsUpdate = true;
      cam(0, 1.6, lerp(9.4, 8.7, seg(t, 12.2, 13.5)), 0, -.15, 0); return () => { chip('Your birthday', 1530, 400, back(t, 12.82), { accent: '#f472b6' }); }; } },
    { at: 13.46, draw(t) { // but the pieces are far older
      place(0, -3.35, 2.95, (t - 13.4) * .35 - .4); show(.9 * (1 - seg(t, 13.6, 14.1)), { dots: 1 }); dots.material.opacity = seg(t, 13.5, 13.9); scatter(seg(t, 14.55, 16.3) * .75, t, .9); cam(0, .1, lerp(8.4, 9.6, seg(t, 13.5, 16.3)), 0, -.35, 0);
      return () => { chip('The pieces you’re made of', 1370, 480, back(t, 13.80), { accent: C.cyan, at: toScreen(V(.45, .35, .2)) }); chip('Here long before your birthday', 1410, 700, back(t, 15.07), { accent: C.gold }); }; } },
    { at: 16.24, draw(t) { // before people, before the oceans, before any ground
      const dry = seg(t, 17.78, 18.30), hot = seg(t, 18.95, 19.45), brk = seg(t, 19.55, 21.2), zoom = seg(t, 16.2, 18.2); earth.position.set(0, -1.55, 0); crowd.position.copy(earth.position); const s = 2.2; earth.scale.setScalar(s); crowd.scale.setScalar(s); planet(dry, hot); earth.rotation.set(.35, 3.7 - (t - 16.2) * .32, 0); if (brk > 0) { earth.visible = brk < .30; eHot.material.opacity = 1; eDay.visible = false; } else eDay.visible = true;
      crowd.visible = t < 17.4; men.forEach((p, i) => p.scale.setScalar(Math.max(.001, 1 - seg(t, 16.66 + i * .05, 16.88 + i * .05))));
      rubble.visible = brk > 0; if (brk > 0) { RD.forEach((q, i) => { const e = 1 - (1 - brk) ** 2, r = s * q.r * (1 + 1.0 * e * (.3 + q.q)), a = (t - 19.5) * .25 * (1 + q.q); dummy.position.copy(q.d).multiplyScalar(r).applyAxisAngle(V(.1, 1, 0).normalize(), a); dummy.position.y = dummy.position.y * lerp(1, .5, e) - 1.55 + .95 * e; dummy.rotation.set(a * 3 + i, i, a * 2); dummy.scale.setScalar(q.s * s * lerp(1.7, .8, e)); dummy.updateMatrix(); rubble.setMatrixAt(i, dummy.matrix); }); rubble.instanceMatrix.needsUpdate = true; rubble.material.emissiveIntensity = lerp(.7, .03, seg(t, 19.5, 20.6)); }
      mine.visible = true; mine.material.opacity = .95 * seg(t, 16.3, 16.8); MR.forEach(([a, h, r, w], i) => { const q = a - (t - 16) * w; mine.a.set([s * r * Math.cos(q), -1.55 + .95 * brk + s * h * .8, s * r * Math.sin(q)], i * 3); }); mine.up(); cam(0, .5, lerp(8.6, 9.7, zoom), 0, -.30, 0);
      return () => { const x = 330; chip('Before people', x, 330, win(t, 16.62, 17.75), { accent: C.cyan, size: 44 }); chip('Before the oceans', x, 330, win(t, 17.80, 18.95), { accent: C.amber, size: 44 }); chip('Before solid ground', x, 330, seg(t, 19.0, 19.25), { accent: C.red, size: 44 }); chip('Your atoms: already here', 1560, 900, back(t, 16.75), { accent: C.cyan }); }; } },
    { at: 21.12, note: false, draw(t) { // run time backwards
      const v = seg(t, 22.95, 23.5), u = Math.max(0, t - 22.95), turn = u < .9 ? u * u * 2.6 : 2.6 * .81 + (u - .9) * 4.68; clock.visible = true; clock.position.set(-2.8, -.55, 0); clock.rotation.set(-.08, lerp(.45, .2, seg(t, 21.1, 24.6)), 0); clock.scale.setScalar(lerp(.92, .99, seg(t, 21.1, 24.6)));
      const f = (Math.min(t, 22.95) - 21) * .12; sh.rotation.z = -(f * 6 + 1) + turn * 12; mh.rotation.z = -(f + 1.05) + turn * 6.2; hh.rotation.z = -(f / 12 - 1.05) + turn * 1.2;
      trail.visible = v > 0; trail.material.opacity = v * .8; TR.forEach(([a, r, z, q], i) => { const w = a + turn * (.5 + q * .7), rr = r - ((turn * .35 + z) % 1) * .8; trail.a.set([-2.8 + rr * Math.cos(w), -.55 + rr * Math.sin(w), -1.5 + z], i * 3); }); trail.up(); cam(0, .1, 8.8, 0, -.1, 0);
      const n = u <= 0 ? 0 : 10 ** (u / 1.62 * 9.65); return () => { const x = 1330; if (u <= .0) { big('?', x, 520, back(t, 21.62), 300, C.gold); chip('The oldest piece of you', x, 760, back(t, 21.90), { accent: C.gold }); } else { big(n < 1.5 ? 'TODAY' : years(Math.min(n, 4.5e9)), x, 520, 1, 92, C.gold, K.MONO); big('years ago', x, 630, seg(t, 23.0, 23.2), 58, C.white); chip('◀◀  Time runs backwards', x, 790, back(t, 23.25), { accent: C.cyan }); } }; } },
    { at: 24.62, draw(t) { // every stop had to happen, or no you
      const gone = seg(t, 27.18, 27.75); chain.visible = true; place(4.75, -2.35, 2.35, -.25 + .3 * Math.sin(t)); const on = seg(t, 26.2, 26.45); show((.35 + .65 * on) * (1 - gone), { dots: gone > 0 && t < 28.3 }); if (gone > 0) { dots.material.opacity = 1 - seg(t, 27.6, 28.25); scatter(seg(t, 27.18, 28.4), t, .7); }
      nodes.forEach((m, i) => { const a = seg(t, LIT[i], LIT[i] + .15), bad = i === 3 ? seg(t, HOLD, HOLD + .15) : i > 3 ? seg(t, HOLD + .1 + (i - 3) * .09, HOLD + .2 + (i - 3) * .09) : 0; lit(m, i === 3 && bad > 0 ? rd : i ? cy : gd, i > 3 ? a * (1 - bad) : a); m.scale.setScalar(.85 + .15 * a + .22 * win(t, LIT[i], LIT[i] + .3, .12)); m.gl.material.opacity = (i === 3 && bad > 0 ? 0 : a) * (i > 3 ? 1 - bad : 1); lit(links[i], i === 3 && bad > 0 ? rd : i ? cy : gd, seg(t, LIT[i] + .08, LIT[i] + .2) * (i >= 3 ? 1 - bad : 1)); });
      cam(0, .35, lerp(9.6, 10.3, seg(t, 24.6, 28)), 0, -.25, 0);
      return () => { nodes.forEach((m, i) => { const p = toScreen(m.position); if (i !== 3 || t < HOLD) big('?', p[0], p[1] + 2, seg(t, LIT[i], LIT[i] + .15) * (i > 3 ? 1 - seg(t, HOLD + .1, HOLD + .5) : 1), 58, C.white); }); const p = toScreen(nodes[3].position); cross(p[0], p[1], seg(t, HOLD, HOLD + .15), 62);
        chip('Every stop had to happen', 760, 800, win(t, 25.05, HOLD + .1), { accent: C.cyan }); chip('Miss one, and there’s no you', 760, 800, seg(t, 27.0, 27.2), { accent: C.red }); chip('YOU', toScreen(V(4.75, -2.6, 0))[0], 925, seg(t, 24.7, 24.9) * (1 - gone), { accent: C.cyan }); }; } },
  ],
  cues: [
    { t: .02, s: 'whoosh', db: -14 }, { t: 1.02, s: 'pop', db: -12 }, { t: 1.80, s: 'pop', db: -12, pitch: .8 }, { t: 2.52, s: 'whoosh', db: -10 }, { t: 3.31, s: 'chime', db: -13 },
    { t: 5.30, s: 'pop', db: -12 }, { t: 6.62, s: 'thud', db: -10 }, { t: 6.80, s: 'whoosh', db: -13 }, { t: 7.32, s: 'pop', db: -12 }, { t: 8.40, s: 'thud', db: -6 },
    { t: 8.70, s: 'air', db: -8, len: 1.4 }, { t: 10.5, s: 'air', db: -8, len: 1.6 }, { t: 11.6, s: 'air', db: -8, len: .8 }, { t: 12.27, s: 'pop', db: -5 }, { t: 12.82, s: 'crackle', db: -12 }, { t: 13.35, s: 'chime', db: -25 },
    { t: 14.6, s: 'shimmer', db: -14 }, { t: 16.12, s: 'whoosh', db: -7 }, { t: 16.70, s: 'pop', db: -12 }, { t: 17.80, s: 'pour', db: -14, len: .6 }, { t: 18.50, s: 'crackle', db: -8 }, { t: 19.0, s: 'rumble', db: -14, len: 1.6 }, { t: 20.75, s: 'rumble', db: -15, len: .9 },
    { t: 21.15, s: 'tick', db: -4 }, { t: 21.7, s: 'tick', db: -10 }, { t: 22.2, s: 'tick', db: -10 }, { t: 22.6, s: 'tick', db: -5 }, { t: 23.0, s: 'riser', db: -14, len: 1.2 }, { t: 24.45, s: 'whoosh-big', db: -13 },
    ...LIT.map((x, i) => ({ t: x, s: 'tap', db: -11, pitch: .8 + i * .08 })), { t: HOLD - .08, s: 'hit', db: -13 }, { t: 27.25, s: 'power-down', db: -12 }, { t: 28.0, s: 'air', db: -9, len: .5 },
  ],
});
