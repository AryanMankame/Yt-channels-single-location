// Part 1. Every time comes from the spoken words: at('phrase', word number). Calm pace: 5 pictures in 38 s, soft fades, one label at a time.
import * as K from './kit.js';
const { THREE, C, V, W, seg, win, lerp, clamp, back, rng, cam, toScreen, chip, cross, card, big, ui, at, group, mesh, std, sprite, pts, TEX } = K;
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

// the chain of stops that leads to you
const chain = group(), NX = [-5.35, -3.95, -2.55, -1.15, .25, 1.65, 3.05], nodes = NX.map((x, i) => { const m = mesh(new THREE.SphereGeometry(.40, 40, 28), std('#24406e', { emissive: '#38BDF8', emissiveIntensity: 0 }), chain, x, -.35); m.gl = sprite(TEX[i ? 'blue' : 'gold'], 1.9, chain); m.gl.position.set(x, -.35, -.3); return m; }), links = NX.map((x, i) => { const m = mesh(new THREE.CylinderGeometry(.05, .05, .6, 12), std('#24406e', { emissive: '#38BDF8', emissiveIntensity: 0 }), chain, x + .70, -.35); m.rotation.z = Math.PI / 2; return m; });
const grey = new THREE.Color('#24406e'), cy = new THREE.Color('#38BDF8'), gd = new THREE.Color('#F5C451'), rd = new THREE.Color('#EF4444'), lit = (m, col, k) => { m.material.color.copy(grey).lerp(col, k); m.material.emissive.copy(col); m.material.emissiveIntensity = .28 * k; };
// when things are said
const OLDER = at('older than'), EARTH = at('older than the earth', 3), SO = at("so what's"), OLDEST = at('oldest thing'), CA = at("it isn't the calcium"), CA1 = at('calcium in'), BONES = at('calcium in your bones', 3), FE = at("it isn't the iron"), FE1 = at('iron in'), BLOOD = at('iron in your blood', 3), LOSE = at("and you're losing"), BREATH = at('with every breath', 1), BDAY = at('you have a birthday'), PIECES = at('but the pieces'), LONG = at('here long before'), PEOPLE = at('before people'), SEAS = at('before the oceans'), GROUND = at('before there was any ground'), CRUST = at('any ground to stand', 1), FIND = at('to find the oldest'), RUN = at('run time backwards'), STOPS = at('and every stop'), HAPPEN = at('happen or'), OR = at('or you'), HERE = at("wouldn't be here", 2);
const LIT = NX.map((_, i) => STOPS + .3 + i * (HAPPEN - STOPS - .3) / 6), HOLD = OR + .15; // HOLD: one stop fails

const years = (n) => Math.round(n).toLocaleString('en-US'), RX = 1370; // RX: middle of the right side

