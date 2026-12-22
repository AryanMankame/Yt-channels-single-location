const T = { baker: 0, oven: 1.16, three: 2.22, pie: 3.49, pieP: 4.1, pieB: 5.5, bread: 6.98, breadP: 7.6, breadB: 8.83, cake: 10.15, cakeP: 10.8, cakeB: 12.05, prep: 13.42, bake: 15.29, but: 17.31, fast: 19.9, count: 22.2, comment: 26.48, like: 27.61, cta: 29.59, toast: 31.2, end: 33.1 };
const X = [-.88, 0, .88], OV = [.42, -1.0];
film({
  title: 'One Oven', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#5a3524', backdrop: '#2a1712', accent: '#ffc24a', edge: .6, key: '#ffe9cc', fill: '#e8a880', fillP: .7 },
  lens: { blur: .08, bloom: .4, exposure: 1.2 },
  moves: { ...KIT.heart(T),
    'bread.bake': [{ t: 0, v: 0 }, { t: T.bake - .1, v: 0 }, { t: T.bake + .9, v: 1, pull: .1, ease: 'io', sound: 'slide' }, { t: T.fast - .2, v: 1 }, { t: T.fast + .6, v: 0, sound: 'thud', db: -5 }],
    'toast.up': [{ t: 0, v: 0 }, { t: T.toast - .1, v: 0 }, { t: T.toast + .5, v: 1, pull: .12, sound: 'clunk' }] },
  follows: { wob: { of: 'bread.bake', swing: 1.8, damp: .2, gain: .3 } },
  light: { fire: [{ t: 0, v: .8 }, { t: T.oven, v: .8 }, { t: T.oven + .5, v: 2.2, ease: 'soft', sound: 'crackle' }, { t: T.three + .4, v: 1, ease: 'soft' }, { t: T.bake, v: 1 }, { t: T.bake + 1, v: 2.4, ease: 'soft' }, { t: T.fast, v: 2.4 }, { t: T.fast + .8, v: 1, ease: 'soft' }] },
  focus: [{ t: 0, on: 'counter' }],
  camera: [
    { t: 0, look: [0, 1.14, -.2], from: [0, .22, 1], wide: 2.9 }, { t: T.three, look: [0, 1.14, 0], from: [.05, .24, 1], wide: 2.75 },
    { t: T.pie + .3, look: [-.03, 1.1, .1], from: [-.06, .26, 1], wide: 2.8 }, { t: T.cake + .6, look: [.03, 1.1, .1], from: [.06, .26, 1], wide: 2.8 },
    { t: T.prep, look: [0, 1.17, 0], from: [0, .24, 1], wide: 2.8 }, { t: T.count, look: [0, 1.15, 0], from: [0, .25, 1], wide: 2.75 }, { t: T.end, look: [0, 1.14, 0], from: [0, .24, 1], wide: 2.85 }],
  sound: { bed: { s: 'warm', db: -7 }, hush: [[T.fast - .3, T.fast]], cues: [...KIT.cues(T),
    ...[T.pie, T.bread, T.cake].map((t, i) => ({ t: t + .3, s: 'tap', pitch: 1 + i * .1, for: 'dish hops' })), ...[T.pieP, T.breadP, T.cakeP].map(t => ({ t: t + .1, s: 'click', for: 'prep time' })), ...[T.pieB, T.breadB, T.cakeB].map(t => ({ t: t + .1, s: 'click', pitch: 1.25, for: 'bake time' })), { t: T.fast + .1, s: 'chime', db: -4, for: 'question' }] },
  words: [
    { t: -.6, out: T.three - .1, text: '1 baker.\n*1 oven.*', y: .09, size: 104 },
    { t: T.three, out: T.pie - .1, text: '*3 orders*', y: .115, size: 112 },
    { t: T.pie, out: T.prep - .15, text: 'Each needs *prep*,\nthen the *oven*', y: .09, size: 84 },
    { t: T.prep, out: T.bake - .1, text: 'He preps\n*1 at a time*', y: .09, size: 88 },
    { t: T.bake, out: T.but - .1, text: 'Oven bakes\n*1 at a time*', y: .09, size: 88 },
    { t: T.but, out: T.fast - .1, text: 'But he can prep\n*while it bakes*', y: .09, size: 88 },
    { t: T.fast, out: T.count - .1, text: 'FASTEST TIME\n*FOR ALL 3?*', y: .09, size: 96 },
    ...KIT.tail(T, 'THE MINUTES', 'test your memory')],
  setup(D) {
    const H = D.THREE; D.floor('#5a3524', { y: 0, rough: .7 });
    // wall, tiles, shelf
    D.add(D.box(7, 5, .1, .02), D.mat('#7a4a34', { rough: 1 }), [0, 2.4, -1.75]);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) D.add(D.box(.4, .2, .03, .012), D.mat(D.rnd(r * 9 + i) > .5 ? '#87553c' : '#7f4e37', { rough: .8 }), [(i - 4) * .43 + (r % 2) * .21, 1.0 + r * .23, -1.69]);
    D.add(D.box(1.0, .05, .22, .015), D.mat('#b07a48'), [-.95, 1.75, -1.55]); [[-1.25, '#d8e4e8'], [-1.02, '#e8c46a'], [-.8, '#c8583e'], [-.62, '#7fae7a']].forEach(([x, c], i) => { D.add(D.turned([[0, 0], [.075, 0], [.08, .02], [.08, .15], [.055, .18], [0, .18]]), D.mat(c, { rough: .35 }), [x, 1.775, -1.55]); D.add(new H.CylinderGeometry(.058, .058, .03, 18), D.mat('#5a3a22'), [x, 1.965, -1.55]); });
    // brick oven
    const o = D.group([OV[0], 0, OV[1]]), br = ['#b4573a', '#a34a31', '#c0684a'];
    D.add(D.box(1.5, .72, .9, .04), D.mat('#8b7565', { rough: .95 }), [0, .36, 0], o);
    const dome = D.add(new H.SphereGeometry(.74, 40, 24, 0, 6.283, 0, 1.571), D.mat('#a9523a', { rough: .95 }), [0, .72, -.05], o); dome.scale.set(1, 1.02, .7);
    const hole = new H.Shape(); hole.absarc(0, 0, .33, 0, Math.PI); hole.lineTo(-.33, -.02); hole.lineTo(.33, -.02);
    D.fire = D.glow('#ff8a2a', 1); const fm = D.add(D.plate(hole, .02, .002), D.mat('#2a0f08', { rough: 1 }), [0, .78, .47], o); D.add(D.plate(hole, .02, .002), D.fire, [0, .775, .485], o).scale.set(.84, .8, 1);
    for (let i = 0; i < 11; i++) { const a = i / 10 * Math.PI; const b = D.add(D.box(.105, .15, .16, .015), D.mat(br[i % 3], { rough: .9 }), [Math.cos(a) * .41, .78 + Math.sin(a) * .41, .47], o); b.rotation.z = a - Math.PI / 2; }
    D.add(D.box(1.02, .06, .3, .02), D.mat('#d8c0a4', { rough: .7 }), [0, .74, .56], o); D.add(new H.CylinderGeometry(.13, .15, .8, 20), D.mat('#8f4632', { rough: .9 }), [0, 1.75, -.15], o); D.add(new H.CylinderGeometry(.17, .17, .06, 20), D.mat('#5d3022'), [0, 2.1, -.15], o);
    D.flames = Array.from({ length: 7 }, (_, i) => { const f = D.add(new H.ConeGeometry(.045, .2, 10), D.glow(i % 2 ? '#ffd25a' : '#ffb03a', 1.4), [(i - 3) * .075, .86, .505], o); f.castShadow = false; return f; });
    D.lampF = new H.PointLight('#ff9040', 0, 0, 1.3); D.lampF.position.set(OV[0], 1.0, .0); D.scene.add(D.lampF);
    // counter
    D.add(D.box(2.75, .56, .62, .03), D.mat('#6e4329', { rough: .8 }), [0, .28, .62]); D.add(D.box(2.85, .06, .74, .02), D.mat('#d9a86c', { rough: .45, clearcoat: .3 }), [0, .59, .62]);
    // baker
    D.b = KIT.person(D, [-.72, .1, -.05], { top: '#f1eadc', low: '#4b5468', hair: '#4a2d1c', style: 'chef', skin: '#d99a6c' }); D.b.g.scale.setScalar(1.3); D.add(D.box(.2, .3, .02, .01), D.mat('#d8503e', { rough: .8 }), [0, .47, .125], D.b.g); D.add(D.box(.1, .02, .014, .005), D.mat('#d8503e'), [0, .635, .118], D.b.g);
    // dishes
    const TOPY = .62, pie = D.group([X[0], TOPY, .55]), bread = D.group([X[1], TOPY, .55]), cake = D.group([X[2], TOPY, .55]); D.dish = [pie, bread, cake];
    const crust = D.mat('#d99a4a', { rough: .7 }), crust2 = D.mat('#e8b468', { rough: .7 });
    D.add(D.turned([[0, 0], [.17, 0], [.24, .08], [.225, .085], [0, .05]]), D.mat('#b9c4cc', { metal: .7, rough: .3 }), [0, 0, 0], pie); D.add(new H.CylinderGeometry(.215, .19, .07, 36), D.mat('#9c1f34', { rough: .3, clearcoat: .6 }), [0, .065, 0], pie);
    for (let i = -2; i <= 2; i++) { const L = 2 * Math.sqrt(.2 * .2 - (i * .078) ** 2); D.add(D.box(.034, .02, L, .008), crust2, [i * .078, .108, 0], pie); D.add(D.box(L, .02, .034, .008), crust, [0, .118, i * .078], pie); }
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; D.add(new H.SphereGeometry(.034, 12, 10), crust, [Math.cos(a) * .215, .1, Math.sin(a) * .215], pie); }
    const lf = D.add(new H.SphereGeometry(.17, 36, 24), crust, [0, .1, 0], bread); lf.scale.set(1.5, .85, .85); D.add(D.box(.56, .02, .32, .01), D.mat('#8a5a34'), [0, .01, 0], bread); [-.13, 0, .13].forEach(x => { const c = D.add(new H.CapsuleGeometry(.017, .15, 6, 10), D.mat('#f6dca8', { rough: .9 }), [x, .235 - Math.abs(x) * .16, .02], bread); c.rotation.set(1.35, 0, .5); });
    D.add(D.turned([[0, 0], [.25, 0], [.25, .015], [0, .015]]), D.mat('#dfe8ea', { rough: .3 }), [0, 0, 0], cake); [[.015, .1, '#7a4426'], [.115, .03, '#ffe9d0'], [.145, .1, '#7a4426'], [.245, .045, '#ff8fae']].forEach(([y, h, c]) => D.add(new H.CylinderGeometry(.2, .2, h, 36), D.mat(c, { rough: .6 }), [0, y + h / 2, 0], cake));
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; D.add(new H.CapsuleGeometry(.024, .03 + D.rnd(i) * .05, 6, 10), D.mat('#ff8fae', { rough: .5 }), [Math.cos(a) * .195, .235, Math.sin(a) * .195], cake); if (i < 6) D.add(new H.SphereGeometry(.03, 12, 10), D.mat('#fff0e0'), [Math.cos(a * 1.5) * .13, .305, Math.sin(a * 1.5) * .13], cake); } D.add(new H.SphereGeometry(.042, 18, 14), D.mat('#d81f3a', { rough: .2, clearcoat: 1 }), [0, .325, 0], cake);
    D.dish.forEach(d => D.contact(d, .25));
    // order cards on the counter front: line 1 name, 2 prep, 3 bake
    const row = (n, y, h, paint, z) => KIT.card(D, null, .78, h, paint, [X[n], y, .95 + z]);
    D.cards = [['PIE', 10, 30], ['BREAD', 20, 10], ['CAKE', 30, 20]].map(([n, p, b], i) => ({
      base: row(i, .285, .56, (g, w, h) => { KIT.round(g, 6, 6, w - 12, h - 12, 40, '#fff6e6'); KIT.label(g, n, w / 2, h * .17, 76, '#5a2f1c'); }, 0),
      p: row(i, .285, .18, (g, w, h) => { KIT.round(g, 34, 6, w - 68, h - 12, 30, '#3f8fd8'); KIT.label(g, `PREP ${p}`, w / 2, h * .54, 78, '#fff'); }, .012),
      b: row(i, .095, .18, (g, w, h) => { KIT.round(g, 34, 6, w - 68, h - 12, 30, '#e8602e'); KIT.label(g, `BAKE ${b}`, w / 2, h * .54, 78, '#fff'); }, .012) }));
    D.cards.forEach(c => { c.p.renderOrder = c.b.renderOrder = 2; }); // else their clear corners cut holes in the white card
    // burnt toast and smoke
    D.toast = D.group([-.42, .62, .82]); const ts = new H.Shape(); ts.moveTo(-.13, -.13); ts.lineTo(.13, -.13); ts.lineTo(.13, .06); ts.bezierCurveTo(.2, .12, .12, .19, 0, .16); ts.bezierCurveTo(-.12, .19, -.2, .12, -.13, .06); D.add(D.plate(ts, .05, .012), D.mat('#5d3a20', { rough: .95 }), [0, .16, 0], D.toast); D.add(D.plate(ts, .012, .003), D.mat('#1f140e', { rough: 1 }), [0, .16, .055], D.toast).scale.setScalar(.84);
    D.smoke = Array.from({ length: 9 }, () => { const q = D.add(new H.SphereGeometry(.05, 14, 10), new H.MeshBasicMaterial({ color: '#b8aca4', transparent: true, depthWrite: false }), [0, 0, 0]); q.castShadow = false; return q; });
    KIT.sign(D, [.0, 1.32, .75], -.2, .85); D.dust(50, [3.2, 2.4, 1.6], [0, 1.4, .2], '#ffe0b0', .5);
    const hb = new H.Mesh(new H.BoxGeometry(2.6, 1.3, .6), new H.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(0, .6, .7); D.scene.add(hb); D.mark('counter', hb);
  },
  draw(t, m, D) {
    const at = [[T.pie, T.pieP, T.pieB], [T.bread, T.breadP, T.breadB], [T.cake, T.cakeP, T.cakeB]];
    D.dish.forEach((d, i) => { d.position.set(X[i], .62 + KIT.hop(D, t, at[i][0], .13) + KIT.hop(D, t, T.three + .1 + i * .18, .1), .55); d.rotation.y = .12 * Math.sin(t * .8 + i); d.scale.setScalar(1); });
    const v = m['bread.bake'], u = Math.max(0, Math.min(1, v)); D.dish[1].position.x = X[1] + (OV[0] - X[1]) * v; D.dish[1].position.y += (.84 - .62) * u + Math.sin(Math.PI * u) * .5; D.dish[1].position.z = .55 + (-.38 - .55) * v; D.dish[1].scale.setScalar(1 - .22 * u); D.dish[1].rotation.z = m.wob * .3;
    D.cards.forEach((c, i) => { const pop = (mesh, a) => { const k = D.part(t, a, a + .3, 'out'); mesh.visible = k > .01; const q = D.part(t, T.fast + i * .15, T.fast + .5 + i * .15); mesh.scale.setScalar(Math.max(.01, k) * (1 + .05 * Math.sin(Math.PI * q))); }; pop(c.base, at[i][0]); pop(c.p, at[i][1]); pop(c.b, at[i][2]); });
    KIT.idle(D, D.b, t, 0, D.part(t, T.oven, T.oven + .4) * .5 - D.part(t, T.three, T.three + .4) * .5 + (D.part(t, T.bake, T.bake + .4) - D.part(t, T.but, T.but + .4)) * .5 + (D.part(t, T.toast, T.toast + .4)) * .5);
    const wk = D.part(t, T.prep, T.prep + .3) - D.part(t, T.bake, T.bake + .3) + D.part(t, T.but, T.but + .3) - D.part(t, T.fast, T.fast + .3); D.b.arms.forEach((a, k) => a.rotation.x = -.35 - wk * (.75 + .3 * Math.sin(t * 9 + k * 3.1))); D.b.g.scale.set(1.3, 1.3 * D.b.g.scale.y, 1.3); D.b.g.position.y = .1 + KIT.hop(D, t, .15, .07) + wk * .015 * Math.sin(t * 9);
    const f = m['light.fire']; D.fire.power(.5 + .35 * f); D.lampF.intensity = f * 2.2 * (1 + .06 * Math.sin(t * 13)); D.flames.forEach((x, i) => { const k = (.7 + .35 * f) * (.8 + .25 * Math.sin(t * (7 + i) + i * 2)); x.scale.set(1, k, 1); x.position.y = .77 + .1 * k; });
    const tv = Math.max(0, m['toast.up']); D.toast.visible = tv > .01; D.toast.position.y = .62 + Math.sin(Math.PI * Math.min(1, tv)) * .4; D.toast.scale.setScalar(Math.max(.01, Math.min(1, tv * 1.5))); D.toast.rotation.y = .2 * Math.sin(t * 1.4);
    D.smoke.forEach((q, i) => { const a = T.toast + .35 + i * .13, w = ((t - a) % 1.2) / 1.2; q.visible = t > a; q.position.set(-.42 + .06 * Math.sin(i * 2 + w * 4), .95 + w * .55, .85); q.scale.setScalar(.5 + w * 1.4); q.material.opacity = Math.max(0, .4 * (1 - w)); });
    KIT.drawSign(D, t, m, T);
  },
});
