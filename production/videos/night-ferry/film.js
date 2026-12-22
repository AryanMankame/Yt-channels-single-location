// phrase times in seconds, measured from the voiceover (4 s countdown inserted at 21.5)
const T = { easy: 0, isnt: 1.44, courier: 2.46, cat: 4.0, fish: 4.86, parrot: 5.62, melon: 6.39, boat: 7.5, one: 8.89, alone: 10.18, eats: 11.2, orp: 12.73,
  trip: 13.9, back: 15.36, few: 16.79, no: 19.7, seven: 20.39, count: 21.45, comment: 25.79, like: 26.87, cta: 28.75, drive: 30.7, end: 32.5 };
const HOME = { fish: [-1.02, 1.6], cat: [-.36, 1.68], parrot: [.34, 1.6], melon: [.98, 1.66] }, BANK = .14;
film({
  title: 'Night Ferry', seconds: T.end, stage: '3d', size: [1080, 1920],
  look: { light: 'pool', floor: '#123256', backdrop: '#0c1634', accent: '#ffc24a', edge: .6, key: '#ffe2b8', fill: '#6f94e0', fillP: .9 },
  lens: { blur: .12, bloom: .45, exposure: 1.35 },
  moves: {
    'boat.z': [{ t: 0, v: .62 }, { t: T.one, v: .62 }, { t: T.one + 1.2, v: .1, pull: .1, sound: 'slide' }, { t: T.trip, v: .1 },
      { t: T.trip + .95, v: -.92, ease: 'io', sound: 'splash', db: -5 }, { t: T.back, v: -.92 }, { t: T.back + 1.25, v: .62, pull: .08, sound: 'splash', db: -5 }],
    'melon.in': [{ t: 0, v: 0 }, { t: T.boat + .35, v: 0 }, { t: T.boat + 1.05, v: 1, sound: 'knock' }, { t: T.few, v: 1 }, { t: T.few + .7, v: 0, sound: 'thud', db: -5 }],
    'cat.lunge': [{ t: 0, v: 0 }, { t: T.eats - .1, v: 0 }, { t: T.eats + .55, v: -1, ease: 'io', pull: .15, sound: 'whoosh' }, { t: T.orp - .1, v: -1 },
      { t: T.orp + .6, v: 1, ease: 'io', pull: .1, sound: 'whoosh' }, { t: T.trip, v: 1 }, { t: T.trip + .6, v: 0, quiet: 'walks home under the boat' }],
    'cat.drive': [{ t: 0, v: 0 }, { t: T.drive - .1, v: 0 }, { t: T.drive + .7, v: 1, pull: .1, ease: 'io', sound: 'knock' }],
    'heart.pop': [{ t: 0, v: 0 }, { t: T.like - .1, v: 0 }, { t: T.like + .5, v: 1, pull: .12, sound: 'pop' }, { t: T.cta + 1.2, v: 1 }, { t: T.cta + 1.7, v: 0, quiet: 'heart leaves' }],
  },
  follows: { sway: { of: 'boat.z', swing: .9, damp: .15, gain: .35 }, tail: { of: 'cat.lunge', swing: 1.8, damp: .2, gain: .5 } },
  light: { window: [{ t: 0, v: .8 }, { t: T.few, v: .8 }, { t: T.few + .8, v: 2.4, ease: 'soft', sound: 'chime', db: -6 }, { t: T.no, v: 2.4 }, { t: T.no + .8, v: 1, ease: 'soft' }],
    key: [{ t: 0, v: 1 }, { t: T.alone, v: 1 }, { t: T.eats, v: 1.3, ease: 'soft' }, { t: T.trip + 1, v: 1, ease: 'soft' }] },
  focus: [{ t: 0, on: 'items' }],
  camera: [
    { t: 0, look: [0, .95, .75], from: [0, .5, 1], wide: 2.75 },
    { t: T.courier, look: [0, .95, .65], from: [0, .5, 1], wide: 2.75 },
    { t: T.boat, look: [0, .95, .5], from: [.06, .5, 1], wide: 2.85 },
    { t: T.one + 1, look: [0, .95, .3], from: [.08, .52, 1], wide: 2.95 },
    { t: T.eats, look: [-.1, .95, .75], from: [.04, .5, 1], wide: 2.65 },
    { t: T.trip - .3, look: [0, .95, .7], from: [0, .5, 1], wide: 2.7 },
    { t: T.trip + 1, look: [0, .72, -.45], from: [-.05, .58, 1], wide: 3.15 },
    { t: T.count, look: [0, .72, -.4], from: [0, .58, 1], wide: 3.15 },
    { t: T.end, look: [0, .72, -.2], from: [0, .55, 1], wide: 3.0 },
  ],
  sound: { bed: { s: 'night', db: -6 }, hush: [[T.seven - .35, T.seven]], cues: [
    ...['cat', 'fish', 'parrot', 'melon'].map((k, i) => ({ t: T[k] + .3, s: 'tap', pitch: .9 + i * .1, for: k + ' hops' })),
    { t: T.eats + .5, s: 'thud', for: 'fish is lost' }, { t: T.orp + .55, s: 'thud', for: 'parrot is lost' },
    { t: T.seven + .25, s: 'hit', db: -4, for: 'seven struck out' },
    ...[0, 1, 2, 3].map(i => ({ t: T.count + .1 + i, s: 'knock', pitch: 1.2, for: 'countdown' })),
    { t: T.comment + .1, s: 'hit', db: -7, for: 'comment ask' }] },
  words: [
    { t: -.6, out: T.isnt - .1, text: 'THIS LOOKS\n*EASY*', y: .1, size: 104 },
    { t: T.isnt - .05, out: T.courier - .1, text: 'IT *ISN\'T.*', y: .115, size: 120 },
    { t: T.courier, out: T.boat - .1, text: 'Get all *4*\nacross the river', y: .1, size: 84 },
    { t: T.boat, out: T.alone - .15, text: 'Boat holds him\n+ *1 item*', y: .1, size: 84 },
    { t: T.alone - .05, out: T.trip - .15, text: 'Left alone, the cat eats\nthe *fish* or the *parrot*', y: .1, size: 74 },
    { t: T.trip - .05, out: T.back - .05, text: 'Going over\n= *1 trip*', y: .1, size: 88 },
    { t: T.back, out: T.few - .1, text: 'Coming back\n= *another trip*', y: .1, size: 84 },
    { t: T.few, out: T.no - .1, text: 'FEWEST TRIPS\n*TO MOVE ALL 4?*', y: .1, size: 88 },
    { t: T.no, out: T.count - .1, text: "AND NO,\n*IT'S NOT 7*", y: .1, size: 96 },
    { t: T.count, out: T.comment - .1, text: 'WORK IT OUT', y: .125, size: 92 },
    { t: T.comment, out: T.like - .1, text: 'COMMENT\n*YOUR NUMBER*', y: .1, size: 100 },
    { t: T.like, out: T.cta - .1, text: 'COMMENT *YOUR NUMBER*\nI\'ll like every correct one', y: .105, size: 76 },
    { t: T.cta, text: 'LIKE + FOLLOW + *SHARE*\nNext: *who stole the gold?*', y: .105, size: 72 },
  ],
  setup(D) {
    const H = D.THREE, S = (r, m, p, par, sc) => { const o = D.add(new H.SphereGeometry(r, 28, 20), m, p, par); if (sc) o.scale.set(...sc); return o; };
    D.floor('#123256', { y: 0, rough: .62 });
    // banks
    const grass = D.mat('#3f6b46', { rough: .95 }), dirt = D.mat('#5b4632', { rough: .95 });
    D.add(D.box(9, .2, 3.2, .08), dirt, [0, .02, 2.72]); D.add(D.box(9, .06, 3.16, .03), grass, [0, BANK - .03, 2.76]);
    D.add(D.box(9, .2, 3.2, .08), dirt, [0, .02, -2.95]); D.add(D.box(9, .06, 3.16, .03), grass, [0, BANK - .03, -2.99]);
    for (let i = 0; i < 46; i++) { const far = i % 2, x = (D.rnd(i) - .5) * 4.4, z = far ? -1.5 - D.rnd(i + 90) * .9 : 2.15 + D.rnd(i + 50) * 1.1;
      if (far && Math.abs(x) < .75) continue; const g = D.add(new H.ConeGeometry(.022, .1 + D.rnd(i + 7) * .1, 5), D.mat(i % 3 ? '#4f8454' : '#35603f'), [x, BANK + .05, z]); g.rotation.z = (D.rnd(i + 3) - .5) * .5; }
    for (let i = 0; i < 11; i++) S(.06 + D.rnd(i + 20) * .07, D.mat('#6d7487', { rough: .9 }), [(D.rnd(i + 31) - .5) * 4.2, .05, i % 2 ? 1.1 : -1.34], undefined, [1.3, .7, 1]);
    // jetties
    const plank = D.mat('#a87a4c', { rough: .7 });
    for (let i = 0; i < 5; i++) { D.add(D.box(.5, .035, .085, .01), plank, [0, BANK + .02, 1.02 + i * .095]); D.add(D.box(.5, .035, .085, .01), plank, [0, BANK + .02, -1.33 - i * .095]); }
    [[-.25, 1], [.25, 1], [-.25, -1.32], [.25, -1.32]].forEach(([x, z]) => D.add(new H.CylinderGeometry(.03, .034, .34, 10), dirt, [x, .12, z]));
    // river glints
    D.glints = Array.from({ length: 34 }, (_, i) => { const m = new H.Mesh(D.box(.16 + D.rnd(i) * .3, .004, .012, .002), new H.MeshBasicMaterial({ color: '#7fb0ee', transparent: true })); D.scene.add(m); return m; });
    // cottage
    const c = D.group([0, BANK, -2.45]);
    D.add(D.box(.95, .55, .6, .03), D.mat('#d9c4a0', { rough: .85 }), [0, .27, 0], c);
    const roof = D.add(D.plate([[-.62, 0], [.62, 0], [0, .46]], .78, .02), D.mat('#8e3f33', { rough: .8 }), [0, .53, -.39], c);
    D.add(D.box(.13, .32, .13, .015), D.mat('#7d5b4b'), [.3, .87, -.05], c);
    D.win = D.glow('#ffb84a', 1);
    [-.29, .29].forEach(x => { D.add(D.box(.21, .21, .02, .01), D.win, [x, .3, .305], c); D.add(D.box(.23, .018, .03, .004), plank, [x, .3, .312], c); D.add(D.box(.018, .23, .03, .004), plank, [x, .3, .312], c); });
    D.add(D.box(.19, .34, .03, .015), D.mat('#5a3723'), [0, .18, .305], c); S(.013, D.mat('#e8c46a', { metal: .8 }), [.06, .18, .33], c);
    D.lampL = new H.PointLight('#ffb050', 0, 0, 1.2); D.lampL.position.set(0, .6, -1.85); D.scene.add(D.lampL);
    [[-1.35, -2.4, 1], [1.3, -2.6, 1.15], [1.9, -2.2, .85], [-2, -2.8, 1.1]].forEach(([x, z, s]) => { const t = D.group([x, BANK, z]); t.scale.setScalar(s);
      D.add(new H.CylinderGeometry(.045, .06, .25, 8), dirt, [0, .12, 0], t); [0, 1, 2].forEach(i => D.add(new H.ConeGeometry(.33 - i * .08, .42, 12), D.mat('#2f6148', { rough: .95 }), [0, .38 + i * .24, 0], t)); });
    // boat: hull, rim, seats, lantern
    const b = D.boat = D.group([0, .04, .62]), wood = D.mat('#9c5f34', { rough: .55, clearcoat: .3 }), rimM = D.mat('#e0b070', { rough: .5 });
    const hull = new H.Shape(); hull.moveTo(0, -.52); hull.bezierCurveTo(.36, -.3, .34, .3, .2, .46); hull.lineTo(-.2, .46); hull.bezierCurveTo(-.34, .3, -.36, -.3, 0, -.52);
    const hm = D.add(D.plate(hull, .1, .02), wood, [0, .0, 0], b); hm.rotation.x = Math.PI / 2; hm.position.y = .12;
    const edge = hull.getPoints(24).map(p => [p.x, .15, p.y]); edge.push(edge[0]); D.add(D.tube(edge, .026), rimM, [0, 0, 0], b);
    [-.16, .2].forEach(z => D.add(D.box(.44, .025, .1, .01), rimM, [0, .15, z], b));
    D.add(new H.CylinderGeometry(.012, .012, .34, 8), dirt, [0, .3, -.44], b); D.add(D.box(.07, .09, .07, .012), D.glow('#ffd27a', .9), [0, .49, -.44], b);
    D.wake = [0, 1].map(i => { const m = new H.Mesh(new H.TorusGeometry(.42 + i * .16, .008, 6, 48), new H.MeshBasicMaterial({ color: '#a9ccf5', transparent: true })); m.rotation.x = Math.PI / 2; m.scale.y = 1.35; D.scene.add(m); return m; });
    // courier (seated at the stern side, facing the viewer's left a little)
    const man = D.man = D.group([-.02, .15, -.16], b), skin = D.mat('#d99a6c', { rough: .6 }), red = D.mat('#e8503a', { rough: .6 }), navy = D.mat('#3f68b5'), dark = D.mat('#1d1f28');
    D.add(new H.CapsuleGeometry(.1, .16, 8, 16), red, [0, .17, 0], man); S(.105, skin, [0, .41, 0], man);
    D.add(new H.SphereGeometry(.111, 24, 12, 0, 6.283, 0, 1.5), red, [0, .43, 0], man); D.add(D.box(.13, .018, .11, .008), red, [0, .44, .11], man);
    [-.038, .038].forEach(x => { S(.013, dark, [x, .405, .099], man); D.add(new H.CapsuleGeometry(.04, .1, 6, 10), navy, [x * 1.5, .04, .07], man).rotation.x = 1.3; });
    D.arms = [-1, 1].map(s => { const g = D.group([s * .115, .27, 0], man); const a = D.add(new H.CapsuleGeometry(.028, .15, 6, 10), red, [s * .03, -.08, .03], g); a.rotation.z = s * .3; S(.032, skin, [s * .055, -.17, .04], g); return g; });
    D.oar = D.group([.2, .2, 0], man); const o1 = D.add(new H.CylinderGeometry(.012, .012, .75, 8), rimM, [.14, -.05, .02], D.oar); o1.rotation.z = .9; const o2 = D.add(D.box(.09, .18, .015, .007), rimM, [.44, -.29, .02], D.oar); o2.rotation.z = .9;
    // cat
    const cat = D.cat = D.group([0, 0, 0]), fur = D.mat('#f0a04a', { rough: .8, sheen: .5 }), cream = D.mat('#ffe6c2', { rough: .8 });
    D.add(D.lathe([[0, 0], [.15, .015], [.165, .1], [.13, .22], [.085, .31], [0, .34]]), fur, [0, 0, 0], cat); S(.08, cream, [0, .15, .085], cat, [.8, 1.25, .6]);
    const ch = D.catHead = D.group([0, .39, .03], cat); S(.125, fur, [0, 0, 0], ch, [1.1, .92, .95]); S(.05, cream, [0, -.035, .095], ch, [1.2, .75, .7]);
    [-1, 1].forEach(s => { const e = D.add(new H.ConeGeometry(.05, .1, 4), fur, [s * .075, .12, 0], ch); e.rotation.z = -s * .25; const e2 = D.add(new H.ConeGeometry(.026, .06, 4), D.mat('#f49a9a'), [s * .073, .115, .022], ch); e2.rotation.z = -s * .25;
      S(.024, D.glow('#c8f06a', .9), [s * .05, .022, .105], ch); S(.011, dark, [s * .05, .022, .126], ch, [.6, 1.5, .5]); S(.04, cream, [s * .06, .025, .13], cat, [1, .7, 1.3]);
      [0, 1].forEach(k => { const w = D.add(new H.CylinderGeometry(.0025, .0025, .13, 4), cream, [s * .13, -.035 - k * .02, .1], ch); w.rotation.z = 1.57 + s * (.12 - k * .2); }); });
    S(.013, D.mat('#e06a6a'), [0, -.012, .134], ch);
    [.14, .2, .26].forEach((y, i) => { const st = D.add(new H.TorusGeometry([.158, .139, .113][i], .009, 6, 20, 2.2), D.mat('#c86f22'), [0, y, 0], cat); st.rotation.set(Math.PI / 2, 0, 2.0 + Math.PI / 2 - .9); });
    D.tailG = D.group([.1, .05, -.06], cat); D.add(D.tube([[0, 0, 0], [.12, .01, -.02], [.19, .1, -.02], [.17, .22, -.01], [.21, .29, 0]], .026), fur, [0, 0, 0], D.tailG); S(.03, cream, [.21, .29, 0], D.tailG);
    // fish bowl
    const f = D.fish = D.group([0, 0, 0]); D.add(new H.CylinderGeometry(.13, .14, .03, 24), wood, [0, .015, 0], f);
    const glass = new H.MeshPhysicalMaterial({ color: '#cfe8ff', transparent: true, opacity: .13, roughness: .12, clearcoat: 1, depthWrite: false });
    const bowl = D.add(new H.SphereGeometry(.2, 32, 24, 0, 6.283, .75, 2.4), glass, [0, .21, 0], f); bowl.castShadow = false;
    const wat = D.add(new H.SphereGeometry(.184, 32, 20, 0, 6.283, 1.15, 2), new H.MeshPhysicalMaterial({ color: '#4fb2ee', transparent: true, opacity: .3, roughness: .3, depthWrite: false }), [0, .21, 0], f); wat.castShadow = false;
    const lip = D.add(new H.TorusGeometry(.137, .012, 8, 32), D.mat('#dff0ff', { rough: .1 }), [0, .356, 0], f); lip.rotation.x = Math.PI / 2;
    D.swim = D.group([0, .2, 0], f); const org = D.mat('#ff7a2a', { rough: .4, glow: .3 }); S(.082, org, [0, 0, 0], D.swim, [1.25, .85, .6]);
    D.fin = D.group([-.08, 0, 0], D.swim); D.add(D.plate([[0, 0], [-.075, .055], [-.055, 0], [-.075, -.055]], .012, .004), org, [0, 0, -.006], D.fin); S(.014, D.mat('#fff'), [.055, .014, .036], D.swim); S(.008, dark, [.06, .014, .046], D.swim);
    // parrot
    const p = D.parrot = D.group([0, 0, 0]); D.add(new H.CylinderGeometry(.11, .13, .03, 20), wood, [0, .015, 0], p); D.add(new H.CylinderGeometry(.016, .016, .2, 8), wood, [0, .12, 0], p);
    const bar = D.add(new H.CylinderGeometry(.016, .016, .3, 8), rimM, [0, .22, 0], p); bar.rotation.z = Math.PI / 2;
    const pb = D.pbody = D.group([0, .22, 0], p), grn = D.mat('#2fb45c', { rough: .6 }), blue = D.mat('#2f7fe0', { rough: .6 }), yel = D.mat('#ffd34a', { rough: .5 });
    S(.095, grn, [0, .11, 0], pb, [1, 1.35, .95]); S(.06, yel, [0, .09, .055], pb, [.85, 1.3, .7]); S(.08, D.mat('#e8443a', { rough: .6 }), [0, .275, .01], pb);
    const bk = D.add(new H.ConeGeometry(.032, .075, 10), yel, [0, .262, .095], pb); bk.rotation.x = 2.1; const cr = D.add(new H.ConeGeometry(.022, .09, 6), yel, [0, .37, -.02], pb); cr.rotation.x = -.5;
    [-1, 1].forEach(s => { S(.022, D.mat('#fff'), [s * .04, .29, .066], pb); S(.011, dark, [s * .042, .29, .086], pb); });
    D.wings = [-1, 1].map(s => { const g = D.group([s * .085, .17, 0], pb); S(.06, blue, [s * .012, -.07, -.01], g, [.4, 1.5, .9]); return g; }); const tl = D.add(D.box(.055, .2, .02, .009), blue, [0, -.06, -.06], pb); tl.rotation.x = .25;
    // melon
    const me = D.melon = D.group([0, 0, 0]); S(.18, D.mat('#3f9a45', { rough: .4, clearcoat: .5 }), [0, .165, 0], me, [1.08, .95, 1]);
    for (let i = 0; i < 9; i++) { const st = D.add(new H.TorusGeometry(.18, .011, 6, 30, Math.PI), D.mat('#1c5a2c', { rough: .5 }), [0, .165, 0], me); st.scale.set(1.08, .955, 1); st.rotation.set(0, i / 9 * 6.283, -Math.PI / 2, 'YXZ'); }
    D.add(D.tube([[0, .33, 0], [.01, .37, 0], [.04, .39, 0]], .012), dirt, [0, 0, 0], me);
    [[cat, .19], [f, .19], [p, .17], [me, .2]].forEach(([o, r]) => D.contact(o, r));
    // sign group: digits, ring, heart, crosses
    const tex = (s, col) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.font = '900 200px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 128, 140); const x = new H.CanvasTexture(c); x.colorSpace = H.SRGBColorSpace; return x; };
    const dig = (s, col, w, par) => { const m = new H.Mesh(new H.PlaneGeometry(w, w), new H.MeshBasicMaterial({ map: tex(s, col), transparent: true, depthTest: false })); m.renderOrder = 5; par.add(m); return m; };
    D.sign = D.group([0, .62, -.35]); D.sign.rotation.x = -.5;
    D.seven = dig('7', '#ffffff', .95, D.sign); D.slash = D.add(D.box(.95, .075, .04, .02), D.glow('#ff3b4e', 1.2), [0, .02, .05], D.sign);
    D.digits = [4, 3, 2, 1].map(n => dig(String(n), '#ffffff', .5, D.sign));
    D.segs = Array.from({ length: 40 }, (_, i) => { const a = Math.PI / 2 - i / 40 * 6.283; const s = D.add(D.box(.03, .1, .03, .008), D.glow('#ffc24a', 1), [Math.cos(a) * .38, Math.sin(a) * .38, 0], D.sign); s.rotation.z = a - Math.PI / 2; return s; });
    const hs = new H.Shape(); hs.moveTo(0, -.3); hs.bezierCurveTo(-.46, .02, -.36, .38, 0, .16); hs.bezierCurveTo(.36, .38, .46, .02, 0, -.3);
    D.heart = D.add(D.plate(hs, .08, .03), D.mat('#ff3b5c', { rough: .3, clearcoat: 1, glow: .35 }), [0, 0, 0], D.sign);
    D.cross = ['fish', 'parrot'].map(k => { const g = D.group([HOME[k][0], .5, HOME[k][1] + .15]); g.rotation.x = -.45; [1, -1].forEach(s => { const q = D.add(D.box(.42, .07, .04, .02), D.glow('#ff3b4e', 1.3), [0, 0, 0], g); q.rotation.z = s * .785; }); return g; });
    D.dust(90, [4, 2, 4], [0, 1.1, -.3], '#ffe9a0', .7);
    const hb = new H.Mesh(new H.BoxGeometry(2.5, .6, 1.5), new H.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hb.position.set(0, .35, 1.1); D.scene.add(hb); D.mark('items', hb);
  },
  draw(t, m, D) {
    const hop = (k) => { let y = 0; [T[k], T.few + .8 + ['fish', 'cat', 'parrot', 'melon'].indexOf(k) * .16].forEach(a => { y += Math.sin(Math.PI * D.part(t, a - .02, a + .36, 'out')) * .17; }); return y; };
    const bz = m['boat.z'], roll = m.sway;
    D.boat.position.set(0, .045 + .01 * Math.sin(t * 1.9), bz); D.boat.rotation.set(roll * .25, 0, .025 * Math.sin(t * 1.4));
    const row = Math.sin(t * 6) * (D.part(t, T.one + .1, T.one + .4) - D.part(t, T.one + 1, T.one + 1.3) + D.part(t, T.trip, T.trip + .2) - D.part(t, T.back + 1, T.back + 1.3));
    D.oar.rotation.y = row * .45; D.arms.forEach((a, i) => a.rotation.x = -.35 + row * .35 * (i ? 1 : -.6)); D.man.rotation.y = .1 * Math.sin(t * .9); D.man.scale.y = 1 + .008 * Math.sin(t * 2.4);
    D.wake.forEach((w, i) => { w.position.set(0, .012, bz); w.scale.set(1 + .06 * Math.sin(t * 2 + i), 1.35 + .06 * Math.sin(t * 2 + i), 1); w.material.opacity = .3 - i * .13; });
    D.glints.forEach((g, i) => { const x = (D.rnd(i + 5) * 5 + .16 * t * (1 + D.rnd(i) * .6)) % 5 - 2.5; g.position.set(x, .008, -1.15 + D.rnd(i + 60) * 2.1); g.material.opacity = (.2 + .35 * (.5 + .5 * Math.sin(t * 1.7 + i * 2.1))) * Math.min(1, (2.5 - Math.abs(x)) * 2); });
    // items
    const mi = m['melon.in'], u = Math.max(0, Math.min(1, mi)); D.melon.position.set(HOME.melon[0] * (1 - u), BANK + (.17 - BANK) * u + Math.sin(Math.PI * u) * .5 + hop('melon'), HOME.melon[1] * (1 - u) + (bz + .19) * u); D.melon.rotation.z = Math.sin(Math.PI * u) * .5; D.melon.scale.setScalar(1 - .12 * u);
    const L = m['cat.lunge'], a = Math.abs(L); D.cat.position.set(HOME.cat[0] + L * .33, BANK + hop('cat') + .16 * Math.sin(Math.PI * Math.min(1, a)), HOME.cat[1] + .03 * a); const dv = Math.max(0, m['cat.drive']); if (dv > 0) { D.cat.position.x += (-HOME.cat[0]) * dv; D.cat.position.y += .04 * dv + .42 * Math.sin(Math.PI * Math.min(1, dv)); D.cat.position.z += (bz + .2 - HOME.cat[1]) * dv; } D.cat.scale.setScalar(1 - .12 * dv); D.cat.rotation.z = -L * .22; D.cat.rotation.y = L * .75; D.catHead.rotation.y = .16 * Math.sin(t * .8) * (1 - a); D.tailG.rotation.z = .12 * Math.sin(t * 2.1) + m.tail * .5;
    const sh = (e) => t > e + .3 && t < T.trip + .3 ? Math.sin(t * 34) * .016 * (1 - D.part(t, e + .5, e + 1.2)) : 0;
    D.fish.position.set(HOME.fish[0] + sh(T.eats), BANK + hop('fish'), HOME.fish[1]); D.swim.position.set(.05 * Math.sin(t * 1.3), .2 + .012 * Math.sin(t * 2.2), .02); D.swim.rotation.y = .5 * Math.sin(t * 1.3 + 1.2); D.fin.rotation.y = .5 * Math.sin(t * 8);
    const fl = D.part(t, T.orp, T.orp + .2) - D.part(t, T.trip, T.trip + .4) + Math.sin(Math.PI * D.part(t, T.parrot, T.parrot + .5)); D.parrot.position.set(HOME.parrot[0] + sh(T.orp), BANK + hop('parrot'), HOME.parrot[1]); D.pbody.rotation.y = .2 * Math.sin(t * 1.1); D.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * fl * (.9 + .5 * Math.sin(t * 24)));
    D.cross.forEach((c, i) => { const e = i ? T.orp : T.eats, k = D.part(t, e + .5, e + .7, 'out') - D.part(t, (i ? T.trip : T.orp) - .15, (i ? T.trip : T.orp) + .1); c.visible = k > .01; c.scale.setScalar(Math.max(.01, k)); });
    D.win.power(m['light.window']); D.lampL.intensity = m['light.window'] * 2;
    // sign
    const s7 = D.part(t, T.no + .1, T.no + .45, 'out') - D.part(t, T.count - .3, T.count - .05); D.seven.visible = s7 > .01; D.seven.scale.setScalar(Math.max(.01, s7)); const sl = D.part(t, T.seven + .05, T.seven + .27) * (s7 > .99 || t > T.seven ? s7 : 0); D.slash.visible = sl > .01; D.slash.scale.set(Math.max(.01, sl), 1, 1); D.slash.rotation.z = .7;
    const c = t - T.count - .1, on = c >= 0 && c < 4, k = Math.floor(c); D.digits.forEach((d, i) => { d.visible = on && i === k; d.scale.setScalar(1 + .35 * Math.max(0, 1 - (c - k) * 4)); }); D.segs.forEach((s, i) => s.visible = on && i / 40 >= c / 4);
    const h = Math.max(0, m['heart.pop']); D.heart.visible = h > .01; D.heart.scale.setScalar(Math.max(.01, h * (1 + .06 * Math.sin((t - T.like) * 8))));
  },
});
