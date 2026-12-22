const T = { one: 0, stole: 1.1, ava: 2.55, ava2: 3.49, ben: 4.56, ben2: 5.5, cleo: 6.67, cleo2: 7.66, truth: 9.12, lies: 11.62, who: 13.43, careful: 15.48, loud: 16.39, count: 18.65, comment: 22.97, like: 23.99, cta: 25.87, end: 29.6 };
const X = [-.88, 0, .88];
film({
  title: 'Gold Thief', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#3a2140', backdrop: '#1d1030', accent: '#ffc24a', edge: .6, key: '#ffe6c4', fill: '#a48af0', fillP: .7 },
  lens: { blur: .1, bloom: .45, exposure: 1.3 },
  moves: { ...KIT.heart(T),
    'gold.gone': [{ t: 0, v: 0 }, { t: T.stole, v: 0 }, { t: T.stole + .75, v: 1, pull: .1, ease: 'io', sound: 'whoosh' }],
    'dome.lift': [{ t: 0, v: 0 }, { t: T.stole - .5, v: 0 }, { t: T.stole + .3, v: 1, sound: 'glass', db: -6 }],
    'ava.lean': [{ t: 0, v: 0 }, { t: T.ava2 - .1, v: 0 }, { t: T.ava2 + .45, v: 1, pull: .14, sound: 'whoosh' }, { t: T.ben - .1, v: 1 }, { t: T.ben + .5, v: 0, quiet: 'arm drops' }] },
  follows: { sway: { of: 'ava.lean', swing: 1.6, damp: .2, gain: .4 } },
  light: { key: [{ t: 0, v: 1.15 }, { t: T.stole, v: 1.15 }, { t: T.stole + .8, v: 1.12, ease: 'soft' }, { t: T.truth, v: 1.12 }, { t: T.truth + .8, v: 1.2, ease: 'soft' }] },
  focus: [{ t: 0, on: 'group' }],
  camera: [
    { t: 0, look: [0, 0.75, .4], from: [0, .3, 1], wide: 2.35 }, { t: 1.9, look: [0, 0.88, .2], from: [0, .28, 1], wide: 2.75 },
    { t: T.ava, look: [-0.11, 1.08, .1], from: [-.1, .24, 1], wide: 2.85 }, { t: T.ben, look: [0, 1.08, .1], from: [0, .24, 1], wide: 2.85 }, { t: T.cleo + .3, look: [0.1, 1.08, .1], from: [.1, .24, 1], wide: 2.85 },
    { t: T.truth, look: [0, 1.03, .1], from: [0, .26, 1], wide: 3.0 }, { t: T.count, look: [0, 0.98, .1], from: [0, .26, 1], wide: 2.85 }, { t: T.end, look: [0, 0.93, .1], from: [0, .27, 1], wide: 2.8 }],
  sound: { bed: { s: 'tense', db: -7 }, hush: [[T.who - .3, T.who]], cues: [...KIT.cues(T),
    ...[T.ava2, T.ben2, T.cleo2].map((t, i) => ({ t: t + .1, s: 'pop', pitch: 1 + i * .12, for: 'speech bubble' })), { t: T.truth + .4, s: 'chime', db: -5, for: 'one truth' }, { t: T.lies + .2, s: 'thud', for: 'two lies' }, { t: T.who + .2, s: 'hit', db: -6, for: 'question mark' }, { t: T.loud + .3, s: 'tap', for: 'loud bubble' }] },
  words: [
    { t: -.6, out: 2.4, text: 'WHO STOLE\n*THE GOLD?*', y: .09, size: 104 },
    { t: T.ava, out: T.truth - .15, text: 'Three suspects.\n*Three statements.*', y: .09, size: 80 },
    { t: T.truth, out: T.lies - .1, text: 'Only *1*\ntells the *truth*', y: .09, size: 88 },
    { t: T.lies, out: T.who - .1, text: 'The other *2*\nare *lying*', y: .09, size: 88 },
    { t: T.who, out: T.careful - .1, text: 'SO, WHO\n*TOOK IT?*', y: .09, size: 104 },
    { t: T.careful, out: T.count - .1, text: 'Careful.\n*Loud isn\'t guilty*', y: .09, size: 84 },
    ...KIT.tail(T, 'THE NAME', 'one baker, one oven')],
  setup(D) {
    const H = D.THREE; D.floor('#3a2140', { y: 0, rough: .5 });
    // museum wall: panels, frames, curtains
    D.add(D.box(7, 4.4, .12, .02), D.mat('#46305e', { rough: .95 }), [0, 2.2, -1.2]); D.add(D.box(7, .16, .2, .03), D.mat('#2a1c3c'), [0, .08, -1.1]);
    [-1.75, 0, 1.75].forEach((x, i) => { D.add(D.box(.92, .72, .06, .02), D.mat('#b98a3c', { metal: .6, rough: .35 }), [x, 2.5, -1.12]); D.add(D.box(.78, .58, .02, .008), D.mat(['#2d5a6e', '#6e3a4e', '#3f6a4a'][i], { rough: .8 }), [x, 2.5, -1.08]); });
    [-1.95, 1.95].forEach(x => { for (let i = 0; i < 5; i++) D.add(new H.CylinderGeometry(.09, .1, 4, 12), D.mat('#7a2440', { rough: .9 }), [x + (i - 2) * .14, 2, -.85]); });
    // stage with name plates
    D.add(D.box(3.0, .2, .8, .04), D.mat('#5d3f2c', { rough: .6 }), [0, .1, -.3]); D.add(D.box(3.04, .03, .84, .012), D.mat('#d9a860', { rough: .4 }), [0, .2, -.3]);
    const P = [{ top: '#9a55d8', hair: '#2a1a1a', style: 'bun', dress: 1, skin: '#c98a5e' }, { top: '#2f86d8', hair: '#5a3a1e', low: '#39424f' }, { top: '#2fae74', hair: '#c4542a', style: 'long', dress: 1, skin: '#eab892' }];
    D.p = P.map((o, i) => { const p = KIT.person(D, [X[i], .215, -.3], o); p.g.scale.setScalar(1.12); return p; });
    ['AVA', 'BEN', 'CLEO'].forEach((n, i) => KIT.card(D, null, .56, .17, (g, w, h) => { KIT.round(g, 4, 4, w - 8, h - 8, 26, '#ffc24a'); KIT.label(g, n, w / 2, h * .54, h * .72, '#24122e'); }, [X[i], .1, .125]));
    D.bub = [['It was', 'BEN'], ['It WASN\'T', 'ME'], ['It wasn\'t me', 'EITHER']].map((s, i) => { const g = D.group([X[i], 1.62, -.1]); const c = KIT.card(D, g, .84, .56, (g, w, h) => { KIT.round(g, 6, 6, w - 12, h * .8, 60, '#fff8ea'); g.beginPath(); g.moveTo(w * .42, h * .78); g.lineTo(w * .5, h * .99); g.lineTo(w * .58, h * .78); g.fill(); KIT.label(g, s[0], w / 2, h * .26, s[0].length > 10 ? 72 : 84, '#3a2a48'); KIT.label(g, s[1], w / 2, h * .58, s[1].length > 5 ? 104 : 118, '#d8344e'); }, [0, 0, 0]); return g; });
    // pedestal, gold, dome
    const pd = D.group([0, 0, 1.42]); D.add(D.turned([[0, 0], [.3, 0], [.3, .05], [.25, .09], [.23, .3], [.28, .34], [.28, .39], [0, .39]]), D.mat('#e6dfd2', { rough: .5 }), [0, 0, 0], pd); D.add(new H.CylinderGeometry(.25, .25, .015, 40), D.mat('#8c2440', { rough: 1 }), [0, .395, 0], pd); D.contact(pd, .34);
    D.gold = D.group([0, .4, 0], pd); const au = D.mat('#ffc23a', { metal: .85, rough: .22, glow: .22 });
    [[-.075, .03, .03], [.075, .03, .03], [0, .03, -.09], [0, .09, .0], [0, .15, 0]].forEach(([x, y, z], i) => { const b = D.add(D.box(i === 2 ? .2 : .14, .055, .1, .012), au, [x, y, z], D.gold); b.rotation.y = i > 2 ? (i - 3.5) * .5 : 0; });
    D.dome = D.group([0, .4, 0], pd); const gl = D.add(D.lathe([[.22, 0], [.22, .16], [.19, .27], [.11, .35], [0, .38]]), new H.MeshPhysicalMaterial({ color: '#dcecff', transparent: true, opacity: .16, roughness: .1, clearcoat: 1, depthWrite: false, side: H.DoubleSide }), [0, 0, 0], D.dome); gl.castShadow = false; D.add(new H.SphereGeometry(.024, 16, 12), au, [0, .4, 0], D.dome);
    D.qm = KIT.card(D, null, .55, .55, (g, w) => KIT.label(g, '?', w / 2, w * .54, w * .86, '#ffffff'), [0, 1.02, 1.3], true);
    D.puff = Array.from({ length: 14 }, (_, i) => D.add(new H.SphereGeometry(.05, 12, 10), new H.MeshBasicMaterial({ color: '#cdbcf0', transparent: true }), [0, 0, 0]));
    KIT.sign(D, [0, 1.04, 1.3], -.25, .8);
    D.dust(70, [3.6, 2.6, 2], [0, 1.4, 0], '#ffe0a0', .6);
    const hb = new H.Mesh(new H.BoxGeometry(2.5, 1.5, .6), new H.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(0, .8, .2); D.scene.add(hb); D.mark('group', hb);
  },
  draw(t, m, D) {
    const say = [T.ava2, T.ben2, T.cleo2], call = [T.ava, T.ben, T.cleo];
    D.p.forEach((p, i) => { let look = 0; call.forEach((c, k) => { const w = D.part(t, c, c + .35) - D.part(t, c + 1.8, c + 2.2); if (k !== i) look += Math.sign(k - i) * .45 * w; }); const s = D.part(t, T.cta + 1.4, T.cta + 1.8) * [.6, Math.sin(t * 2.2) * .6, -.6][i]; KIT.idle(D, p, t, i, look + s);
      p.g.position.y = .215 + KIT.hop(D, t, call[i] + .02, .09) + (i === 0 ? KIT.hop(D, t, T.loud + .1, .08) : 0); p.g.scale.set(1.12, 1.12 * p.g.scale.y, 1.12); });
    const L = m['ava.lean']; D.p[0].arms[1].rotation.set(-.2 * L, 0, .03 + 1.45 * L); D.p[0].g.rotation.z = -.05 * L - m.sway * .08;
    const sh = D.part(t, T.ben2, T.ben2 + .3) - D.part(t, T.cleo, T.cleo + .3); D.p[1].arms.forEach((a, k) => a.rotation.z += (k ? 1 : -1) * .75 * sh); D.p[1].head.rotation.y += sh * .35 * Math.sin((t - T.ben2) * 9);
    const sc = D.part(t, T.cleo2, T.cleo2 + .3) - D.part(t, T.truth, T.truth + .3); D.p[2].arms.forEach((a, k) => a.rotation.z += (k ? 1 : -1) * .75 * sc); D.p[2].head.rotation.y += sc * .35 * Math.sin((t - T.cleo2) * 9);
    D.bub.forEach((b, i) => { const k = D.part(t, say[i], say[i] + .35, 'out'); b.visible = k > .01; const loud = i === 0 ? .2 * Math.sin(Math.PI * D.part(t, T.loud + .1, T.loud + 1.7)) : 0; b.scale.setScalar(Math.max(.01, k) * (1 + loud + .03 * Math.sin(Math.PI * D.part(t, T.truth + i * .15, T.truth + .5 + i * .15)))); b.position.y = 1.62 + .012 * Math.sin(t * 1.8 + i * 2); b.rotation.z = loud * .25 * Math.sin(t * 22); });
    const g = Math.max(0, m['gold.gone']); D.gold.visible = g < .98; D.gold.position.y = .4 + m['gold.gone'] * .5; D.gold.rotation.y = .3 * Math.sin(t * .8) + g * 5; D.gold.scale.setScalar(Math.max(.01, 1 - g));
    const dl = m['dome.lift']; D.dome.position.set(dl * .36, .4 - .0 + Math.sin(Math.PI * Math.min(1, dl)) * .35 - .4 * dl, dl * .12); D.dome.rotation.z = 0;
    D.puff.forEach((p, i) => { const u = (t - T.stole - .35) / .9, a = i / 14 * 6.283; p.visible = u > 0 && u < 1; const r = .08 + .34 * (1 - (1 - u) * (1 - u)); p.position.set(Math.cos(a) * r, .62 + Math.sin(a) * r * .7, 1.45); p.scale.setScalar(Math.max(.01, 1 + u)); p.material.opacity = Math.max(0, .5 * (1 - u)); });
    const q = D.part(t, T.who + .1, T.who + .5, 'out') - D.part(t, T.count - .3, T.count - .05); D.qm.visible = q > .01; D.qm.scale.setScalar(Math.max(.01, q * (1 + .05 * Math.sin(t * 5))));
    KIT.drawSign(D, t, m, T);
  },
});
