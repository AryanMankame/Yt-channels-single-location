const T = { easy: 0, take: 1.76, cube: 3.24, pour: 4.48, top: 6.4, sides: 7.36, bottom: 8.56, clean: 9.68, cut: 10.56, sixty: 11.6, by: [13.6, 14.36, 14.88], how: 15.6, wrong: 19.35, obvious: 18.24, strike: 20.48, count: 21.3, comment: 25.44, like: 26.48, cta: 28.4, steal: 30.7, end: 32.7 };
const S = 1.24, h = S / 2, Y = .5;
film({
  title: 'Chocolate Cube', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#4a1733', backdrop: '#3a1230', accent: '#ffc24a', edge: .33, key: '#fff0e0', fill: '#ff9ec0', fillP: .75 },
  lens: { blur: .07, bloom: .3, exposure: 1.15 },
  moves: { ...KIT.heart(T),
    'cube.drop': [{ t: 0, v: 1 }, { t: T.take - .1, v: 1 }, { t: T.take + .1, v: 1 }, { t: T.take + .75, v: 0, ease: 'fall', sound: 'thud', db: -4 }],
    'choc.top': [{ t: 0, v: 0 }, { t: T.pour + .3, v: 0 }, { t: T.top + .4, v: 1, ease: 'io', sound: 'pour' }],
    'choc.side': [{ t: 0, v: 0 }, { t: T.pour + 1.1, v: 0 }, { t: T.sides + 1, v: 1, ease: 'io', quiet: 'chocolate runs down with the pour' }],
    'cube.lift': [{ t: 0, v: 0 }, { t: T.bottom - .1, v: 0 }, { t: T.bottom + .6, v: 1, pull: .07, ease: 'io', sound: 'whoosh' }, { t: T.cut - .25, v: 1 }, { t: T.cut + .35, v: 0, ease: 'io', sound: 'thud', db: -5 }],
    'piece.run': [{ t: 0, v: 0 }, { t: T.steal, v: 0 }, { t: T.steal + 1.7, v: 1, pull: .06, ease: 'io', sound: 'slide' }] },
  follows: { jelly: { of: 'cube.drop', swing: 3, damp: .16, gain: .16 } },
  light: { key: [{ t: 0, v: 1 }, { t: T.pour, v: 1 }, { t: T.sides + 1, v: 1.45, ease: 'soft' }], fill: [{ t: 0, v: 1 }, { t: T.sides, v: 1 }, { t: T.sides + 1, v: 1.25, ease: 'soft' }] },
  focus: [{ t: 0, on: 'cube' }],
  camera: [
    { t: 0, look: [0, 1.72, 0], from: [0, .42, 1], wide: 2.7 }, { t: T.take + .7, look: [0, 1.5, 0], from: [0, .43, 1], wide: 2.6 }, { t: T.pour, look: [0, 1.32, 0], from: [0, .45, 1], wide: 2.45 }, { t: T.sides, look: [0, 1.25, 0], from: [.12, .42, 1], wide: 2.45 }, { t: T.bottom + .5, look: [0, 1.4, 0], from: [0, .05, 1], wide: 2.75 },
    { t: T.cut + .6, look: [0, 1.25, 0], from: [0, .5, 1], wide: 2.5 }, { t: T.by[2] + .6, look: [0, 1.25, 0], from: [0, .5, 1], wide: 2.35 }, { t: T.count, look: [0, 1.25, 0], from: [0, .45, 1], wide: 2.5 }, { t: T.end, look: [0, 1.2, 0], from: [0, .42, 1], wide: 2.7 }],
  sound: { bed: null, cues: [...KIT.cues(T), ...[0, 1, 2].map(i => ({ t: T.cut + .45 + i * .55, s: 'slide', db: -6, pitch: 1.2 + i * .1, for: 'cuts' })), ...T.by.map((t, i) => ({ t: t + .05, s: 'click', pitch: 1 + i * .15, for: 'four by four by four' })), { t: T.how + .5, s: 'chime', db: -4, for: 'question' }, { t: T.wrong + .1, s: 'pop', for: 'eight appears' }, { t: T.strike + .1, s: 'hit', db: -5, for: 'eight struck out' }] },
  words: [KIT.tag(9),
    { t: -.6, out: T.take - .05, text: 'THIS LOOKS\n*TOO EASY*', y: .09, size: 108 },
    { t: T.take, out: T.pour - .1, text: '1 big\n*marshmallow cube*', y: .09, size: 88 },
    { t: T.pour, out: T.bottom - .1, text: 'Chocolate on the *top*\nand *all 4 sides*', y: .09, size: 80 },
    { t: T.bottom, out: T.cut - .1, text: 'The *bottom*\nstays clean', y: .09, size: 92 },
    { t: T.cut, out: T.how - .1, text: 'Cut into *64 cubes*\n4 x 4 x 4', y: .09, size: 88 },
    { t: T.how, out: T.obvious - .1, text: 'HOW MANY HAVE\n*NO CHOCOLATE?*', y: .09, size: 92 },
    { t: T.obvious, out: T.count - .1, text: 'IT LOOKS LIKE 8.\n*IT ISN\'T.*', y: .09, size: 92 },
    ...KIT.tail(T, 'YOUR NUMBER', 'escape the dark tunnel')],
  setup(D) {
    const H = D.THREE, k = D.k = {}; D.floor('#4a1733', { y: 0, rough: .7 });
    D.add(D.box(8, 5, .1, .02), D.mat('#7d2a54', { rough: 1 }), [0, 2.4, -2.2]); for (let i = 0; i < 11; i++) D.add(D.box(.3, 5, .03, .01), D.mat('#8f3462', { rough: 1 }), [(i - 5) * .72, 2.4, -2.13]);
    // jars of sweets behind
    [[-1.55, 1], [1.55, 0]].forEach(([x, j]) => { D.add(D.box(.95, .5, .6, .04), D.mat('#5b2140', { rough: .7 }), [x, .25, -1.2]); D.add(D.lathe([[0, .5], [.22, .5], [.25, .6], [.25, .95], [.17, 1.05], [.17, 1.1], [0, 1.1]]), new H.MeshPhysicalMaterial({ color: '#ffe8f2', transparent: true, opacity: .25, roughness: .1, depthWrite: false }), [x, 0, -1.2]); D.add(new H.CylinderGeometry(.19, .19, .07, 28), D.mat('#ffc24a', { metal: .5, rough: .35 }), [x, 1.13, -1.2]); for (let i = 0; i < 16; i++) D.add(new H.SphereGeometry(.07, 14, 10), D.mat(['#ff7aa8', '#ffd05a', '#7fd8c8', '#f7f0ea'][(i + j) % 4], { rough: .35 }), [x + (D.rnd(i + j * 30) - .5) * .32, .58 + Math.floor(i / 5) * .115, -1.2 + (D.rnd(i + 90) - .5) * .3]); });
    const st = D.group([0, 0, 0]); D.add(D.turned([[0, 0], [.42, 0], [.42, .04], [.3, .08], [.09, .14], [.075, .32], [.14, .42], [.98, .45], [1.02, .48], [1.0, .5], [0, .5]]), D.mat('#4c233b', { rough: .75 }), [0, 0, 0], st); D.contact(st, .6);
    // the marshmallow and its chocolate shell, corner towards the camera
    const c = k.c = D.group([0, Y, 0]); k.inner = D.group([0, 0, 0], c); D.add(D.box(S, S, S, .07), D.mat('#f6d3d6', { rough: .9, sheen: .6 }), [0, h, 0], k.inner);
    const un = new H.Mesh(new H.PlaneGeometry(S - .1, S - .1), new H.MeshBasicMaterial({ color: '#f3cdd2' })); un.rotation.x = Math.PI / 2; un.position.y = -.004; k.inner.add(un); // the clean underside, always readable
    const choc = k.choc = D.mat('#6c361b', { rough: .24, clearcoat: 1 }); k.top = D.group([0, S, 0], k.inner); D.add(D.box(S + .05, .05, S + .05, .024), choc, [0, .005, 0], k.top);
    k.side = [0, 1, 2, 3].map(i => { const g = D.group([0, S, 0], k.inner); g.rotation.y = i * Math.PI / 2; const p = D.group([0, 0, h + .008], g); const sheet = D.add(D.box(S + .05, 1, .04, .015), choc, [0, -.5, 0], p); const dr = Array.from({ length: 7 }, (_, j) => { const q = D.add(new H.CapsuleGeometry(.06 + .02 * D.rnd(i * 9 + j), .2, 6, 14), choc, [(j - 3) * .175, 0, 0], g); return q; }); return { sheet, dr }; });
    k.stream = D.add(new H.CylinderGeometry(.075, .055, 1, 20), choc, [0, 3, 0]);
    // cut lines: three per direction on the faces the camera sees
    k.lines = []; const lm = new H.MeshBasicMaterial({ color: '#ffd9a0' }), L = (ax, g, len, i, dir) => { const m = D.add(D.box(ax === 'x' ? len : .014, ax === 'y' ? len : .014, ax === 'z' ? len : .014, .004), lm, [0, 0, 0], g); m.castShadow = false; k.lines.push({ m, i, dir, ax }); return m; };
    const o = h + .034; [-1, 0, 1].forEach((q, i) => { const p = q * S / 4; L('y', k.inner, S, i, 0).position.set(p, h, o); L('z', k.inner, S, i, 0).position.set(p, S + .034, 0); L('y', k.inner, S, i, 1).position.set(o, h, p); L('x', k.inner, S, i, 1).position.set(0, S + .034, p); L('x', k.inner, S, i, 2).position.set(0, h + p, o); L('z', k.inner, S, i, 2).position.set(o, h + p, 0); });
    // row highlights for "four by four by four"
    k.hi = [0, 1, 2].map(d => [0, 1, 2, 3].map(j => { const m = new H.Mesh(new H.BoxGeometry(S / 4 - .03, S / 4 - .03, .012), new H.MeshBasicMaterial({ color: '#ffc24a', transparent: true, opacity: .85 })); const p = (j - 1.5) * S / 4, e = 1.5 * S / 4; if (d === 0) m.position.set(p, h + e, o + .004); if (d === 1) { m.position.set(o + .004, h + e, p); m.rotation.y = Math.PI / 2; } if (d === 2) m.position.set(e, h + p, o + .004); k.inner.add(m); return m; }));
    // little thief: a clean piece with legs
    k.bit = D.group([0, 0, 1.0]); D.add(D.box(.3, .3, .3, .05), D.mat('#f6d3d6', { rough: .9 }), [0, .27, 0], k.bit); const dk = D.mat('#2a1420', { rough: .4 }); [-1, 1].forEach(s => D.add(new H.SphereGeometry(.026, 14, 10), dk, [s * .06, .31, .15], k.bit)); D.add(new H.TorusGeometry(.035, .008, 8, 16, 3.14), dk, [0, .25, .152], k.bit).rotation.z = Math.PI; k.legs = [-1, 1].map(s => { const g = D.group([s * .07, .13, 0], k.bit); D.add(new H.CapsuleGeometry(.02, .07, 6, 10), dk, [0, -.06, 0], g); D.add(D.box(.06, .03, .1, .012), dk, [0, -.115, .02], g); return g; });
    KIT.sign(D, [0, 1.42, 1.05], -.3, .92, '8'); D.dust(50, [3.2, 2.6, 2], [0, 1.6, 0], '#ffe0c8', .5); KIT.hit(D, 'cube', [1.6, 1.4, 1.6], [0, 1.1, 0]);
  },
  draw(t, m, D) {
    const k = D.k, dr = m['cube.drop'], lf = m['cube.lift'], sq = m.jelly;
    k.c.position.y = Y + dr * 1.0 * (t < T.take + .8 ? 1 : 0) + lf * .62 + (dr > .5 ? .03 * Math.sin(t * 3) : 0); k.c.rotation.set(-lf * .78, 0, 0); k.inner.rotation.y = -Math.PI / 4 + (dr > .01 ? dr * (.35 + .15 * Math.sin(t * 1.5)) : 0) + lf * .12 * Math.sin((t - T.bottom) * 2.2); k.c.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    const a = m['choc.top'], s = Math.max(0, m['choc.side']); k.top.visible = a > .01; k.top.scale.set(Math.max(.05, a), 1, Math.max(.05, a));
    k.side.forEach((g, i) => { const L = s * S; g.sheet.visible = s > .01; g.sheet.scale.y = Math.max(.01, L * (s > .97 ? 1 : .86)); g.sheet.position.y = -g.sheet.scale.y / 2 + .01; g.dr.forEach((q, j) => { const e = Math.min(S - .16, L * (.86 + .22 * D.rnd(i * 13 + j * 5))); q.visible = s > .02 && s < .995; q.position.y = -Math.max(.02, e - .1); q.position.z = h - .032; }); });
    const on = D.part(t, T.pour, T.pour + .35, 'in'), of = D.part(t, T.top + .1, T.top + .5, 'in'), top = 4.3, y0 = top + (Y + S - top) * on, y1 = top + (Y + S - top) * of; k.stream.visible = on > .01 && of < .99; k.stream.scale.y = Math.max(.01, y1 - y0); k.stream.position.set(.02 * Math.sin(t * 9), (y0 + y1) / 2, 0);
    k.lines.forEach(({ m: l, i, dir, ax }) => { const v = D.part(t, T.cut + .45 + dir * .55 + i * .1, T.cut + .95 + dir * .55 + i * .1); l.visible = v > .01; l.scale[ax] = Math.max(.01, v); });
    k.hi.forEach((r, d) => r.forEach((b, j) => { const v = D.part(t, T.by[d] + j * .07, T.by[d] + .14 + j * .07) - D.part(t, (T.by[d + 1] || T.how) - .05, (T.by[d + 1] || T.how) + .12); b.visible = v > .01; b.material.opacity = .85 * Math.max(0, v); }));
    const r = m['piece.run'], up = D.part(t, T.steal - .5, T.steal - .1, 'out'); k.bit.visible = up > .01; k.bit.scale.setScalar(Math.max(.01, up)); k.bit.position.set(-.55 + 2.4 * r, .02 + .05 * Math.abs(Math.sin(r * 26)), 1.15); k.bit.rotation.y = .9 * D.part(t, T.steal, T.steal + .3) + .15 * Math.sin(t * 3); k.legs.forEach((l, i) => l.rotation.x = (r > 0 && r < 1 ? .8 : 0) * Math.sin(r * 26 + i * Math.PI));
    KIT.drawSign(D, t, m, T);
  },
});
