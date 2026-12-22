const T = { pic: 0, cube: 1.16, edges: 3.26, mid: 5.82, now: 7.74, diag: 9.39, slice: 10.96, look: 14.1, many: 15.77, wrong: 17.75, strike: 19.45, count: 20.1, comment: 24.44, like: 25.5, cta: 27.19, bigger: 29.6, end: 31.5 };
const S = 1.12, h = S / 2, BASE = .52, TOP = BASE + S;
film({
  title: 'Cake Slice', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#1f4a4c', backdrop: '#12303a', accent: '#ffc24a', edge: .6, key: '#fff0dc', fill: '#7fd0d8', fillP: .9 },
  lens: { blur: .08, bloom: .25, exposure: 1.12 },
  moves: { ...KIT.heart(T),
    'cake.turn': [{ t: 0, v: -.55 }, { t: T.edges - .3, v: 0, ease: 'soft', sound: 'slide', db: -8 }, { t: T.now, v: 0 }, { t: T.cta + .4, v: 0 }, { t: T.end, v: .5, ease: 'soft', quiet: 'slow turn' }],
    'knife.y': [{ t: 0, v: 3.4 }, { t: T.slice - .4, v: 3.4 }, { t: T.slice + .5, v: 2.35, quiet: 'arrives' }, { t: T.slice + .9, v: 2.35 }, { t: T.slice + 1.75, v: 1.1, pull: .14, ease: 'io', sound: 'whoosh' }, { t: T.look - .3, v: 1.1 }, { t: T.look + .5, v: 3.6, quiet: 'leaves' }],
    'small.in': [{ t: 0, v: 0 }, { t: T.cta + 1.0, v: 0 }, { t: T.cta + 1.6, v: 1, sound: 'tap' }], 'big.in': [{ t: 0, v: 0 }, { t: T.bigger - .2, v: 0 }, { t: T.bigger + .5, v: 1, pull: .1, sound: 'thud' }] },
  follows: { wob: { of: 'knife.y', swing: 2, damp: .22, gain: .12 } },
  light: { key: [{ t: 0, v: 1 }, { t: T.edges, v: 1 }, { t: T.edges + 1, v: 1.12, ease: 'soft' }, { t: T.now, v: 1.12 }, { t: T.diag, v: .85, ease: 'soft' }, { t: T.look, v: .85 }, { t: T.look + .8, v: 1.12, ease: 'soft' }] },
  focus: [{ t: 0, on: 'cake' }],
  camera: [
    { t: 0, look: [0, 1.15, 0], from: [0, .3, 1], wide: 2.3 }, { t: T.edges, look: [0, 1.3, 0], from: [0, .5, 1], wide: 2.5 }, { t: T.mid + .6, look: [0, 1.4, 0], from: [0, .62, 1], wide: 2.3 },
    { t: T.now, look: [0, 1.3, 0], from: [0, .6, 1], wide: 2.5 }, { t: T.diag + .8, look: [0, 1.2, 0], from: [.22, .5, 1], wide: 2.7 }, { t: T.slice + 1, look: [0, 1.35, 0], from: [0, .42, 1], wide: 2.8 },
    { t: T.count, look: [0, 1.35, 0], from: [0, .4, 1], wide: 2.75 }, { t: T.end, look: [0, 1.3, 0], from: [0, .38, 1], wide: 2.9 }],
  sound: { bed: { s: 'wonder', db: -7 }, hush: [[T.strike - .35, T.strike]], cues: [...KIT.cues(T), { t: T.edges + .7, s: 'shimmer', db: -4, for: 'edges light' }, { t: T.mid + .35, s: 'click', for: 'mark one' }, { t: T.mid + .75, s: 'click', pitch: 1.15, for: 'mark two' }, { t: T.diag + .5, s: 'click', pitch: .85, for: 'mark three' }, { t: T.many + .2, s: 'chime', db: -5, for: 'question' }, { t: T.strike + .1, s: 'hit', db: -5, for: 'three struck out' }] },
  words: [
    { t: -.6, out: T.edges - .15, text: 'CAN YOU\n*PICTURE THIS?*', y: .09, size: 100 },
    { t: T.edges, out: T.mid - .1, text: '*2 top edges*\nmeet at the front', y: .09, size: 84 },
    { t: T.mid, out: T.now - .1, text: 'Mark the *middle*\nof each', y: .09, size: 84 },
    { t: T.now, out: T.slice - .1, text: 'Now the *bottom corner*,\ndiagonally opposite', y: .09, size: 76 },
    { t: T.slice, out: T.look - .1, text: '*1 flat slice*\nthrough all 3 marks', y: .09, size: 84 },
    { t: T.look, out: T.many - .1, text: 'Look at the\n*cut face*', y: .09, size: 92 },
    { t: T.many, out: T.wrong - .1, text: 'HOW MANY\n*SIDES?*', y: .09, size: 108 },
    { t: T.wrong, out: T.count - .1, text: "MOST SAY 3.\n*IT ISN'T.*", y: .09, size: 100 },
    ...KIT.tail(T, 'YOUR NUMBER', 'soon').map(w => w.t === T.cta ? { ...w, text: 'LIKE + FOLLOW + *SHARE*\n*More puzzles soon*' } : w)],
  setup(D) {
    const H = D.THREE; D.floor('#1f4a4c', { y: 0, rough: .7 });
    D.add(D.box(8, 5, .1, .02), D.mat('#1c5058', { rough: 1 }), [0, 2.4, -2.2]);
    for (let i = 0; i < 9; i++) D.add(D.box(.34, 5, .03, .01), D.mat('#22606a', { rough: 1 }), [(i - 4) * .86, 2.4, -2.13]);
    [[-1.65, .9], [1.7, 1.05]].forEach(([x, y], i) => { D.add(D.turned([[0, 0], [.2, 0], [.2, .03], [.04, .07], [.035, y - .3], [.26, y - .27], [.26, y - .24], [0, y - .24]]), D.mat('#cfe5e0', { rough: .4 }), [x, 0, -1.2]); [[-.1, 0], [.1, .02], [0, .1]].forEach(([a, b], k) => { D.add(new H.CylinderGeometry(.075, .055, .1, 16), D.mat('#a5673a'), [x + a, y - .19, -1.2 + b]); D.add(new H.SphereGeometry(.082, 18, 14), D.mat(['#ff9db4', '#ffe0a0', '#b6e6c8'][(k + i) % 3], { rough: .6 }), [x + a, y - .12, -1.2 + b]); }); });
    // stand
    const st = D.group([0, 0, 0]); D.add(D.turned([[0, 0], [.42, 0], [.42, .035], [.3, .07], [.1, .13], [.075, .3], [.12, .4], [.95, .44], [.98, .47], [.98, .5], [0, .5]]), D.mat('#6f9a98', { rough: .8 }), [0, 0, 0], st); D.contact(st, .6);
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; D.add(new H.SphereGeometry(.026, 10, 8), D.mat('#ffc24a', { metal: .7, rough: .3 }), [Math.cos(a) * .97, .47, Math.sin(a) * .97]); }
    // cube cake: layers inside one exact cube
    const c = D.cake = D.group([0, BASE, 0]); D.mats = [];
    const M = (col, o) => { const m = D.mat(col, o); m.transparent = true; D.mats.push(m); return m; };
    const sponge = M('#e9b36a', { rough: .95 }), cream = M('#f0dcc4', { rough: .6 }), jam = M('#e2476a', { rough: .35 }), ice = M('#ee6f92', { rough: .5 });
    [[0, .3, sponge], [.3, .05, cream], [.35, .04, jam], [.39, .28, sponge], [.67, .05, cream], [.72, .04, jam], [.76, .24, sponge], [1.0, .12, ice]].forEach(([y, k, m]) => D.add(D.box(S, k, S, .012), m, [0, y + k / 2, 0], c));
    for (let i = 0; i < 26; i++) { const s = D.add(new H.CapsuleGeometry(.009, .035, 4, 8), M(['#fff', '#ffd34a', '#5ac8e8', '#8adf8a'][i % 4]), [(D.rnd(i) - .5) * S * .8, S + .006, (D.rnd(i + 40) - .5) * S * .8], c); s.rotation.set(Math.PI / 2, 0, D.rnd(i + 9) * 3); }
    // glowing edges and marks (front corner is +x +z)
    const top = (o) => { o.material.depthTest = false; o.renderOrder = 3; o.castShadow = false; return o; };
    D.edges = [[[-h, S, h], [h, S, h]], [[h, S, -h], [h, S, h]]].map(([a, b]) => top(D.add(D.tube([a, [(a[0] + b[0]) / 2, S, (a[2] + b[2]) / 2], b], .017), new H.MeshBasicMaterial({ color: '#ffd35a', transparent: true }), [0, 0, 0], c)));
    D.dots = [[0, S, h], [h, S, 0], [-h, 0, -h]].map(p => { const g = D.group(p, c); top(D.add(new H.SphereGeometry(.05, 20, 16), new H.MeshBasicMaterial({ color: '#28e0ff', transparent: true }), [0, 0, 0], g)); return g; });
    D.halo = D.dots.map(g => { const r = top(D.add(new H.TorusGeometry(.085, .009, 8, 32), new H.MeshBasicMaterial({ color: '#ffffff', transparent: true }), [0, 0, 0], g)); return r; });
    D.ghost = [[[-h, 0, -h], [-h, 0, h]], [[-h, 0, -h], [h, 0, -h]], [[-h, 0, -h], [-h, S, -h]]].map(([a, b]) => top(D.add(D.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], .008), new H.MeshBasicMaterial({ color: '#ffffff', transparent: true }), [0, 0, 0], c)));
    // knife
    D.knife = D.group([0, 3.4, 0]); const bl = new H.Shape(); bl.moveTo(-.62, 0); bl.lineTo(.5, 0); bl.quadraticCurveTo(.66, .06, .68, .2); bl.lineTo(-.62, .2); D.add(D.plate(bl, .014, .004), D.mat('#dfe9f2', { metal: .55, rough: .25 }), [0, 0, 0], D.knife); D.add(D.box(.42, .11, .055, .025), D.mat('#5a3423', { rough: .5 }), [-.82, .12, .007], D.knife); [-.93, -.72].forEach(x => D.add(new H.SphereGeometry(.014, 10, 8), D.mat('#e8c46a', { metal: .8 }), [x, .12, .036], D.knife));
    // two wedges for the last line
    const wedge = (k, x) => { const g = D.group([x, .0, .95]); const s = new H.Shape(); s.moveTo(0, .34 * k); s.lineTo(-.2 * k, -.2 * k); s.quadraticCurveTo(0, -.29 * k, .2 * k, -.2 * k); D.add(new H.CylinderGeometry(.34 * k, .3 * k, .025, 32), D.mat('#f3f7f4', { rough: .3 }), [0, .015, 0], g); [[.03, .11, '#e9b36a'], [.14, .03, '#fff3e2'], [.17, .11, '#e9b36a'], [.28, .05, '#ff9fb8']].forEach(([y, d, col]) => { const w = D.add(D.plate(s, d * k, .004), D.mat(col, { rough: .7 }), [0, y * k, 0], g); w.rotation.x = -Math.PI / 2; w.position.y = y * k + .02; }); D.add(new H.SphereGeometry(.05 * k, 16, 12), D.mat('#e2304a', { rough: .3 }), [0, .38 * k, .06 * k], g); return g; };
    D.small = wedge(.5, -.85); D.big = wedge(1.25, .72);
    KIT.sign(D, [0, 1.12, 1.0], -.3, .9, '3');
    D.dust(60, [3.4, 2.6, 2], [0, 1.6, 0], '#fff0c0', .5);
    const hb = new H.Mesh(new H.BoxGeometry(1.5, 1.3, 1.5), new H.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(0, 1.05, 0); D.scene.add(hb); D.mark('cake', hb);
  },
  draw(t, m, D) {
    const see = D.part(t, T.now, T.now + .6) - D.part(t, T.look - .1, T.look + .5); D.mats.forEach(x => { x.opacity = 1 - .74 * see; x.depthWrite = see < .02; });
    D.cake.rotation.y = -Math.PI / 4 + m['cake.turn'];
    const e = D.part(t, T.edges + .4, T.edges + 1), eo = D.part(t, T.now, T.now + .4); D.edges.forEach((x, i) => { x.visible = e > .01 && eo < .99; x.material.opacity = e * (1 - eo) * (.8 + .2 * Math.sin(t * 6)); });
    const out = 1 - D.part(t, T.look, T.look + .4); D.dots.forEach((g, i) => { const a = [T.mid + .2, T.mid + .6, T.diag + .35][i], k = D.part(t, a, a + .35, 'out') * out; g.visible = k > .01; g.scale.setScalar(Math.max(.01, k)); const p = ((t - a) % 1.1) / 1.1; D.halo[i].quaternion.copy(D.camera.quaternion).premultiply(D.cake.quaternion.clone().invert()); D.halo[i].scale.setScalar(1 + p * .8); D.halo[i].material.opacity = Math.max(0, 1 - p); });
    D.ghost.forEach(g => { g.visible = see > .02; g.material.opacity = .6 * see; });
    D.knife.scale.setScalar(1.35); D.knife.position.set(.1, m['knife.y'], .85); D.knife.rotation.set(-.5, .12, -.1 + m.wob * .2); D.knife.visible = m['knife.y'] < 3.3;
    [[D.small, 'small.in', -.85], [D.big, 'big.in', .72]].forEach(([g, k, x], i) => { const v = Math.max(0, m[k]); g.visible = v > .01; g.position.set(x, .0 + Math.sin(Math.PI * Math.min(1, v)) * .4, .95); g.scale.setScalar(Math.max(.01, Math.min(1, v * 1.4))); g.rotation.y = .3 * Math.sin(t * .9 + i); });
    KIT.drawSign(D, t, m, T);
  },
});
