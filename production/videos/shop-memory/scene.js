const T = { mem: 0, pause: 2.13, four: 3.7, c: [5.89, 8.07, 10.44, 12.74], a: [6.65, 8.95, 11.2, 13.55], b: [7.12, 9.45, 11.7, 14.15], now: 15.36, empty: 15.93, what: 17.51, no: 20.16, count: 20.97, comment: 25.22, like: 26.3, cta: 28.1, end: 30.95 };
const X = [-.99, -.33, .33, .99], RY = [1.78, 1.2];
film({
  title: 'Shop Memory', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#28503c', backdrop: '#12271f', accent: '#ffc24a', edge: .6, key: '#fff0d6', fill: '#ffe2c0', fillP: 1.5, from: [-.7, 1.1, 4.2] },
  lens: { blur: .08, bloom: .4, exposure: 1.2 },
  moves: { ...KIT.heart(T),
    'door.sign': [{ t: 0, v: 0 }, { t: T.pause, v: 0 }, { t: T.pause + .5, v: 1, pull: .14, ease: 'io', sound: 'whoosh', db: -5 }, { t: T.four - .3, v: 1 }, { t: T.four + .2, v: 0, quiet: 'sign folds away' }] },
  follows: { sway: { of: 'door.sign', swing: 1.7, damp: .18, gain: .6 } },
  light: { key: [{ t: 0, v: 1 }, { t: T.empty, v: 1 }, { t: T.empty + .6, v: .8, ease: 'soft' }, { t: T.what, v: .8 }, { t: T.what + .7, v: 1.1, ease: 'soft' }] },
  focus: [{ t: 0, on: 'shelf' }],
  camera: [
    { t: 0, look: [0, 1.38, 0], from: [0, .14, 1], wide: 3.0 }, { t: T.four, look: [0, 1.38, 0], from: [0, .14, 1], wide: 2.95 },
    { t: T.c[0] + .3, look: [-.06, 1.38, 0], from: [-.08, .14, 1], wide: 2.9 }, { t: T.c[3] + .3, look: [.06, 1.38, 0], from: [.08, .14, 1], wide: 2.9 },
    { t: T.now + .5, look: [0, 1.38, 0], from: [0, .14, 1], wide: 2.95 }, { t: T.what + 1, look: [.04, 1.38, 0], from: [.04, .14, 1], wide: 2.8 }, { t: T.end, look: [0, 1.38, 0], from: [0, .15, 1], wide: 2.95 }],
  sound: { bed: { s: 'bright', db: -8 }, hush: [[T.now - .2, T.empty + .5]], cues: [...KIT.cues(T),
    ...T.a.map((t, i) => ({ t: t + .1, s: 'pop', pitch: 1, for: 'first item ' + (i + 1) })), ...T.b.map((t, i) => ({ t: t + .1, s: 'pop', pitch: 1.2, for: 'second item ' + (i + 1) })), { t: T.empty + .3, s: 'whoosh-big', db: -4, for: 'shelves empty' }, { t: T.what + .5, s: 'chime', db: -4, for: 'question slot' }, ...[0, 1, 2, 3].map(i => ({ t: T.four + .35 + i * .22, s: 'tap', pitch: .9 + i * .08, for: 'customer hops' }))] },
  words: [
    { t: -.6, out: T.pause - .1, text: 'YOUR MEMORY\nGETS *1 CHANCE*', y: .085, size: 92 },
    { t: T.pause, out: T.four - .1, text: "*DON'T PAUSE*", y: .11, size: 112 },
    { t: T.four, out: T.c[0] - .1, text: '*4 customers*\nwalk in', y: .085, size: 92 },
    { t: T.c[0], out: T.now - .15, text: 'Remember\n*every order*', y: .085, size: 92 },
    { t: T.now, out: T.what - .1, text: 'NOW IT\'S\n*ALL GONE*', y: .085, size: 104 },
    { t: T.what, out: T.no - .1, text: 'Customer *3*:\nwhat was the *2nd item?*', y: .085, size: 78 },
    { t: T.no, out: T.count - .05, text: '*NO REPLAYS*', y: .11, size: 112 },
    ...KIT.tail(T, 'THE ITEM', 'slice this cake', 'CUSTOMER *3*, ITEM *2*').map(w => w.t === T.count ? { ...w, size: 76 } : w)],
  setup(D) {
    const H = D.THREE; D.floor('#28503c', { y: 0, rough: .6 });
    D.add(D.box(7, 5, .1, .02), D.mat('#2f6a50', { rough: 1 }), [0, 2.4, -1.0]); for (let i = 0; i < 13; i++) D.add(D.box(.02, 5, .02, .005), D.mat('#3b7c5f'), [(i - 6) * .36, 2.4, -.94]);
    // awning
    for (let i = 0; i < 10; i++) { const a = D.add(D.box(.3, .05, .5, .02), D.mat(i % 2 ? '#b8ae9c' : '#a83428', { rough: 1 }), [(i - 4.5) * .3, 2.27, -.28]); a.rotation.x = .5; a.castShadow = false; D.add(new H.SphereGeometry(.15, 20, 12, 0, 6.283, 1.571, 1.571), D.mat(i % 2 ? '#b8ae9c' : '#a83428', { rough: 1 }), [(i - 4.5) * .3, 2.15, -.06]).scale.set(1, .5, .12); D.scene.children[D.scene.children.length - 1].castShadow = false; }
    // shelf 4 x 2
    const wood = D.mat('#a8713f', { rough: .6 }), dk = D.mat('#54331d', { rough: .9 }); D.add(D.box(2.78, 1.26, .04, .01), dk, [0, 1.45, -.72]);
    [.87, 1.45, 2.05].forEach(y => D.add(D.box(2.8, .05, .5, .015), wood, [0, y, -.5])); [-1.38, -.66, 0, .66, 1.38].forEach(x => D.add(D.box(.045, 1.2, .5, .012), wood, [x, 1.46, -.5])); D.add(D.box(2.8, .8, .5, .03), D.mat('#7a4e2c', { rough: .8 }), [0, .42, -.5]);
    for (let i = 0; i < 4; i++) D.add(D.box(.58, .58, .03, .015), D.mat('#8f5f37', { rough: .7 }), [X[i], .43, -.24]);
    // items
    const g8 = []; const it = (i, r) => { const g = D.group([X[i], RY[r] - .305, -.38]); g8.push({ g, i, r }); return g; }, C = (r1, r2, h, c, p, q, o) => D.add(new H.CylinderGeometry(r1, r2, h, 28), D.mat(c, o || { rough: .5 }), p, q), S = (r, c, p, q, s, o) => { const x = D.add(new H.SphereGeometry(r, 24, 18), D.mat(c, o || { rough: .5 }), p, q); if (s) x.scale.set(...s); return x; };
    const lab = (q, w, h, s, bg, fg, p) => KIT.card(D, q, w, h, (g, W, HH) => { KIT.round(g, 0, 0, W, HH, 30, bg); KIT.label(g, s, W / 2, HH * .54, Math.min(HH * .62, W * 1.35 / s.length), fg); }, p);
    let q = it(0, 0); S(.15, '#d6923e', [0, .13, 0], q, [1.45, .85, .8], { rough: .8 }); [-.1, 0, .1].forEach(x => { const c = D.add(new H.CapsuleGeometry(.014, .12, 6, 8), D.mat('#f7dda6'), [x, .235 - Math.abs(x) * .15, .05], q); c.rotation.set(1.1, 0, .5); });
    q = it(0, 1); C(.09, .1, .24, '#f4f7fa', [0, .12, 0], q, { rough: .2, clearcoat: 1 }); D.add(D.lathe([[.09, .24], [.085, .28], [.045, .33], [.045, .37], [0, .37]]), D.mat('#f4f7fa', { rough: .2 }), [0, 0, 0], q); C(.052, .052, .04, '#3f8fd8', [0, .385, 0], q); lab(q, .15, .1, 'MILK', '#3f8fd8', '#fff', [0, .13, .108]);
    q = it(1, 0); D.add(D.box(.46, .09, .22, .03), D.mat('#8d98a5', { rough: 1 }), [0, .05, 0], q); for (let k = 0; k < 6; k++) S(.06, k % 2 ? '#f3dcc0' : '#fdf3e4', [(k % 3 - 1) * .14, .13, k < 3 ? -.05 : .06], q, [1, 1.3, 1]);
    q = it(1, 1); D.add(D.box(.38, .15, .22, .06), D.mat('#ff9ecb', { rough: .3, clearcoat: .6 }), [0, .08, 0], q); lab(q, .26, .09, 'SOAP', '#ffd0e6', '#b03a78', [0, .08, .113]); [[-.1, .2, .06], [.02, .24, .05], [.12, .19, .045], [.05, .3, .03]].forEach(([x, y, r]) => S(r, '#e8f6ff', [x, y, .04], q, null, { rough: .05, clearcoat: 1 }));
    q = it(2, 0); D.add(D.lathe([[0, 0], [.15, .01], [.165, .1], [.15, .22], [.09, .29], [.13, .35], [.1, .36], [0, .31]]), D.mat('#e6d3ae', { rough: 1 }), [0, 0, 0], q); D.add(new H.TorusGeometry(.092, .013, 8, 24), D.mat('#a34a31'), [0, .29, 0], q).rotation.x = 1.571; lab(q, .2, .11, 'RICE', '#fffaf0', '#7a5a2a', [0, .14, .17]);
    q = it(2, 1); D.add(D.lathe([[0, 0], [.12, .01], [.145, .08], [.14, .17], [.1, .24], [0, .24]]), D.mat('#f5a21e', { rough: .15, clearcoat: 1, glow: .25 }), [0, 0, 0], q); C(.112, .112, .055, '#f4ead6', [0, .265, 0], q); lab(q, .2, .1, 'HONEY', '#fff2c8', '#8a4a00', [0, .12, .15]); D.add(D.tube([[.04, .29, 0], [.08, .36, 0], [.12, .43, 0]], .012), wood, [0, 0, 0], q);
    q = it(3, 0); D.add(D.lathe([[0, 0], [.09, .01], [.14, .09], [.15, .17], [.14, .175], [0, .15]]), D.mat('#f2f6f2', { rough: .2, clearcoat: 1 }), [0, .02, 0], q); C(.137, .137, .008, '#a8541e', [0, .185, 0], q, { rough: .1 }); C(.2, .16, .02, '#f2f6f2', [0, .01, 0], q); D.add(new H.TorusGeometry(.055, .015, 8, 20), D.mat('#f2f6f2', { rough: .2 }), [.16, .11, 0], q); lab(q, .13, .08, 'TEA', '#3f9a55', '#fff', [-.01, .1, .15]);
    q = it(3, 1); D.wick = []; [[-.12, .2, '#e8503a'], [0, .29, '#ffd34a'], [.12, .23, '#5aa8e8']].forEach(([x, h, c]) => { C(.045, .05, h, c, [x, h / 2, 0], q); const f = D.add(new H.SphereGeometry(.022, 12, 10), D.glow('#ffb84a', 1.6), [x, h + .045, 0], q); f.scale.set(.8, 1.7, .8); D.wick.push(f); });
    D.items = g8;
    // question slot and column glow
    D.slot = D.add(D.box(.56, .5, .02, .01), D.glow('#e8902a', .7), [X[2], RY[1] - .035, -.68]); D.qm = KIT.card(D, null, .42, .42, (g, w) => KIT.label(g, '?', w / 2, w * .54, w * .88, '#fff'), [X[2], RY[1] - .03, -.22], true);
    D.col = D.add(D.box(.6, 1.14, .012, .01), D.glow('#c87a20', .3), [X[0], 1.46, -.694]);
    // customers
    const P = [{ top: '#d8483a', hair: '#2a1a14', low: '#33405e' }, { top: '#8a5ad8', hair: '#c4742a', style: 'long', dress: 1, skin: '#eab892' }, { top: '#2f8ad8', hair: '#1c1614', style: 'bun', dress: 1, skin: '#9c623e' }, { top: '#e0a02a', hair: '#d8d4cc', low: '#4a4a52' }];
    D.p = P.map((o, i) => { const p = KIT.person(D, [X[i], 0, .55], o); p.g.scale.setScalar(.82); return p; });
    D.nums = X.map((x, i) => KIT.card(D, null, .26, .26, (g, w) => { g.fillStyle = '#ffc24a'; g.beginPath(); g.arc(w / 2, w / 2, w * .46, 0, 7); g.fill(); KIT.label(g, String(i + 1), w / 2, w * .54, w * .66, '#1c2a22'); }, [x, .15, .82]));
    // hanging "no pause" sign
    D.np = D.group([0, 1.5, .1]); const disc = D.add(new H.CylinderGeometry(.4, .4, .05, 48), D.mat('#f4ead6', { rough: .5 }), [0, 0, 0], D.np); disc.rotation.x = 1.571; [-.1, .1].forEach(x => D.add(D.box(.1, .36, .04, .02), D.mat('#2a2a30'), [x, 0, .04], D.np)); D.add(new H.TorusGeometry(.4, .045, 12, 48), D.glow('#ff3b4e', .8), [0, 0, .02], D.np); D.add(D.box(.76, .075, .04, .02), D.glow('#ff3b4e', .8), [0, 0, .08], D.np).rotation.z = .785;
    X.forEach(x => { const l = new H.PointLight('#ffe6c8', 1.1, 1.5, 1.4); l.position.set(x * 1.02, 1.0, 1.35); D.scene.add(l); });
    KIT.sign(D, [-.66, 1.45, .05], -.12, .85); D.dust(50, [3, 2.4, 1.4], [0, 1.4, .3], '#fff0c0', .5);
    const hb = new H.Mesh(new H.BoxGeometry(2.7, 1.3, .5), new H.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(0, 1.4, -.4); D.scene.add(hb); D.mark('shelf', hb);
  },
  draw(t, m, D) {
    D.items.forEach(({ g, i, r }) => { const a = (r ? T.b : T.a)[i], k = D.part(t, a - .05, a + .3, 'out'), e = D.part(t, T.empty + .1 + (i + r * 2) * .05, T.empty + .45 + (i + r * 2) * .05, 'in'), pre = 1 - D.part(t, T.four - .5 + i * .05, T.four - .1 + i * .05, 'in'); const v = Math.max(pre, k * (1 - e)); g.visible = v > .01; g.scale.setScalar(Math.max(.01, v) * (1 + .22 * Math.sin(Math.PI * D.part(t, a, a + .5)))); g.position.y = RY[r] - .305 + e * .3; g.rotation.y = .12 * Math.sin(t * 1.1 + i * 2 + r) + e * 3; });
    D.wick.forEach((f, i) => f.scale.y = 1.7 + .3 * Math.sin(t * 9 + i * 2));
    const cur = T.c.filter(x => t >= x).length - 1, on = cur >= 0 && t < T.now; D.col.visible = on; if (on) { const mv = cur ? D.part(t, T.c[cur], T.c[cur] + .3) : 1; D.col.position.x = cur ? X[cur - 1] + (X[cur] - X[cur - 1]) * mv : X[0]; }
    D.p.forEach((p, i) => { const act = T.c[i], w = D.part(t, act, act + .3) - D.part(t, act + 1.9, act + 2.2), three = i === 2 ? D.part(t, T.what + .3, T.what + .6) : 0; const gone = D.part(t, T.empty + .3, T.empty + .7) - D.part(t, T.what, T.what + .4); KIT.idle(D, p, t, i, gone * .5 * Math.sin(t * 5 + i)); p.arms[1].rotation.z += 2.1 * w; p.arms.forEach((a, k) => a.rotation.z += (k ? 1 : -1) * .9 * gone);
      const forget = D.part(t, T.cta + 1.6, T.cta + 1.95) * 1; p.head.rotation.z = .16 * forget * Math.sin(t * 3 + i); p.g.scale.set(.82, .82 * p.g.scale.y, .82); p.g.position.y = KIT.hop(D, t, T.four + .15 + i * .22, .1) + KIT.hop(D, t, act, .07) + three * .03 * Math.abs(Math.sin(t * 5)); D.nums[i].scale.setScalar(1 + .35 * w + three * (.35 + .08 * Math.sin(t * 6))); });
    const s = D.part(t, T.what + .35, T.what + .75, 'out'); D.slot.visible = s > .01; D.slot.scale.setScalar(Math.max(.01, s)); D.qm.visible = s > .01; D.qm.scale.setScalar(Math.max(.01, s * (1 + .08 * Math.sin(t * 5))));
    const n = Math.max(0, m['door.sign']); D.np.visible = n > .01; D.np.scale.setScalar(Math.max(.01, n)); D.np.rotation.z = m.sway * .25;
    KIT.drawSign(D, t, m, T);
  },
});
