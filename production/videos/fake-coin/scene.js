const T = { one: 0, fake: 2, real: 2.88, light: 4.96, scale: 6.56, put: 8.56, side: 10.64, what: 11.68, every: 14.4, lucky: 15.76, count: 17.3, comment: 21.6, like: 22.64, cta: 24.56, owes: 27.0, end: 28.5 };
const HB = 1.62, ARM = .8, TILT = -.95;
film({
  title: 'Fake Coin', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#143629', backdrop: '#0d221b', accent: '#ffc24a', edge: .6, key: '#fff0d2', fill: '#8fd0b8', fillP: .8 },
  lens: { blur: .08, bloom: .22, exposure: 1.12 },
  moves: { ...KIT.heart(T),
    'beam.tip': [{ t: 0, v: 0 }, { t: T.scale - .1, v: 0 }, { t: T.scale + .7, v: .15, pull: .12, sound: 'creak', db: -6 }, { t: T.scale + 1.5, v: -.1, ease: 'io', quiet: 'swings back' }, { t: T.put - .05, v: 0, ease: 'io', quiet: 'levels' },
      { t: T.put + .75, v: 0 }, { t: T.put + 1.15, v: .13, ease: 'io', sound: 'clunk', db: -4 }, { t: T.put + 1.75, v: 0, ease: 'io', sound: 'clunk', db: -4 }],
    'demo.a': [{ t: 0, v: 0 }, { t: T.put, v: 0 }, { t: T.put + .85, v: 1, pull: .06, ease: 'io', sound: 'whoosh', db: -6 }, { t: T.what + .1, v: 1 }, { t: T.what + .9, v: 0, ease: 'io', sound: 'tap' }],
    'demo.b': [{ t: 0, v: 0 }, { t: T.put + .55, v: 0 }, { t: T.put + 1.4, v: 1, ease: 'io', sound: 'whoosh', db: -6 }, { t: T.what + .25, v: 1 }, { t: T.what + 1.05, v: 0, ease: 'io', sound: 'tap' }],
    'coin.run': [{ t: 0, v: 0 }, { t: T.owes, v: 0 }, { t: T.owes + 1.1, v: 1, pull: .08, ease: 'in', sound: 'slide' }] },
  follows: { pans: { of: 'beam.tip', swing: 1.1, damp: .16, gain: .8 } },
  light: { key: [{ t: 0, v: 1 }, { t: T.scale, v: 1 }, { t: T.scale + 1, v: 1.15, ease: 'soft' }, { t: T.lucky, v: 1.15 }, { t: T.count, v: 1, ease: 'soft' }] },
  focus: [{ t: 0, on: 'all' }],
  camera: [
    { t: 0, look: [0, 1.08, .45], from: [0, .5, 1], wide: 2.12 }, { t: T.light, look: [0, 1.12, .4], from: [0, .46, 1], wide: 2.25 }, { t: T.scale + .6, look: [0, 1.3, .1], from: [0, .3, 1], wide: 2.7 },
    { t: T.put + 1.6, look: [0, 1.3, .1], from: [.08, .3, 1], wide: 2.5 }, { t: T.what + 1, look: [0, 1.25, .2], from: [0, .34, 1], wide: 2.5 }, { t: T.count, look: [0, 1.22, .2], from: [0, .34, 1], wide: 2.45 }, { t: T.end, look: [0, 1.22, .2], from: [0, .34, 1], wide: 2.6 }],
  sound: { bed: null, cues: [...KIT.cues(T), { t: T.fake, s: 'chime', db: -6, for: 'the fake is hinted' }, ...[0, 1, 2].map(i => ({ t: T.real + i * .5, s: 'tick', pitch: 1 + i * .1, for: 'ring checks a coin' })), { t: T.what + .9, s: 'chime', db: -4, for: 'question' }, { t: T.lucky + .1, s: 'thud', db: -4, for: 'luck struck out' }] },
  words: [KIT.tag(7),
    { t: -.6, out: T.real - .1, text: '9 GOLD COINS.\n*1 IS FAKE.*', y: .09, size: 98 },
    { t: T.real, out: T.scale - .1, text: 'Looks real.\n*A tiny bit lighter.*', y: .09, size: 84 },
    { t: T.scale, out: T.put - .1, text: 'One old\n*balance scale*', y: .09, size: 88 },
    { t: T.put, out: T.what - .1, text: '*Any number* of coins\non each side', y: .09, size: 80 },
    { t: T.what, out: T.lucky - .1, text: 'FEWEST WEIGHINGS,\n*EVERY TIME?*', y: .09, size: 88 },
    { t: T.lucky, out: T.count - .1, text: 'LUCK\n*DOESN\'T COUNT*', y: .09, size: 96 },
    ...KIT.tail(T, 'YOUR NUMBER', '20 ghosts, 20 lights')],
  setup(D) {
    const H = D.THREE, k = D.k = {}; D.floor('#143629', { y: 0, rough: .85 });
    const brass = D.mat('#d9a441', { metal: .75, rough: .28, glow: .05 }), gold = D.mat('#ffc23a', { metal: .3, rough: .5, glow: .06 }), goldD = D.mat('#d08a1a', { metal: .3, rough: .55, glow: .02 }), steel = D.mat('#55707a', { metal: .5, rough: .45 }), steelD = D.mat('#2e444c', { metal: .5, rough: .5 }), wood = D.mat('#5a3420', { rough: .6 });
    // vault door behind
    D.add(D.box(8, 5, .1, .02), D.mat('#17382e', { rough: 1 }), [0, 2.4, -1.75]);
    const v = D.group([0, 1.12, -1.6]); const disc = (r, h, m, z) => { const c = D.add(new H.CylinderGeometry(r, r, h, 64), m, [0, 0, z], v); c.rotation.x = Math.PI / 2; return c; };
    disc(1.32, .12, steelD, 0); disc(1.16, .12, steel, .06); disc(.9, .05, steelD, .13); disc(.8, .05, steel, .16); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; D.add(new H.SphereGeometry(.045, 14, 10), brass, [Math.cos(a) * 1.03, Math.sin(a) * 1.03, .13], v); }
    k.wheel = D.group([0, 0, .28], v); D.add(new H.TorusGeometry(.36, .035, 14, 48), brass, [0, 0, 0], k.wheel); for (let i = 0; i < 3; i++) { const b = D.add(D.box(.72, .05, .04, .02), brass, [0, 0, 0], k.wheel); b.rotation.z = i * Math.PI / 3; } D.add(new H.SphereGeometry(.08, 20, 14), brass, [0, 0, .02], k.wheel);
    // balance scale
    const s = D.group([0, 0, -.3]); D.add(D.turned([[0, 0], [.44, 0], [.44, .05], [.36, .1], [.12, .15], [.06, .22], [.05, HB - .1], [.075, HB - .06], [.05, HB], [0, HB + .02]]), brass, [0, 0, 0], s); D.contact(s, .5); D.add(new H.SphereGeometry(.07, 20, 14), brass, [0, HB + .1, 0], s);
    k.beam = D.group([0, HB, 0], s); D.add(D.box(ARM * 2 + .06, .06, .07, .025), brass, [0, 0, 0], k.beam); [-1, 1].forEach(x => D.add(new H.SphereGeometry(.05, 16, 12), brass, [x * ARM, 0, 0], k.beam));
    k.pans = [-1, 1].map(x => { const g = D.group([x * ARM, HB, 0], s); [0, 2.09, 4.19].forEach(a => D.add(D.tube([[0, 0, 0], [Math.cos(a) * .17, -.36, Math.sin(a) * .17], [Math.cos(a) * .33, -.74, Math.sin(a) * .33]], .008), brass, [0, 0, 0], g)); D.add(D.lathe([[0, -.8], [.2, -.795], [.31, -.765], [.36, -.72], [.35, -.715], [.3, -.75], [.2, -.775], [0, -.78]]), D.mat('#8f6420', { metal: .5, rough: .55, side: H.DoubleSide }), [0, 0, 0], g); return g; });
    // velvet board and nine coins (5 + 4, so the layout gives no hint)
    const bd = D.group([0, 0, .98]); bd.rotation.x = TILT; D.add(D.box(1.82, .84, .06, .03), wood, [0, .42, -.02], bd); D.add(D.box(1.72, .74, .02, .01), D.mat('#8c2038', { rough: 1, sheen: 1 }), [0, .42, .018], bd);
    const star = new H.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .036 : .082; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const home = (i) => { const top = i < 5, x = top ? (i - 2) * .33 : (i - 6.5) * .33, y = top ? .6 : .245, z = .05; return [x, y * Math.cos(TILT) - z * Math.sin(TILT), .98 + y * Math.sin(TILT) + z * Math.cos(TILT)]; };
    k.home = Array.from({ length: 9 }, (_, i) => home(i));
    k.coins = k.home.map(p => { const g = D.group(p); const c = D.add(new H.CylinderGeometry(.143, .143, .04, 48), gold, [0, 0, 0], g); c.rotation.x = Math.PI / 2; D.add(new H.TorusGeometry(.128, .012, 10, 48), goldD, [0, 0, .02], g); D.add(D.plate(star, .01, .003), goldD, [0, 0, .02], g); return g; });
    k.ring = D.add(new H.TorusGeometry(.175, .014, 10, 48), D.glow('#ff5a6a', 1.6), [0, 0, 0]); k.ring.castShadow = false;
    KIT.sign(D, [0, 1.12, .55], -.25, .9); D.dust(60, [3, 2.6, 2], [0, 1.5, .1], '#ffe0a0', .5);
    KIT.hit(D, 'all', [2, 1.6, .8], [0, .85, .2]);
  },
  draw(t, m, D) {
    const k = D.k, tip = m['beam.tip']; k.beam.rotation.z = tip; k.wheel.rotation.z = .25 * Math.sin(t * .5);
    k.pans.forEach((g, i) => { const x = i ? 1 : -1; g.position.set(x * ARM * Math.cos(tip), HB + x * ARM * Math.sin(tip), 0); g.rotation.z = m.pans * .5 + .012 * Math.sin(t * 1.7 + i); });
    const pan = (side, dx) => { const g = k.pans[side], r = g.rotation.z, x = dx, y = -.755; return [g.position.x + x * Math.cos(r) - y * Math.sin(r), g.position.y + x * Math.sin(r) + y * Math.cos(r), -.3 + .03]; };
    const job = { 0: ['demo.a', 0, -.13], 5: ['demo.a', 0, .15], 4: ['demo.b', 1, .13], 8: ['demo.b', 1, -.15] };
    k.coins.forEach((c, i) => { const h = k.home[i]; let p = h, rx = TILT, sc = 1; const j = job[i];
      if (j) { const v = m[j[0]], q = pan(j[1], j[2]); p = [h[0] + (q[0] - h[0]) * v, h[1] + (q[1] - h[1]) * v + .55 * Math.sin(Math.PI * Math.max(0, Math.min(1, v))), h[2] + (q[2] - h[2]) * v]; rx = TILT + (-1.25 - TILT) * v; }
      const hop = KIT.hop(D, t, T.one + .1 + i * .06, .07) + KIT.hop(D, t, T.cta + .1 + i * .07, .08) + (i === 2 ? 0 : 0); c.position.set(p[0], p[1] + hop, p[2] + hop * .4); c.rotation.set(rx, 0, .06 * Math.sin(t * 1.3 + i * 2)); c.scale.setScalar(sc);
      if (i === 6) { const r = m['coin.run']; c.position.x += r * 2.3; c.position.y += .1 * Math.abs(Math.sin(r * 14)); c.rotation.z -= r * 14; } });
    const seq = [3, 7, 1, 8, 4, 6, 0, 5, 2], on = (t > T.fake - .1 && t < T.scale - .2) || (t > T.what + 1.2 && t < T.count - .2), n = Math.floor(t * 2.2), u = D.part(t * 2.2, n, n + .35), a = k.home[seq[n % 9]], b = k.home[seq[(n + 8) % 9]];
    k.ring.visible = on; k.ring.position.set(b[0] + (a[0] - b[0]) * u, b[1] + (a[1] - b[1]) * u + .02, b[2] + (a[2] - b[2]) * u + .03); k.ring.rotation.x = TILT;
    KIT.drawSign(D, t, m, T);
  },
});
