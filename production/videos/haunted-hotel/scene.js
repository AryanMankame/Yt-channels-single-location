const T = { twenty: 0, off: 3.52, g1: 5.28, allon: 7.76, g2: 9.52, g3: 13.64, goes: 16.52, g20: 18, last: 20.08, then: 20.96, how: 22.96, count: 24.66, comment: 28.96, like: 30.04, cta: 32.08, lamp: 34.3, end: 36.2 };
// every switch flip, in the order the voice says it. Rooms after ghost 5 are hidden by the shutters, so the final pattern is never on screen.
const EV = [[], [], [], [], [], []];
for (let r = 1; r <= 20; r++) EV[1].push([6.05 + (r - 1) * .082, r]);
EV[2] = [[11.12, 2], [11.76, 4], [12.32, 6], ...[8, 10, 12, 14, 16, 18, 20].map((r, i) => [12.72 + i * .11, r])];
EV[3] = [[14.64, 3], [15.36, 6], [15.76, 9], [16.05, 12], [16.25, 15], [16.45, 18]];
EV[4] = [4, 8, 12, 16, 20].map((r, i) => [16.85 + i * .09, r]); EV[5] = [5, 10, 15, 20].map((r, i) => [17.4 + i * .09, r]);
const FL = EV.flat(), shutAt = (r) => r === 20 ? T.then : 17.85 + (r - 1) * .055;
const PX = (r) => (((r - 1) % 5) - 2) * .47, PY = (r) => 2.42 - Math.floor((r - 1) / 5) * .56;
film({
  title: 'Haunted Hotel', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#2c2a4e', backdrop: '#141430', accent: '#ffc24a', edge: .65, key: '#b9c4ff', fill: '#8a7af0', fillP: .9 },
  lens: { blur: .06, bloom: .45, exposure: 1.2 },
  moves: { ...KIT.heart(T),
    'ghost.lamp': [{ t: 0, v: 0 }, { t: T.lamp - .9, v: 0 }, { t: T.lamp, v: 1, pull: .08, ease: 'io', sound: 'air' }],
    'bat.pass': [{ t: 0, v: 0 }, { t: .3, v: 0 }, { t: 2.6, v: 1, ease: 'io', sound: 'flutter' }] },
  follows: { sway: { of: 'bat.pass', swing: 1.2, damp: .16, gain: .5 } },
  light: { key: [{ t: 0, v: 1 }, { t: T.g1, v: 1 }, { t: T.allon + .6, v: 1.1, ease: 'soft' }, { t: T.then, v: 1.1 }, { t: T.then + .7, v: .85, ease: 'soft' }, { t: T.how + .8, v: 1.05, ease: 'soft' }] },
  focus: [{ t: 0, on: 'hotel' }],
  camera: [
    { t: 0, look: [0, 1.98, 0], from: [0, .08, 1], wide: 3.15 }, { t: T.g1, look: [0, 1.98, 0], from: [0, .08, 1], wide: 3.08 }, { t: T.g2 + .5, look: [0, 1.97, 0], from: [-.06, .08, 1], wide: 2.96 }, { t: T.g3 + 1, look: [0, 1.97, 0], from: [.06, .08, 1], wide: 2.96 },
    { t: T.then, look: [0, 1.97, 0], from: [0, .08, 1], wide: 3.1 }, { t: T.count, look: [0, 1.97, 0], from: [0, .08, 1], wide: 3.0 }, { t: T.end, look: [0, 1.95, 0], from: [0, .08, 1], wide: 3.1 }],
  sound: { bed: null, cues: [...KIT.cues(T), { t: T.off + .1, s: 'air', db: -6, for: 'wind' }, ...FL.filter((_, i) => i < 20 ? i % 3 === 0 : true).map(([t, r]) => ({ t, s: 'click', db: -5, pitch: .8 + r * .03, for: 'switch ' + r })), { t: T.g20 + .1, s: 'clunk', db: -3, for: 'shutters start' }, { t: T.g20 + .8, s: 'clunk', db: -3, pitch: .9, for: 'shutters end' }, { t: T.last, s: 'click', for: 'room 20' }, { t: T.then + .15, s: 'clunk', for: 'last shutter' }, { t: T.how + .4, s: 'chime', db: -4, for: 'question' }] },
  words: [KIT.tag(8),
    { t: -.6, out: T.off - .1, text: '20 GHOSTS.\n*20 ROOMS.*', y: .09, size: 104 },
    { t: T.off, out: T.g1 - .1, text: 'Every light\nis *off*', y: .09, size: 92 },
    { t: T.g1, out: T.g2 - .1, text: 'Ghost 1 flips\n*every switch*', y: .09, size: 88 },
    { t: T.g2, out: T.g3 - .1, text: 'Ghost 2 flips\n*2, 4, 6 ...*', y: .09, size: 88 },
    { t: T.g3, out: T.goes - .05, text: 'Ghost 3 flips\n*3, 6, 9 ...*', y: .09, size: 88 },
    { t: T.goes, out: T.then - .1, text: 'And so on,\nup to *ghost 20*', y: .09, size: 88 },
    { t: T.then, out: T.how - .1, text: 'Then ... *silence*', y: .115, size: 92 },
    { t: T.how, out: T.count - .1, text: 'HOW MANY\n*STILL ON?*', y: .09, size: 104 },
    ...KIT.tail(T, 'YOUR NUMBER', 'the chocolate cube')],
  setup(D) {
    const H = D.THREE, k = D.k = {}; D.floor('#2c2a4e', { y: 0, rough: .9 });
    const wall = D.mat('#5b4a86', { rough: .9 }), trim = D.mat('#8a74bd', { rough: .7 }), roof = D.mat('#4a3a78', { rough: .8 }), dark = D.mat('#1b1836', { rough: .8 });
    // sky: moon, stars, hills, bare trees
    const mo = D.add(new H.SphereGeometry(.34, 40, 28), D.glow('#f3e6b8', .85), [-1.72, 4.78, -2.6]); mo.castShadow = false; for (let i = 0; i < 26; i++) { const s = D.add(new H.SphereGeometry(.012 + .01 * D.rnd(i), 8, 6), D.glow('#dfe4ff', 1), [(D.rnd(i + 3) - .5) * 5.4, 2.2 + D.rnd(i + 60) * 2.6, -2.8]); s.castShadow = false; }
    [[-1.9, .5], [1.95, .6]].forEach(([x, z], j) => { const tr = (a, b, r) => D.add(D.tube([a, [(a[0] + b[0]) / 2 + .03, (a[1] + b[1]) / 2, a[2]], b], r), dark, [x, 0, -z]); tr([0, 0, 0], [.05, 1.5, 0], .05); [[.7, .45, 1.15], [.95, -.4, 1.45], [1.2, .32, 1.7], [1.35, -.2, 1.85]].forEach(([y, dx, y2]) => tr([.03, y, 0], [dx * (j ? -1 : 1), y2, 0], .024)); });
    // building
    D.add(D.box(2.62, 2.95, .7, .03), wall, [0, 1.475, -.36]); D.add(D.box(2.8, .1, .84, .03), trim, [0, 2.93, -.34]); [0, 1, 2, 3].forEach(i => D.add(D.box(2.66, .035, .04, .01), trim, [0, PY(1 + i * 5) - .29, .0]));
    const rf = new H.Shape(); rf.moveTo(-1.44, 0); rf.lineTo(-.85, .42); rf.lineTo(.85, .42); rf.lineTo(1.44, 0); D.add(D.plate(rf, .7, .02), roof, [0, 2.97, -.7]);
    k.sg = D.group([0, 3.33, .12]); D.add(D.box(1.12, .3, .06, .03), dark, [0, 0, 0], k.sg); KIT.card(D, k.sg, 1.06, .25, (g, w, h) => { g.shadowColor = '#ff7ad0'; g.shadowBlur = 18; KIT.label(g, 'HOTEL', w / 2, h * .54, h * .82, '#ffb3e4'); }, [0, 0, .04]);
    // windows, numbers, shutters
    k.win = [null]; k.sh = [null];
    for (let r = 1; r <= 20; r++) { const x = PX(r), y = PY(r); D.add(D.box(.33, .39, .04, .015), trim, [x, y, .0]); const mt = new H.MeshBasicMaterial({ color: '#1a1b3a' }); const w = D.add(D.box(.265, .325, .02, .008), mt, [x, y, .022]); w.castShadow = false; k.win.push(w); D.add(D.box(.018, .325, .012, .003), trim, [x, y, .036]); D.add(D.box(.265, .018, .012, .003), trim, [x, y + .03, .036]);
      KIT.card(D, null, .25, .15, (g, W, HH) => { KIT.round(g, 4, 4, W - 8, HH - 8, 60, '#f1e6c9'); KIT.label(g, String(r), W / 2, HH * .55, HH * .82, '#2b2350'); }, [x, y - .215, .062]);
      k.sh.push([-1, 1].map(s => { const g = D.group([x + s * .165, y, .05]); D.add(D.box(.158, .36, .022, .008), D.mat('#3d7a86', { rough: .7 }), [-s * .079, 0, 0], g); for (let q = 0; q < 5; q++) D.add(D.box(.12, .012, .01, .003), D.mat('#2a5a66'), [-s * .079, (q - 2) * .06, .013], g); return g; })); }
    // door and steps
    D.add(D.box(.5, .52, .05, .02), trim, [0, .26, .01]); D.add(D.box(.4, .46, .02, .01), D.glow('#ffb84a', .5), [0, .24, .03]); k.door = D.group([-.2, .24, .05]); D.add(D.box(.4, .46, .03, .01), D.mat('#6a2f3a', { rough: .6 }), [.2, 0, 0], k.door); D.add(new H.SphereGeometry(.022, 12, 10), D.mat('#ffc24a', { metal: .7, rough: .3 }), [.34, 0, .025], k.door); D.add(D.box(.72, .05, .3, .015), trim, [0, .025, .2]);
    [-.47, .47].forEach(x => { D.add(new H.CylinderGeometry(.02, .025, .3, 10), dark, [x, .15, .3]); const l = D.add(new H.SphereGeometry(.065, 18, 14), D.glow('#ffc870', 1.1), [x, .34, .3]); l.castShadow = false; });
    // ghosts
    const gm = new H.MeshPhysicalMaterial({ color: '#eef0ff', roughness: .5, transparent: true, opacity: .93, emissive: '#9fa8ff', emissiveIntensity: .28 }), blk = D.mat('#20203a', { rough: .3 });
    const ghost = (n, col) => { const g = D.group([0, 0, .5]); D.add(D.lathe([[.17, -.2], [.175, -.05], [.165, .08], [.12, .19], [.05, .235], [0, .24]]), gm, [0, 0, 0], g); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; D.add(new H.SphereGeometry(.062, 14, 10), gm, [Math.cos(a) * .122, -.2, Math.sin(a) * .122], g); } [-1, 1].forEach(s => { const e = D.add(new H.SphereGeometry(.026, 14, 10), blk, [s * .058, .06, .15], g); e.scale.set(1, 1.4, .5); D.add(new H.SphereGeometry(.05, 14, 10), gm, [s * .18, -.02, .06], g); }); const mo2 = D.add(new H.SphereGeometry(.024, 12, 10), blk, [0, -.02, .165], g); mo2.scale.set(1, 1.3, .4);
      if (n) KIT.card(D, g, .15, .15, (c, w) => { c.fillStyle = col; c.beginPath(); c.arc(w / 2, w / 2, w * .47, 0, 7); c.fill(); KIT.label(c, String(n), w / 2, w * .54, w * .7, '#fff'); }, [0, -.115, .19]); return g; };
    k.g = [null, ghost(1, '#e8486a'), ghost(2, '#2f8ad8'), ghost(3, '#2fae74')]; k.x = Array.from({ length: 6 }, () => ghost(0));
    k.bats = [0, 1, 2].map(i => { const g = D.group([0, 0, 0]); D.add(new H.SphereGeometry(.035, 12, 10), blk, [0, 0, 0], g); const w = [-1, 1].map(s => { const sh = new H.Shape(); sh.moveTo(0, .02); sh.quadraticCurveTo(s * .08, .08, s * .16, .02); sh.quadraticCurveTo(s * .1, .01, s * .08, -.03); sh.quadraticCurveTo(s * .05, 0, 0, -.02); const q = D.group([0, 0, 0], g); D.add(D.plate(sh, .006, .001), blk, [0, 0, 0], q); return q; }); return { g, w }; });
    k.lamp = D.group([0, 0, 0]); D.add(D.turned([[0, -.13], [.09, -.13], [.09, -.1], [.02, -.08], [.018, .02], [0, .02]]), D.mat('#c98a3a', { metal: .6, rough: .35 }), [0, 0, 0], k.lamp); const shd = D.add(D.lathe([[.06, .16], [.125, .0], [.12, .0], [.055, .155]]), D.glow('#ffca6a', 1.5), [0, 0, 0], k.lamp); shd.castShadow = false; k.lampL = new H.PointLight('#ffb850', 0, 0, 1.2); k.lampL.position.set(0, .05, .2); k.lamp.add(k.lampL);
    KIT.sign(D, [0, 1.35, .75], -.1, 1); D.dust(50, [3.4, 3, 1.6], [0, 1.7, .4], '#c8c8ff', .45); KIT.hit(D, 'hotel', [2.4, 2.4, .4], [0, 1.6, 0]);
  },
  draw(t, m, D) {
    const k = D.k;
    for (let r = 1; r <= 20; r++) { const f = FL.filter(e => e[1] === r && t >= e[0]), on = (r === 20 && t >= T.last) ? f.length % 2 === 0 : f.length % 2 === 1, lt = f.length ? Math.max(...f.map(e => e[0])) : -9, fl = Math.max(0, 1 - (t - lt) * 4);
      k.win[r].material.color.set(on ? '#ffb93c' : '#1a1b3a').multiplyScalar(1 + (on ? .5 : 2.5) * fl); const s = D.part(t, shutAt(r), shutAt(r) + .22, 'in'); k.sh[r].forEach((g, i) => g.rotation.y = (i ? 1 : -1) * -2.6 * (1 - s) * (1)); k.sh[r].forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * 0; g.scale.x = Math.max(.12, s); }); }
    [1, 2, 3].forEach(n => { const g = k.g[n], e = EV[n], a = [T.g1, T.g2, T.g3][n - 1], z = e[e.length - 1][0]; const pts = [[a - .3, -2.3, 2.9], [e[0][0] - .25, PX(e[0][1]) - .1, PY(e[0][1])], ...e.map(([q, r]) => [q, PX(r), PY(r)]), [z + .9, 2.4, 1.6]]; let i = pts.findIndex(p => p[0] > t); const vis = t > a - .3 && t < z + .9; g.visible = vis; if (!vis) return; i = Math.max(1, i); const A = pts[i - 1], B = pts[i], u = D.part(t, A[0], B[0]); g.position.set(A[1] + (B[1] - A[1]) * u + .0, A[2] + (B[2] - A[2]) * u + .1 + .04 * Math.sin(t * 5), .42); g.rotation.z = -.16 * Math.sign(B[1] - A[1]); g.rotation.y = .2 * Math.sin(t * 2); g.scale.setScalar(.92); });
    k.x.forEach((g, i) => { const a = T.goes + .1 + i * .42, u = (t - a) / 1.7, end = t > T.like && t < T.cta; const v = u > 0 && u < 1; g.visible = v; if (v) { const d = i % 2 ? -1 : 1; g.position.set(d * (-2.1 + 4.2 * u), PY(1 + (i * 7 + 3) % 20) + .25 * Math.sin(u * 7 + i), .5); g.rotation.z = -d * .2; g.scale.setScalar(.72); } });
    // last line: ghost 1 peeks out of the door with the light on
    const p = m['ghost.lamp']; k.lamp.visible = p > .02; k.lampL.intensity = p > .5 ? 3 : 0; if (p > .02) { const g = k.g[1]; g.visible = true; g.position.set(-2 + 2 * p, 1.45 + .05 * Math.sin(t * 3), .75); g.rotation.set(0, .12 * Math.sin(t * 2), -.25 * (1 - p)); g.scale.setScalar(1.75); k.lamp.position.set(g.position.x + .36, g.position.y - .1, 1.0); k.lamp.rotation.z = .08 * Math.sin(t * 3); }
    k.bats.forEach((b, i) => { const v = m['bat.pass'], x = -2.2 + 4.6 * v - i * .3 + 1.2 * 0; b.g.visible = v > .01 && v < .99; b.g.position.set(x, 3.0 + .25 * Math.sin(v * 5 + i) - i * .12, .7); b.w.forEach((w, j) => w.rotation.y = (j ? 1 : -1) * .9 * Math.sin(t * 22 + i)); });
    k.sg.rotation.z = m.sway * .06; KIT.drawSign(D, t, m, T);
  },
});