K.part({
  breaks: ['with', 'were', 'had', 'or'],
  boxes: ['older', 'oldest', 'calcium', 'iron', 'losing', 'birthday', 'pieces', 'people', 'oceans', 'ground', 'backwards', 'happen', "wouldn't"],
  things: [you, earth, crowd, mine, rubble, puff, cake, clock, trail, chain],
  shots: [
    { at: 0, draw(t) { // one long take: you stay on the left, the right side changes with the words
      const go = seg(t, SO - .3, SO + 2.6), side = seg(t, LOSE - .5, LOSE + 1.3), gold = 1 - seg(t, CA - .6, CA + .2) + seg(t, LOSE, LOSE + 1), bk = seg(t, CA - .4, CA + .6) * (1 - seg(t, FE - .4, FE + .5)), rd = seg(t, FE - .2, FE + .4) * (1 - seg(t, LOSE - .5, LOSE + .3));
      place(lerp(-2.6, -2.0, go), -3.35, 2.95, -.22 + .012 * t + 1.45 * side); show(1 - .4 * Math.max(bk, rd), { glow: gold > .02 ? gold * (.45 + .03 * Math.sin(t * 2.5)) : 0, bone: bk, red: rd > 0 }); red.mat.uniforms.uW.value = lerp(-.05, 1.5, seg(t, FE, FE + 1.8)) * (rd < 1 && t > LOSE - 1 ? rd : 1); red.mat.uniforms.uT.value = t * .6; red.heart.material.transparent = true; red.heart.material.opacity = rd;
      const bye = seg(t, SO - .7, SO + 1.1); if (bye < 1) { planet(0, 0); earth.position.set(2.75 + 6.5 * bye, -.55, 0); earth.scale.setScalar(2.05); earth.rotation.set(.15, 3.2 + t * .09, 0); }
      puff.visible = side > 0; if (side > 0) { for (let i = 0; i < 1500; i++) { const [q, a, b, , d] = PR[i], st = i % 2 ? LOSE + .9 : BREATH + .5, u = (t - st - q * 1.1) / 3.6, on = u > 0 && u < 1, e = 1 - (1 - clamp(u)) ** 1.8; puff.a.set(on ? [-1.52 + 4.4 * e * (.45 + .6 * d), 1.28 - .75 * e + (.10 + 1.5 * e) * a + .08 * Math.sin(t + q * 20) * e, (.08 + 1.2 * e) * b] : [0, -90, 0], i * 3); } puff.up(); puff.material.opacity = .95; }
      const d = lerp(lerp(10.3, 9.9, seg(t, 0, SO)), 7.0, go); cam(0, lerp(.1, .3, go), d - .012 * Math.max(0, t - SO - 2.6), 0, lerp(-.35, .22, go), 0);
      return () => { chip('Your atoms: older', 960, 330, win(t, OLDER, SO - .4, .5), { accent: C.gold, at: toScreen(V(you.position.x, .52, .2)) }); chip('Earth: 4.5 billion years', toScreen(V(2.75, -2.5, 0))[0], 960, win(t, EARTH - .2, SO - .4, .5), { accent: C.cyan });
        big('?', RX, 540, win(t, OLDEST, CA - .1, .6), 360, C.gold);
        card('Ca', 20, 'Calcium', RX, 540, win(t, CA1, FE - .1, .5), C.bone, seg(t, BONES + .3, BONES + .7)); cross(RX + 160, 365, win(t, BONES + .3, FE - .1, .4), 74);
        card('Fe', 26, 'Iron', RX, 540, win(t, FE1, LOSE - .1, .5), '#F87171', seg(t, BLOOD + .3, BLOOD + .7)); cross(RX + 160, 365, win(t, BLOOD + .3, LOSE - .1, .4), 74); }; } },
    { at: BDAY - .9, fade: .8, note: false, draw(t) { // you have a birthday
      cake.visible = true; cake.position.set(0, -2.0, 0); cake.scale.setScalar(1.12); cake.rotation.y = t * .16; flames.forEach((f, i) => f.scale.set(.55 + .04 * Math.sin(t * 7 + i * 2), .85 + .06 * Math.sin(t * 9 + i * 3), 1)); cam(0, 1.6, lerp(9.4, 9.0, seg(t, BDAY - 1, PIECES)), 0, -.15, 0); } },
    { at: PIECES - .35, fade: .8, draw(t) { // but the pieces are far older
      const k = t - PIECES; place(0, -3.35, 2.95, k * .10 - .2); show(1 - seg(t, PIECES + .3, PIECES + 1.3), { dots: 1 }); dots.material.opacity = seg(t, PIECES + .2, PIECES + 1.1); scatter(.45 * seg(t, LONG - .4, PEOPLE + .4), t * .5, .8); cam(0, .1, lerp(8.7, 9.3, seg(t, PIECES, PEOPLE)), 0, -.35, 0);
      return () => { chip('Your atoms', RX, 480, back(t, PIECES + .9), { accent: C.cyan, at: toScreen(V(.45, .35, .2)) }); }; } },
    { at: PEOPLE - .5, fade: .8, draw(t) { // before people, before the oceans, before any ground: one Earth, going back
      const t0 = PEOPLE, dry = seg(t, SEAS + .3, SEAS + 1.5), hot = seg(t, GROUND - .1, GROUND + .9), brk = clamp((t - CRUST - .1) / 3.4), s = 2.2; earth.position.set(0, -1.55, 0); crowd.position.copy(earth.position); earth.scale.setScalar(s); crowd.scale.setScalar(s); planet(dry, hot); earth.rotation.set(.35, 3.7 - (t - t0) * .11, 0); if (brk > 0) { earth.visible = brk < .22; eHot.material.opacity = 1; eDay.visible = false; } else eDay.visible = true;
      const away = seg(t, PEOPLE + .5, PEOPLE + 1.5); crowd.visible = away < 1; men.forEach((p) => p.scale.setScalar(Math.max(.001, 1 - away)));
      rubble.visible = brk > 0; if (brk > 0) { const e = 1 - (1 - brk) ** 1.6; RD.forEach((q, i) => { const r = s * q.r * (1 + 1.0 * e * (.3 + q.q)), a = brk * .45 * (1 + q.q); dummy.position.copy(q.d).multiplyScalar(r).applyAxisAngle(V(.1, 1, 0).normalize(), a); dummy.position.y = dummy.position.y * lerp(1, .5, e) - 1.55 + .95 * e; dummy.rotation.set(a * 3 + i, i, a * 2); dummy.scale.setScalar(q.s * s * lerp(1.7, .8, e)); dummy.updateMatrix(); rubble.setMatrixAt(i, dummy.matrix); }); rubble.instanceMatrix.needsUpdate = true; rubble.material.emissiveIntensity = lerp(.7, .03, seg(brk, 0, .6)); }
      mine.visible = true; mine.material.opacity = .95 * seg(t, t0, t0 + 1); MR.forEach(([a, h, r, w], i) => { const q = a - (t - t0) * w * .35; mine.a.set([s * r * Math.cos(q), -1.55 + .95 * brk + s * h * .8, s * r * Math.sin(q)], i * 3); }); mine.up(); cam(0, .5, lerp(8.9, 9.7, seg(t, t0, FIND)), 0, -.30, 0);
      return () => { chip('Your atoms: already here', 1560, 900, back(t, SEAS + .2), { accent: C.cyan }); }; } },
    { at: FIND - .5, fade: .8, note: false, draw(t) { // run time backwards
      const R0 = RUN + .1, u = Math.max(0, t - R0), T1 = STOPS - R0, turn = 2.2 * u * u / (u + .9); clock.visible = true; clock.position.set(-2.8, -.55, 0); clock.rotation.set(-.08, lerp(.38, .24, seg(t, FIND, STOPS)), 0); clock.scale.setScalar(.95);
      const f = (Math.min(t, R0) - FIND) * .10; sh.rotation.z = -(f * 6 + 1) + turn * 2.4; mh.rotation.z = -(f + 1.05) + turn * 1.3; hh.rotation.z = -(f / 12 - 1.05) + turn * .25;
      trail.visible = u > 0; trail.material.opacity = seg(u, 0, .8) * .7; TR.forEach(([a, r, z, q], i) => { const w = a + turn * (.12 + q * .15); trail.a.set([-2.8 + r * Math.cos(w), -.55 + r * Math.sin(w), -1.5 + z], i * 3); }); trail.up(); cam(0, .1, 8.8, 0, -.1, 0);
      const n = 4.5e9 * seg(u, .3, T1 + .1) ** 2; return () => { big('?', RX, 540, seg(t, FIND + .3, FIND + .9) * (1 - seg(t, R0 - .5, R0 - .1)), 320, C.gold); const a = seg(t, R0 - .1, R0 + .3); big(n < 1 ? 'TODAY' : years(Math.round(n / 1e6) * 1e6 || 1e6), RX, 510, a, 88, C.gold, K.MONO); big('years ago', RX, 625, n < 1 ? 0 : a, 58, C.white); }; } },
    { at: STOPS - .5, fade: .8, draw(t) { // every stop had to happen, or no you
      const gone = seg(t, HOLD + .5, HERE + .5); chain.visible = true; place(4.75, -2.35, 2.35, -.2 + .02 * (t - STOPS)); const on = seg(t, HAPPEN, HAPPEN + .5); show((.45 + .55 * on) * (1 - gone), { dots: gone > 0 }); if (gone > 0) { dots.material.opacity = seg(t, HOLD + .5, HOLD + .8) * (1 - seg(t, HERE + .5, HERE + 1.5)); scatter(.8 * seg(t, HOLD + .6, HERE + 1.8), t * .5, .7); }
      nodes.forEach((m, i) => { const a = seg(t, LIT[i], LIT[i] + .35), bad = i === 3 ? seg(t, HOLD, HOLD + .3) : i > 3 ? seg(t, HOLD + .1 + (i - 3) * .14, HOLD + .4 + (i - 3) * .14) : 0; lit(m, i === 3 && bad > 0 ? rd : i ? cy : gd, i > 3 ? a * (1 - bad) : a); m.scale.setScalar(.88 + .12 * a); m.gl.material.opacity = (i === 3 && bad > 0 ? 0 : a) * (i > 3 ? 1 - bad : 1); lit(links[i], i === 3 && bad > 0 ? rd : i ? cy : gd, seg(t, LIT[i] + .15, LIT[i] + .45) * (i >= 3 ? 1 - bad : 1)); });
      cam(0, .35, lerp(9.9, 10.2, seg(t, STOPS, HERE + 1)), 0, -.25, 0);
      return () => { nodes.forEach((m, i) => { const p = toScreen(m.position); if (i !== 3 || t < HOLD) big('?', p[0], p[1] + 2, seg(t, LIT[i], LIT[i] + .35) * (i > 3 ? 1 - seg(t, HOLD + .1, HOLD + .6) : 1), 58, C.white); }); const p = toScreen(nodes[3].position); cross(p[0], p[1], seg(t, HOLD, HOLD + .3), 62); chip('YOU', toScreen(V(4.75, -2.6, 0))[0], 925, seg(t, STOPS, STOPS + .5) * (1 - gone), { accent: C.cyan }); }; } },
  ],
  cues: [
    { t: OLDEST, s: 'chime', db: -18 }, { t: BONES + .85, s: 'thud', db: -14 }, { t: BLOOD + .85, s: 'thud', db: -14 }, { t: LOSE + 1.2, s: 'air', db: -14, len: 1.6 }, { t: BREATH + 1.3, s: 'air', db: -8, len: 2 },
    { t: BDAY - .5, s: 'chime', db: -12 }, { t: LONG + .3, s: 'shimmer', db: -18 }, { t: PEOPLE - .4, s: 'whoosh', db: -14, pitch: .7 }, { t: SEAS + 1.3, s: 'crackle', db: -12 }, { t: CRUST + 1.6, s: 'rumble', db: -10, len: 1.4 },
    { t: FIND - .3, s: 'tick', db: -8 }, { t: FIND + .7, s: 'tick', db: -14 }, { t: FIND + 1.3, s: 'tick', db: -10 }, { t: RUN + 1.4, s: 'whoosh', db: -12, pitch: .6 },
    ...LIT.map((x, i) => ({ t: x, s: 'tap', db: -15, pitch: .8 + i * .08 })), { t: HOLD, s: 'thud', db: -15 }, { t: HERE + .8, s: 'power-down', db: -12 },
  ],
});
