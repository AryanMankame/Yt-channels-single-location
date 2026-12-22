const RUN = .29, RISE = .23, X0 = -1.02;
const pos = k => k === 0 ? [X0 - .34, 0] : [X0 + (k - 1) * RUN + .03, k * RISE];
// hops: [start, end, from, to]
const HOPS = [[5.75,6.35,0,1],[7.2,7.95,1,3],[8.15,8.65,3,0],
  [12.3,12.75,0,1],[12.85,13.4,1,3],[13.45,13.68,3,0],[13.75,14.25,0,2],[14.35,14.8,2,3],[15.9,16.3,3,0]];
const PATHS = [['#ffffff',[0,1,2,3],17.45,.2],['#5ad1ff',[0,1,3],17.75,.6],['#ff7ab0',[0,2,3],18.05,1.0]];
film({
  title: 'Staircase', seconds: 30.1, stage: '3d', size: [1080, 1920],
  look: { light: 'window', floor: '#1b2238', backdrop: '#141b30', accent: '#ffc24a', edge: .55 },
  lens: { blur: .2, bloom: .4, exposure: 1.2 },
  focus: [{ t: 0, on: 'hero' }],
  moves: {
    'boy.lean': [{ t: 0, v: 0 }, { t: 26.6, v: 0 }, { t: 27.6, v: .16, pull: .14, sound: 'whoosh', db: -8 }],
    'heart.pop': [{ t: 0, v: 0 }, { t: 28.3, v: 0 }, { t: 29.0, v: 1, pull: .12, ease: 'launch', sound: 'pop' }],
  },
  follows: { parcel: { of: 'boy.lean', swing: 2, damp: .2, gain: 2 } },
  light: {
    key: [{ t: 0, v: 1 }, { t: 2.7, v: 1 }, { t: 5.5, v: 1.2, ease: 'soft' }, { t: 22, v: 1.2 }, { t: 23, v: .85, ease: 'soft' }, { t: 27, v: .85 }, { t: 28, v: 1.3, ease: 'soft' }],
  },
  camera: [
    { t: 0, look: [-.62, .8, 0], from: [-.2, .2, 1], wide: 2.3 },
    { t: 2.7, look: [-.55, .85, 0], from: [-.18, .2, 1], wide: 2.45 },
    { t: 5.4, look: [-.13, 1.1, 0], from: [-.08, .17, 1], wide: 3.2 },
    { t: 11.4, look: [-.13, 1.1, 0], from: [-.04, .17, 1], wide: 3.14 },
    { t: 13, look: [-.72, .75, 0], from: [-.1, .2, 1], wide: 2.1 },
    { t: 18.5, look: [-.72, .8, 0], from: [0, .2, 1], wide: 2.1 },
    { t: 20.2, look: [-.13, 1.2, 0], from: [.04, .15, 1], wide: 3.2 },
    { t: 27, look: [-.13, 1.22, 0], from: [-.04, .15, 1], wide: 3.12 },
    { t: 30.1, look: [-.15, 1.15, 0], from: [-.08, .16, 1], wide: 3.1 },
  ],
  sound: { bed: { s: 'bright', db: -8 }, hush: [[26.6, 27.2]], cues: [
    ...[0,1,2,3,4,5,6,7].map(i => ({ t: 3.2 + i * .24, s: 'tick', pitch: .9 + i * .06, for: 'step number lights' })),
    ...HOPS.map(h => ({ t: h[1], s: 'tap', for: 'landing' })),
    { t: 9.0, s: 'chime', db: -6, for: 'flag glows' },
    ...PATHS.map((p, i) => ({ t: p[2], s: 'click', pitch: 1 + i * .15, for: 'path draws' })),
    { t: 22.0, s: 'riser', db: -10, for: 'into count' },
    ...[0,1,2,3,4].map(i => ({ t: 22.1 + i, s: 'knock', pitch: 1.2, for: 'countdown' })),
    { t: 27.15, s: 'hit', db: -6, for: 'comment ask' }, { t: 28.5, s: 'chime', for: 'heart' },
  ] },
  words: [
    { t: -.6, out: 2.6, text: 'ONLY SHARP MINDS\n*COUNT THIS RIGHT*', y: .12, size: 84 },
    { t: 2.75, out: 5.55, text: 'A delivery boy.\n*8 steps.*', y: .12, size: 84 },
    { t: 5.7, out: 8.6, text: 'Climb *1 step*\nor jump *2*', y: .12, size: 84 },
    { t: 8.75, out: 11.35, text: 'HOW MANY WAYS\n*TO THE TOP?*', y: .12, size: 88 },
    { t: 11.45, out: 13.55, text: 'Careful...\n*1 then 2*', y: .12, size: 88 },
    { t: 13.65, out: 16.2, text: '*2 then 1*\nis a different way', y: .12, size: 84 },
    { t: 16.3, out: 18.7, text: '3 steps = *3 ways*\n1+1+1   1+2   2+1', y: .12, size: 76 },
    { t: 18.75, out: 20.4, text: 'But with\n*8 STEPS?*', y: .12, size: 100 },
    { t: 20.45, out: 27.1, text: "DON'T GUESS.\n*COUNT.*", y: .10, size: 92 },
    { t: 27.2, text: 'COMMENT\n*YOUR ANSWER*', y: .11, size: 100 },
    { t: 28.1, text: "I'll like every\n*correct one*", y: .72, size: 80 },
  ],
  setup(D) {
    const T = D.THREE;
    D.floor('#1b2238', { y: 0 });
    const tex = (txt, color) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.font = '900 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(txt, 64, 68);
      const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return x; };
    D.nums = []; D.tops = [];
    for (let i = 0; i < 8; i++) {
      const h = (i + 1) * RISE, x = X0 + i * RUN;
      D.add(D.box(RUN - .012, h - .03, .9, .02), D.mat('#8a5a3c', { rough: .7 }), [x, (h - .03) / 2, 0]);
      D.tops.push(D.add(D.box(RUN + .005, .045, .96, .016), D.mat('#e0a86a', { rough: .45, clearcoat: .3 }), [x, h - .022, 0]));
      const n = new T.Mesh(new T.PlaneGeometry(.17, .17), new T.MeshBasicMaterial({ map: tex(String(i + 1), '#fff3da'), transparent: true }));
      n.position.set(x, h - .15, .456); D.scene.add(n); D.nums.push(n);
    }
    D.pole = D.add(new T.CylinderGeometry(.014, .014, .6, 10), D.mat('#cfd6e6', { metal: .8, rough: .3 }), [X0 + 7 * RUN + .08, 8 * RISE + .3, -.2]);
    D.flagM = D.glow('#ffc24a', .8);
    D.flag = D.add(D.plate([[0, 0], [.3, -.09], [0, -.2]], .015, .005), D.flagM, [X0 + 7 * RUN + .09, 8 * RISE + .6, -.2]);
    // boy, facing right
    const b = D.boy = D.group([0, 0, .18]); b.scale.setScalar(1.25); const inner = D.inner = D.group([0, 0, 0], b);
    const skin = D.mat('#d99a6c', { rough: .6 }), shirt = D.mat('#e8503a', { rough: .6 }), pants = D.mat('#3f68b5', { rough: .7 }), dark = D.mat('#22242c');
    D.legs = [-.06, .06].map(z => { const g = D.group([0, .24, z], inner); D.add(new T.CapsuleGeometry(.038, .15, 6, 12), pants, [0, -.11, 0], g);
      D.add(D.box(.13, .05, .08, .02), dark, [.025, -.215, 0], g); return g; });
    D.add(new T.CapsuleGeometry(.095, .14, 8, 16), shirt, [0, .36, 0], inner);
    const pk = D.parcel = D.group([-.15, .38, 0], inner);
    D.add(D.box(.14, .17, .19, .02), D.mat('#b98a55', { rough: .8 }), [0, 0, 0], pk);
    D.add(D.box(.145, .025, .195, .006), D.mat('#7a5530'), [0, 0, 0], pk);
    D.arms = [-.13, .13].map(z => { const g = D.group([0, .43, z], inner); D.add(new T.CapsuleGeometry(.028, .13, 6, 10), shirt, [0, -.08, 0], g);
      D.add(new T.SphereGeometry(.033, 12, 12), skin, [0, -.18, 0], g); return g; });
    D.add(new T.SphereGeometry(.105, 24, 20), skin, [0, .6, 0], inner);
    D.add(new T.SphereGeometry(.11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.1), shirt, [0, .625, 0], inner);
    D.add(D.box(.11, .018, .12, .008), shirt, [.11, .635, 0], inner);
    [-.038, .045].forEach(z => D.add(new T.SphereGeometry(.012, 8, 8), dark, [.098, .6, z], inner));
    D.shadowB = D.contact(b, .16);
    D.paths = PATHS.map(([c, ks, t0, off]) => { const pts = [];
      for (let s = 0; s < ks.length - 1; s++) { const a = pos(ks[s]), e = pos(ks[s + 1]);
        for (let j = 0; j <= 16; j++) { const u = j / 16; pts.push(new T.Vector3(a[0] + (e[0] - a[0]) * u, a[1] + (e[1] - a[1]) * u + Math.sin(Math.PI * u) * (.16 + .08 * (ks[s+1]-ks[s])) + .05 + (off - .34) * .7, .5)); } }
      const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), 120, .017, 8), D.glow(c, 1)); D.scene.add(m);
      const tip = D.add(new T.SphereGeometry(.035, 16, 12), D.glow(c, 1.2), [pts.at(-1).x, pts.at(-1).y, .5]); return { m, t0, tip }; });
    // countdown ring
    D.ring = D.group([-.5, 2.02, .2]);
    D.segs = Array.from({ length: 40 }, (_, i) => { const a = Math.PI / 2 - i / 40 * Math.PI * 2;
      const s = D.add(D.box(.028, .09, .03, .008), D.glow('#ffc24a', 1), [Math.cos(a) * .34, Math.sin(a) * .34, 0], D.ring); s.rotation.z = a - Math.PI / 2; return s; });
    D.digits = [5,4,3,2,1].map(n => { const m = new T.Mesh(new T.PlaneGeometry(.46, .46), new T.MeshBasicMaterial({ map: tex(String(n), '#ffffff'), transparent: true })); D.ring.add(m); return m; });
    const hs = new T.Shape(); hs.moveTo(0, -.22); hs.bezierCurveTo(-.34, .02, -.26, .28, 0, .12); hs.bezierCurveTo(.26, .28, .34, .02, 0, -.22);
    D.heart = D.add(D.plate(hs, .07, .025), D.mat('#ff3b5c', { rough: .3, clearcoat: 1, glow: .25 }), [-.5, 2.0, .2]);
    D.dust(120, [4, 3.4, 1.6], [0, 1.7, -.3], '#ffd9a0', .5);
    const hb = new T.Mesh(new T.BoxGeometry(2.6, 1.9, .9), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(-.18, .95, 0); D.scene.add(hb); D.mark('hero', hb);
  },
  draw(t, m, D) {
    let x = pos(0)[0], y = 0, air = 0, squash = 0;
    for (const [a, b, f, to] of HOPS) {
      if (t < a - .14) break;
      if (t < a) { const p = pos(f); x = p[0]; y = p[1]; squash = Math.sin((t - a + .14) / .14 * Math.PI / 2); }
      else if (t < b) { const u = (t - a) / (b - a), e = u * u * (3 - 2 * u), p = pos(f), q = pos(to);
        x = p[0] + (q[0] - p[0]) * e; y = p[1] + (q[1] - p[1]) * e + Math.sin(Math.PI * u) * .24; air = Math.sin(Math.PI * u); squash = 0; }
      else { const q = pos(to); x = q[0]; y = q[1]; air = 0; squash = t < b + .2 ? Math.sin((t - b) / .2 * Math.PI) * .8 : 0; }
    }
    const idle = Math.sin(t * 2.6) * .008;
    D.boy.position.set(x, y, .18);
    D.inner.scale.set(1 + squash * .06, 1 - squash * .12 + idle, 1 + squash * .06);
    D.inner.rotation.z = -m['boy.lean']; D.parcel.rotation.z = m.parcel;
    D.inner.rotation.y = -.35 - .5 * D.part(t, 26.9, 27.6, 'io');
    D.legs.forEach((l, i) => l.rotation.z = air * (i ? .7 : -.4));
    D.arms.forEach((a, i) => a.rotation.z = air * (i ? 2.0 : 1.6) + Math.sin(t * 2.6 + i) * .06);
    D.nums.forEach((n, i) => { const on = D.part(t, 3.2 + i * .24, 3.5 + i * .24, 'out'); const re = Math.sin(Math.PI * D.part(t, 19 + i * .1, 19.5 + i * .1));
      n.material.opacity = .25 + .75 * on; n.scale.setScalar(1 + .5 * re + .25 * Math.sin(Math.PI * on)); });
    D.flag.rotation.y = Math.sin(t * 3.4) * .35; D.flagM.power(.6 + 1.2 * Math.sin(Math.PI * D.part(t, 8.8, 10.6)));
    const fade = 1 - D.part(t, 18.6, 19.0, 'io');
    D.paths.forEach(p => { const u = D.part(t, p.t0, p.t0 + .55, 'io') * fade; const n = p.m.geometry.index.count;
      p.m.visible = u > 0; p.m.geometry.setDrawRange(0, Math.floor(n / 48 * u) * 48); p.tip.visible = u > .98; });
    D.ring.visible = t >= 22 && t < 27.1;
    const c = Math.max(0, Math.min(4.999, t - 22.1)), k = Math.floor(c);
    D.segs.forEach((s, i) => s.visible = i / 40 >= (t - 22.1) / 5);
    D.digits.forEach((d, i) => { d.visible = i === k; d.scale.setScalar(1 + .35 * Math.max(0, 1 - (c - k) * 4)); });
    const h = Math.max(0, m['heart.pop']);
    D.heart.visible = h > 0; D.heart.scale.setScalar(h * (1 + .07 * Math.sin((t - 29) * 8)));
  },
});
