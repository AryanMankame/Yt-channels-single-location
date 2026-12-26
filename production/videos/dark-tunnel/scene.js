const T = { four: 0, tunnel: 1.2, torch: 2.72, most: 3.84, never: 5.84, who: [7.68, 9.28, 10.64, 12.16], two: 13.76, how: 16.24, obvious: 18.8, wrong: 20.1, strike: 21.3, count: 21.98, comment: 26.08, like: 27.17, cta: 29.08, slow: 30.9, end: 32.6 };
const X = [-.9, -.42, .42, .9], AR = .66, SP = 1.22;
film({
  title: 'Dark Tunnel', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#4a5a4c', backdrop: '#141c33', accent: '#ffc24a', edge: .6, key: '#ffe2b8', fill: '#8fb0ff', fillP: 1.1 },
  lens: { blur: .07, bloom: .4, exposure: 1.2 },
  moves: { ...KIT.heart(T),
    'pair.one': [{ t: 0, v: 0 }, { t: T.most + .5, v: 0 }, { t: T.never + .3, v: 1, pull: .07, ease: 'io', sound: 'slide' }, { t: T.never + .8, v: 1 }, { t: T.who[0] + .1, v: 0, ease: 'io', sound: 'slide', db: -4 }],
    'pair.two': [{ t: 0, v: 0 }, { t: T.two, v: 0 }, { t: T.two + 1.9, v: 1, pull: .07, ease: 'io', sound: 'slide' }, { t: T.how + .3, v: 1 }, { t: T.how + 1.7, v: 0, ease: 'io', sound: 'slide', db: -4 }],
    'snail.go': [{ t: 0, v: 0 }, { t: T.cta + .4, v: 0 }, { t: T.end - .2, v: 1, pull: .04, ease: 'io', sound: 'slide', db: -6 }] },
  follows: { flick: { of: 'pair.one', swing: 1.4, damp: .14, gain: .7 } },
  light: { key: [{ t: 0, v: 1 }, { t: T.torch, v: 1 }, { t: T.torch + .8, v: 1.12, ease: 'soft' }], torch: [{ t: 0, v: .55 }, { t: T.torch, v: .55 }, { t: T.torch + .4, v: 1, ease: 'soft' }] },
  focus: [{ t: 0, on: 'all' }],
  camera: [
    { t: 0, look: [0, 1.38, 0], from: [0, .16, 1], wide: 2.55 }, { t: T.most, look: [0, 1.36, 0], from: [0, .16, 1], wide: 2.5 }, { t: T.never + .4, look: [0, 1.34, -.1], from: [.08, .2, 1], wide: 2.35 }, { t: T.who[0] + .2, look: [0, 1.36, 0], from: [0, .16, 1], wide: 2.42 },
    { t: T.two, look: [0, 1.36, 0], from: [0, .16, 1], wide: 2.42 }, { t: T.two + 1.7, look: [0, 1.34, -.1], from: [-.08, .2, 1], wide: 2.35 }, { t: T.how + 1.5, look: [0, 1.38, 0], from: [0, .16, 1], wide: 2.5 }, { t: T.count, look: [0, 1.38, 0], from: [0, .16, 1], wide: 2.42 }, { t: T.end, look: [0, 1.36, 0], from: [0, .16, 1], wide: 2.55 }],
  sound: { bed: null, cues: [...KIT.cues(T), { t: T.tunnel + .3, s: 'air', db: -6, for: 'wind in the tunnel' }, { t: T.torch, s: 'crackle', for: 'the torch flares' }, ...T.who.map((t, i) => ({ t: t + .1, s: 'pop', pitch: 1.3 - i * .15, for: 'badge ' + i })), { t: T.how + .4, s: 'chime', db: -4, for: 'question' }, { t: T.wrong + .1, s: 'pop', for: 'twenty appears' }, { t: T.strike + .1, s: 'hit', db: -5, for: 'twenty struck out' }] },
  words: [KIT.tag(10),
    { t: -.6, out: T.tunnel - .05, text: '4 FRIENDS.', y: .1, size: 112 },
    { t: T.tunnel, out: T.most - .1, text: '1 DARK TUNNEL.\n*1 TORCH.*', y: .09, size: 96 },
    { t: T.most, out: T.never - .1, text: 'At most *2*\ncan walk together', y: .09, size: 84 },
    { t: T.never, out: T.who[0] - .1, text: '*Never*\nwithout the torch', y: .09, size: 88 },
    { t: T.who[0], out: T.two - .1, text: 'Minutes to\n*walk through*', y: .09, size: 88 },
    { t: T.two, out: T.how - .1, text: '2 people walk at\n*the slower speed*', y: .09, size: 84 },
    { t: T.how, out: T.obvious - .1, text: 'HOW FAST CAN\n*ALL 4 GET THROUGH?*', y: .09, size: 84 },
    { t: T.obvious, out: T.count - .1, text: 'IT LOOKS LIKE 20.\n*YOU CAN BEAT IT.*', y: .09, size: 88 },
    ...KIT.tail(T, 'YOUR TIME', 'don\'t lose count')],
  setup(D) {
    const H = D.THREE, k = D.k = {}; D.floor('#4a5a4c', { y: 0, rough: .95 });
    const rock = D.mat('#566083', { rough: 1 }), rock2 = D.mat('#6b7699', { rough: .95 }), blk = D.mat('#07080f', { rough: 1, side: H.DoubleSide });
    // cliff with an arch cut out of it
    const w = new H.Shape(); w.moveTo(-4, -.1); w.lineTo(4, -.1); w.lineTo(4, 5.4); w.lineTo(-4, 5.4); const ho = new H.Path(); ho.moveTo(-AR, -.05); ho.lineTo(-AR, SP); ho.absarc(0, SP, AR, Math.PI, 0, true); ho.lineTo(AR, -.05); w.holes.push(ho); D.add(D.plate(w, .3, .02), rock, [0, 0, -.95]);
    const tb = D.add(new H.CylinderGeometry(AR + .02, AR + .02, 4, 40, 1, true, -Math.PI / 2, Math.PI), D.mat('#2a2f4a', { rough: 1, side: H.DoubleSide }), [0, SP, -2.8]); tb.rotation.x = -Math.PI / 2; [-1, 1].forEach(s => D.add(D.box(.04, SP + .1, 4, .01), D.mat('#2a2f4a', { rough: 1 }), [s * (AR + .02), SP / 2, -2.8])); D.add(new H.PlaneGeometry(2, 3), blk, [0, 1.2, -4.6]);
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, s = D.add(D.box(.25, .19, .2, .04), i % 2 ? rock2 : D.mat('#7d88ab', { rough: .95 }), [Math.cos(a) * (AR + .13), SP + Math.sin(a) * (AR + .13), -.6]); s.rotation.z = a; } [-1, 1].forEach(s => [0, 1, 2, 3, 4].forEach(j => D.add(D.box(.25, .21, .2, .04), j % 2 ? rock2 : D.mat('#7d88ab', { rough: .95 }), [s * (AR + .13), .11 + j * .225, -.6])));
    for (let i = 0; i < 34; i++) { const x = (D.rnd(i) - .5) * 4.6, y = .1 + D.rnd(i + 50) * 4.4; if (Math.abs(x) < 1.0 && y < 2.55) continue; const b = D.add(new H.IcosahedronGeometry(.16 + .2 * D.rnd(i + 90), 1), i % 3 ? rock : rock2, [x, y, -.72]); b.scale.set(1.3, .9, .5); b.rotation.z = D.rnd(i + 7) * 3; }
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, q = D.rnd(i + 200); D.add(new H.SphereGeometry(.07 + .06 * q, 14, 10), D.mat(i % 3 ? '#3f7a4c' : '#5a9a56', { rough: .9 }), [s * (.55 + D.rnd(i + 230) * .95), 2.02 + D.rnd(i + 260) * .22 - .0 * i, -.52]); }
    const pl = D.group([0, 2.42, -.45]); D.add(D.box(1.3, .3, .06, .03), D.mat('#6a4326', { rough: .8 }), [0, 0, 0], pl); KIT.card(D, pl, 1.24, .27, (g, W, h) => KIT.label(g, 'DARK TUNNEL', W / 2, h * .54, h * .62, '#f7e6c4'), [0, 0, .036]); k.pl = pl;
    D.add(D.box(1.0, .01, 5, .004), D.mat('#6d6a58', { rough: 1 }), [0, .006, .2]); // path
    k.eyes = [[-.2, .95, -2.6], [.24, .62, -2.1], [.05, 1.3, -3.2]].map((p, i) => { const g = D.group(p); [-1, 1].forEach(s => { const e = D.add(new H.SphereGeometry(.035, 12, 10), D.glow('#ffe06a', 1.4), [s * .06, 0, 0], g); e.castShadow = false; }); return g; });
    // friends: badge = name and minutes
    const F = [{ n: 'AVA', m: '1', o: { top: '#e8486a', hair: '#4a2616', skin: '#e0a273', style: 'bun', low: '#2f3a66' }, s: .92 }, { n: 'BEN', m: '2', o: { top: '#2f9ad8', hair: '#20191a', skin: '#a86c45', low: '#3d3a52' }, s: 1 }, { n: 'CLEO', m: '7', o: { top: '#a45ad0', hair: '#c8702c', skin: '#efbd95', style: 'long', dress: true }, s: .97 }, { n: 'DAN', m: '9', o: { top: '#3aa86a', hair: '#cfd3da', skin: '#d99a6c', low: '#4a3a30' }, s: 1.08 }];
    k.p = F.map((f, i) => { const p = KIT.person(D, [X[i], 0, .55], f.o); p.s = f.s; p.g.scale.setScalar(f.s); p.bd = D.group([X[i], 1.36, .6]); KIT.card(D, p.bd, .4, .4, (g, W) => { KIT.round(g, 20, 20, W - 40, W - 40, 90, f.o.top); KIT.round(g, 40, 170, W - 80, W - 215, 60, '#fff'); KIT.label(g, f.n, W / 2, 98, 112, '#fff'); KIT.label(g, f.m + ' min', W / 2, 326, 142, '#20263c'); }, [0, 0, 0]); return p; });
    // torch
    const tr = k.tr = D.group([0, 0, .1]); D.add(new H.CylinderGeometry(.03, .022, .62, 14), D.mat('#7a4a26', { rough: .8 }), [0, .31, 0], tr); D.add(D.turned([[0, .6], [.05, .6], [.075, .74], [.06, .75], [0, .7]]), D.mat('#3b3f52', { metal: .6, rough: .4 }), [0, 0, 0], tr);
    k.fl = [['#ff7a1a', .1, 1.5], ['#ffb52e', .07, 2.2], ['#fff0b0', .04, 3]].map(([c, r, p], i) => { const f = D.add(D.lathe([[0, -.05], [r * .7, -.02], [r, .06], [r * .75, .16], [r * .3, .27], [0, .36 - i * .07]]), D.glow(c, p), [0, .76, .0], tr); f.castShadow = false; return f; }); k.pl2 = new H.PointLight('#ffa040', 0, 0, 1.2); k.pl2.position.set(0, .95, .15); tr.add(k.pl2);
    // snail
    const sn = k.sn = D.group([-1.7, 0, 1.15]), sb = D.mat('#e8c07a', { rough: .6 }); const bd = D.add(new H.CapsuleGeometry(.045, .24, 8, 14), sb, [0, .045, 0], sn); bd.rotation.z = Math.PI / 2; const nk = D.add(new H.CapsuleGeometry(.036, .09, 8, 12), sb, [.15, .1, 0], sn); nk.rotation.z = -.4; [-.02, .025].forEach(z => { const st = D.add(new H.CylinderGeometry(.006, .008, .08, 8), sb, [.185, .185, z * 1.4], sn); st.rotation.z = -.2; D.add(new H.SphereGeometry(.014, 10, 8), D.mat('#23202c'), [.195, .225, z * 1.4], sn); });
    const sh = D.add(new H.SphereGeometry(.12, 24, 18), D.mat('#c2553c', { rough: .5 }), [-.03, .15, 0], sn); sh.scale.set(1, 1, .7); [.085, .045].forEach(r => D.add(new H.TorusGeometry(r, .012, 8, 30), D.mat('#f0a070'), [-.03, .15, .07], sn)); D.contact(sn, .22);
    KIT.sign(D, [0, 1.86, .75], -.1, .82, '20'); D.dust(60, [2.8, 2.4, 1.4], [0, 1.2, .2], '#ffcf80', .6); KIT.hit(D, 'all', [2, 1.7, .6], [0, .85, .4]);
  },
  draw(t, m, D) {
    const k = D.k, a = m['pair.one'], b = m['pair.two'], to = [[-.2, -.35], null, [.2, -.35], [.2, -.35]];
    k.p.forEach((p, i) => { const v = i === 0 ? Math.max(a, b) : i === 2 ? a : i === 3 ? b : 0, q = to[i], go = i === 0 || i === 2 || i === 3 ? Math.max(0, v) : 0; const x = i === 1 ? X[1] - .36 * Math.max(0, a, b) : (q ? X[i] + (q[0] - X[i]) * v : X[i]) + (i === 2 ? .4 * Math.max(0, b) : 0), z = q ? .55 + (q[1] - .55) * v : .55;
      const hop = KIT.hop(D, t, T.who[i], .12) + KIT.hop(D, t, T.cta + .1 + (i === 3 ? 2.0 : i * .12), .12) + (i < 4 ? KIT.hop(D, t, .05 + i * .1, .06) : 0), step = go > .01 && go < .99 ? .025 * Math.abs(Math.sin(go * 20 + i)) : 0;
      KIT.idle(D, p, t, i, go > .02 ? 0 : -X[i] * .25); p.g.scale.set(p.s, p.s * (1 + .008 * Math.sin(t * 2.3 + i * 1.7)), p.s); p.g.position.set(x, hop + step, z);
      const tn = i === 0 || i === 2 || i === 3 ? D.part(t, (i === 3 || (i === 0 && t > 10) ? T.two : T.most + .5) - .1, (i === 3 || (i === 0 && t > 10) ? T.two : T.most + .5) + .3) - D.part(t, (i === 3 || (i === 0 && t > 10) ? T.how + .3 : T.never + .8) - .1, (i === 3 || (i === 0 && t > 10) ? T.how + .3 : T.never + .8) + .3) : 0; p.g.rotation.y = Math.PI * tn * (i ? 1 : -1);
      const pop = D.part(t, T.who[i], T.who[i] + .3, 'out'), pu = i === 3 ? .16 * Math.max(0, Math.sin((t - T.two) * 6)) * (t > T.two && t < T.how ? 1 : 0) : 0; p.bd.visible = pop > .01; p.bd.scale.setScalar(Math.max(.01, pop * (1 + pu))); p.bd.position.set(x, 1.34 * (i === 3 ? 1.04 : 1) + hop * .6 + .012 * Math.sin(t * 2 + i), z + .05); });
    const v = Math.max(0, a, b), l = m['light.torch']; k.tr.position.set(0, .28 * v + .02 * Math.abs(Math.sin(v * 20)), .1 + (-.42 - .1) * v); k.tr.rotation.z = m.flick * .12;
    k.fl.forEach((f, i) => { const n = D.wander(t * 5, 10 + i); f.scale.set(1 + .1 * n, (.8 + .35 * l) * (1 + .16 * D.wander(t * 7, 20 + i)), 1 + .1 * n); f.rotation.z = .1 * D.wander(t * 4, 30 + i); }); k.pl2.intensity = (3.4 + .5 * D.wander(t * 8, 3)) * l;
    k.eyes.forEach((e, i) => { const c = (t * .5 + i * .37) % 1; e.scale.y = c < .06 ? .1 : 1; e.visible = t > .4 + i * .5; });
    k.sn.position.x = -1.7 + 1.25 * m['snail.go']; k.sn.scale.x = 1 + .06 * Math.sin(t * 7); k.pl.rotation.z = .012 * Math.sin(t * 1.3); KIT.drawSign(D, t, m, T);
  },
});
