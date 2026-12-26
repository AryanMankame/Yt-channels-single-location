// Part 3: the cloud
import * as K from './kit.js'; import * as P from './props.js';
const { THREE, C, V, W, seg, win, lerp, clamp, back, rng, cam, toScreen, chip, cross, card, big, ui, at, group, mesh, std, sprite, pts, TEX } = K, { you, place, show, scatter, dots, paint, RGB, mix, planet, earth, rubble, ALL, own, DR, RX = 1370 } = P;
const NOEARTH = at("there's no earth"), NOSUN = at("there's no sun"), HUGE = at('just a huge'), INIT = at("and you're already"), OXY = at('the oxygen'), CAL = at('the calcium'), IRON = at('the iron in'), ALLOF = at('all of it'), MEET = at("everyone you'll", 0), THANE = at("so you're not just"), SUN = at("you're older than the sun"), CANT = at('but a cloud'), CANTB = at('it can’t make'), WHO = at('so who put'), DIE = at('something that had');
const sun = P.star(), big1 = P.star(), cl = P.cloud();
const E0 = [2.9, -.4], folk = [[-4.6, -1.2, .9], [3.1, -.6, 1.0], [4.9, .2, .75], [1.3, -1.5, 1.15], [-3.4, .5, .6], [2.2, 1.0, .5]].map(([x, y, s]) => { const m = own(new THREE.Points(dots.geometry.clone(), new THREE.PointsMaterial({ size: .07, map: TEX.dot, color: '#8fb8e8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); m.geometry.setAttribute('position', new THREE.BufferAttribute(dots.home, 3)); m.frustumCulled = false; m.scale.setScalar(s * 1.7); m.position.set(x, y - 1.2 * s, -2); K.scene.add(m); return m; });
const el = (i, y, r) => r < .30 ? 0 : r < .5 && y > .3 ? 1 : 2;
K.part({
  boxes: ['earth', 'sun', 'cloud', 'already', 'oxygen', 'calcium', 'iron', 'scattered', 'everyone', 'sun#2', "can't", 'iron#2', 'who', 'die'], breaks: ['drifting', 'mixed'],
  things: ALL,
  shots: [
    { at: 0, draw(t) { // Earth goes, then the Sun goes
      const e = seg(t, NOEARTH + .1, NOEARTH + 1.3), s = seg(t, NOSUN + .1, NOSUN + 1.4); if (e < 1) { planet(0, 0); earth.position.set(...E0, 0); earth.scale.setScalar(1.35 * (1 - e)); earth.rotation.set(.2, 3.4 + t * .1, 0); } sun.set(-3.0, -.3, 1.9 * lerp(1, .55, s), '#ffd36b', 1, 1 - s); cl.set(.9 * seg(t, NOSUN + .8, HUGE + 1.5), t); cam(0, .1, 9.6, 0, -.2, 0); } },
    { at: HUGE - .3, fade: .5, draw(t) { // one slow drift through the cloud; you are already in it
      cl.set(.9 * seg(t, NOSUN + .8, HUGE + 1.5) * lerp(1, .62, seg(t, INIT, INIT + 1.5)), t); const a = seg(t, INIT - .2, INIT + 1.8); if (a > 0) { place(-2.0, -3.35, 2.95, -.2 + .014 * (t - INIT)); show(0, { dots: 1 }); dots.material.opacity = a; const sc = 1 - a + .55 * seg(t, ALLOF, ALLOF + 3.5); scatter(sc, t * .4, 1.3);
        const o = win(t, OXY, CAL, .4), c = win(t, CAL, IRON, .4), f = win(t, IRON, ALLOF, .4); paint((i, y, r) => { const k = el(i, y, r); return k === 0 ? RGB.blue.map((v) => v * (.5 + 1.2 * o)) : k === 1 ? RGB.bone.map((v) => v * (.12 + 1.3 * c)) : RGB.red.map((v) => v * (.07 + 1.3 * f)); }); }
      const m = seg(t, MEET - .2, MEET + 1.6); folk.forEach((q, i) => { q.visible = m > 0; q.material.opacity = m * .55; q.rotation.y = i + t * .03; q.position.y += 0; }); cam(0, .1, lerp(9.8, 8.9, seg(t, HUGE, THANE)), 0, -.3, 0);
      return () => { card('O', 8, 'Oxygen', RX, 540, win(t, OXY + .2, CAL - .1, .5), C.cyan); card('Ca', 20, 'Calcium', RX, 540, win(t, CAL + .2, IRON - .1, .5), C.bone); card('Fe', 26, 'Iron', RX, 540, win(t, IRON + .2, ALLOF - .1, .5), '#F87171'); }; } },
    { at: THANE - .5, fade: .8, draw(t) { // older than the Earth, older than the Sun
      place(-2.0, -3.35, 2.95, -.2 + .02 * (t - THANE)); show(.8, { dots: 1, glow: .4 }); dots.material.opacity = .9; scatter(0, t * .5); paint((i, y, r) => r < .5 ? RGB.blue : r < .8 ? RGB.white : RGB.gold); const s = seg(t, SUN - .5, SUN + .5); planet(0, 0); earth.position.set(lerp(2.5, 10.5, s), -.3, 0); earth.scale.setScalar(1.6); earth.rotation.set(.2, 3.4 + t * .1, 0); sun.set(lerp(9, 2.7, s), -.3, 1.75, '#ffd36b', 1, s > 0 ? 1 : 0); cam(0, .1, 8.8, 0, -.35, 0);
      return () => { chip('Earth: 4.5 billion years', 1370, 900, win(t, THANE + 1, SUN - .4, .4), { accent: C.cyan }); chip('Sun: 4.6 billion years', 1370, 985, win(t, SUN + .6, CANT - .1, .4), { accent: C.gold }); }; } },
    { at: CANT - .5, fade: .8, draw(t) { // the cloud can't make them; something had to die
      const d = seg(t, DIE - .4, DIE + 1.2); cl.set(.9 * (1 - .75 * d), t); big1.set(0, -.3, lerp(.2, 1.9, d) + .03 * Math.sin(t * 2), '#ff9a4a', 1, d); cam(0, .1, lerp(9.4, 9.0, seg(t, CANT, DIE + 3)), 0, -.3, 0);
      return () => { const o = win(t, CANT + .6, WHO - .2, .5), f = win(t, CANTB + .3, WHO - .2, .5); card('O', 8, 'Oxygen', 660, 560, o, C.cyan, seg(t, CANT + 2.1, CANT + 2.5)); cross(820, 385, o * seg(t, CANT + 2.1, CANT + 2.5), 74); card('Fe', 26, 'Iron', 1260, 560, f, '#F87171', seg(t, CANTB + 1.2, CANTB + 1.6)); cross(1420, 385, f * seg(t, CANTB + 1.2, CANTB + 1.6), 74); big('Who?', W / 2, 560, win(t, WHO, DIE - .2, .5), 210, C.gold); }; } },
  ],
  cues: [{ t: NOEARTH + 1.2, s: 'whoosh', db: -17, pitch: .7 }, { t: NOSUN + 1.3, s: 'power-down', db: -15 }, { t: HUGE + 4.2, s: 'air', db: -13, len: 2 }, { t: INIT + 1.9, s: 'shimmer', db: -14 }, { t: ALLOF + 5.4, s: 'air', db: -14, len: 1.4 }, { t: THANE + 2.1, s: 'chime', db: -18 }, { t: SUN + 1.9, s: 'chime', db: -16, pitch: .8 }, { t: CANT + 2.6, s: 'thud', db: -13 }, { t: CANTB + 1.5, s: 'thud', db: -13 }, { t: DIE + 2.2, s: 'rumble', db: -23, len: 1.2 }],
});
