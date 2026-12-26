// Shared parts for the puzzle Shorts. build.sh joins this with <video>/scene.js into <video>/film.js.
const KIT = {
  heart: (T) => ({ 'heart.pop': [{ t: 0, v: 0 }, { t: T.like - .1, v: 0 }, { t: T.like + .5, v: 1, pull: .12, sound: 'pop' }, { t: T.cta + .3, v: 1 }, { t: T.cta + .8, v: 0, quiet: 'heart leaves' }] }),
  cues: (T) => [...[0, 1, 2, 3].map(i => ({ t: T.count + .1 + i, s: 'knock', pitch: 1.2, for: 'countdown' })), { t: T.comment + .1, s: 'hit', db: -7, for: 'comment ask' }],
  tag: (n) => ({ t: -.6, text: `PUZZLE ${n}`, y: .058, size: 38 }), // the series label, on screen the whole time
  hit: (D, on, box, pos) => { const H = D.THREE, m = new H.Mesh(new H.BoxGeometry(...box), new H.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.position.set(...pos); D.scene.add(m); D.mark(on, m); }, // invisible focus box
  tail: (T, ask, next, timer = 'WORK IT OUT') => [
    { t: T.count, out: T.comment - .1, text: timer, y: .115, size: 92 },
    { t: T.comment, out: T.like - .1, text: `COMMENT\n*${ask}*`, y: .09, size: 100 },
    { t: T.like, out: T.cta - .1, text: `COMMENT *${ask}*\nI'll like every correct one`, y: .1, size: 72 },
    { t: T.cta, text: `LIKE + FOLLOW + *SHARE*\nNext: *${next}*`, y: .1, size: 72 }],
  tex(H, w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const x = new H.CanvasTexture(c); x.colorSpace = H.SRGBColorSpace; x.anisotropy = 8; return x; },
  card(D, par, w, h, paint, pos, top) { const H = D.THREE; const m = new H.Mesh(new H.PlaneGeometry(w, h), new H.MeshBasicMaterial({ map: KIT.tex(H, 512, Math.round(512 * h / w), paint), transparent: true, depthTest: !top })); if (top) m.renderOrder = 4; m.position.set(...pos); (par || D.scene).add(m); return m; },
  round(g, x, y, w, h, r, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); },
  label(g, s, x, y, px, col) { g.font = `900 ${px}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); },
  sign(D, pos, tilt = -.25, k = 1, wrong) {
    const H = D.THREE, g = D.sign = D.group(pos); g.rotation.x = tilt; g.scale.setScalar(k);
    const dig = (s, w) => KIT.card(D, g, w, w, (c, W) => KIT.label(c, s, W / 2, W * .54, W * .8, '#fff'), [0, 0, .02], true);
    D.digits = [4, 3, 2, 1].map(n => dig(String(n), .5));
    D.segs = Array.from({ length: 40 }, (_, i) => { const a = Math.PI / 2 - i / 40 * 6.283; const s = D.add(D.box(.03, .1, .03, .008), D.glow('#ffc24a', 1), [Math.cos(a) * .38, Math.sin(a) * .38, 0], g); s.rotation.z = a - Math.PI / 2; return s; });
    const hs = new H.Shape(); hs.moveTo(0, -.3); hs.bezierCurveTo(-.46, .02, -.36, .38, 0, .16); hs.bezierCurveTo(.36, .38, .46, .02, 0, -.3);
    D.heart = D.add(D.plate(hs, .08, .03), D.mat('#ff3b5c', { rough: .3, clearcoat: 1, glow: .35 }), [0, 0, 0], g);
    if (wrong) { D.wrong = dig(wrong, .95); D.slash = D.add(D.box(.95, .075, .04, .02), D.glow('#ff3b4e', 1.2), [0, .02, .06], g); D.slash.rotation.z = .7; D.slash.renderOrder = 6; D.slash.material.depthTest = false; D.slash.material.transparent = true; }
  },
  drawSign(D, t, m, T) {
    const c = t - T.count - .1, on = c >= 0 && c < 4, k = Math.floor(c);
    D.digits.forEach((d, i) => { d.visible = on && i === k; d.scale.setScalar(1 + .35 * Math.max(0, 1 - (c - k) * 4)); }); D.segs.forEach((s, i) => s.visible = on && i / 40 >= c / 4);
    const h = Math.max(0, m['heart.pop']); D.heart.visible = h > .01; D.heart.scale.setScalar(Math.max(.01, h * (1 + .06 * Math.sin((t - T.like) * 8))));
    if (D.wrong) { const s = D.part(t, T.wrong, T.wrong + .35, 'out') - D.part(t, T.count - .3, T.count - .05), l = Math.min(s, D.part(t, T.strike, T.strike + .22)); D.wrong.visible = s > .01; D.wrong.scale.setScalar(Math.max(.01, s)); D.slash.visible = l > .01; D.slash.scale.set(Math.max(.01, l), 1, 1); }
  },
  // a simple person about 1 unit tall, feet at 0, facing +z
  person(D, pos, o, par) {
    const H = D.THREE, g = D.group(pos, par), skin = D.mat(o.skin || '#d99a6c', { rough: .6 }), top = D.mat(o.top, { rough: .65 }), low = D.mat(o.low || '#33405e', { rough: .75 }), hair = D.mat(o.hair, { rough: .8 }), dark = D.mat('#1d1f28', { rough: .3 });
    const S = (r, m, p, q, sc) => { const x = D.add(new H.SphereGeometry(r, 28, 20), m, p, q); if (sc) x.scale.set(...sc); return x; };
    if (o.dress) D.add(D.lathe([[0, .05], [.2, .06], [.19, .1], [.13, .34], [.1, .5], [.115, .6], [.06, .69], [0, .7]]), top, [0, 0, 0], g);
    else { D.add(new H.CapsuleGeometry(.12, .2, 8, 18), top, [0, .48, 0], g); D.add(D.box(.235, .035, .2, .015), dark, [0, .335, 0], g); }
    [-.06, .06].forEach(x => { D.add(new H.CapsuleGeometry(.045, .2, 6, 12), o.dress ? skin : low, [x, .18, 0], g); D.add(D.box(.09, .05, .15, .02), dark, [x, .025, .03], g); });
    const arms = [-1, 1].map(s => { const a = D.group([s * .125, .61, 0], g); const b = D.add(new H.CapsuleGeometry(.033, .19, 6, 12), top, [s * .035, -.11, .01], a); b.rotation.z = s * .25; S(.038, skin, [s * .066, -.235, .015], a); return a; });
    D.add(new H.CylinderGeometry(.04, .045, .08, 12), skin, [0, .7, 0], g);
    const head = D.group([0, .84, 0], g); S(.135, skin, [0, 0, 0], head, [.95, 1.05, .95]);
    [-1, 1].forEach(s => { S(.027, D.mat('#fff', { rough: .3 }), [s * .048, .015, .11], head, [1, 1.1, .5]); S(.03, skin, [s * .13, -.005, 0], head, [.5, 1, .8]); const b = D.add(D.box(.05, .011, .012, .004), hair, [s * .05, .062, .12], head); b.rotation.z = -s * .12; });
    const eyes = [-1, 1].map(s => S(.014, dark, [s * .048, .015, .126], head)); S(.017, skin, [0, -.02, .132], head);
    const mouth = D.add(new H.TorusGeometry(.034, .006, 6, 16, 2.4), D.mat('#8a3b34'), [0, -.045, .121], head); mouth.rotation.z = Math.PI + .37;
    const cap = D.add(new H.SphereGeometry(.146, 28, 16, 0, 6.283, 0, 1.45), hair, [0, .018, -.012], head); cap.rotation.x = -.35;
    if (o.style === 'bun') { S(.07, hair, [0, .165, -.03], head); }
    if (o.style === 'long') { S(.13, hair, [0, -.07, -.06], head, [1.12, 1.5, .7]); }
    if (o.style === 'chef') { D.add(new H.CylinderGeometry(.105, .1, .09, 24), D.mat('#f3efe6'), [0, .15, -.01], head); [[-.06, .23, 0], [.06, .23, 0], [0, .25, .03], [0, .24, -.06]].forEach(p => S(.078, D.mat('#f7f3ea', { rough: .9 }), p, head)); }
    D.contact(g, .2); return { g, head, arms, eyes, mouth };
  },
  idle(D, p, t, i, look = 0) { p.g.scale.y = 1 + .008 * Math.sin(t * 2.3 + i * 1.7); p.head.rotation.y = look + .06 * Math.sin(t * .9 + i * 2); p.eyes.forEach((e, k) => e.position.x = (k ? 1 : -1) * .048 + Math.max(-.011, Math.min(.011, look * .02))); p.arms.forEach((a, k) => { a.rotation.set(0, 0, (k ? 1 : -1) * (.03 + .02 * Math.sin(t * 2 + i))); }); },
  hop(D, t, a, h = .14) { return Math.sin(Math.PI * D.part(t, a - .02, a + .4, 'out')) * h; },
};
