// Part 5: your skin
import * as K from './kit.js'; import * as P from './props.js';
const { THREE, C, V, W, seg, win, lerp, clamp, back, rng, cam, toScreen, chip, cross, card, big, ui, at, group, mesh, std, sprite, pts, TEX } = K, { you, place, show, scatter, dots, paint, RGB, mix, planet, earth, rubble, ALL, own, DR, RX = 1370 } = P;
const LOOK = at('look at your hand'), SKIN = at('your skin your'), DNA = at('your dna'), CARB = at('around carbon', 1), LOT = at('and a lot of that'), QUIET = at('much quieter death'), SMALL = at('smaller stars'), SWELL = at('they swell up'), REDD = at('turn red'), BREATHE = at('slowly breathe'), DRIFT = at('the carbon just'), LEFT = at("all that's left"), DWARF = at("it's called a white"), END_ = at("you'd think"), ISNT = at("it isn't");
const s1 = P.star(), s2 = P.star(), s3 = P.star(), shell = P.burst(5200, ['#ff8a5a', '#ffb38a', '#cfd8e6', '#cfd8e6'], .2, 9), veil = [0, 1, 2].map(() => own(sprite(TEX.fire, 1)));
const CM = std('#aeb8c6', { roughness: .3 }), ST = std('#5b6675'), ringC = own(group()); { const p = [...Array(6)].map((_, i) => V(Math.cos(i / 6 * 6.283 + .52), Math.sin(i / 6 * 6.283 + .52), 0)), o = p.map((q) => q.clone().multiplyScalar(1.85)); const rod = (a, b) => { const m = mesh(new THREE.CylinderGeometry(.07, .07, a.distanceTo(b), 14), ST, ringC); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); }; p.forEach((q, i) => { P.ball(CM, .27, ringC, q.x, q.y, 0); rod(q, p[(i + 1) % 6]); if (i % 2) { P.ball(CM, .27, ringC, o[i].x, o[i].y, 0); rod(q, o[i]); } }); }
K.part({
  boxes: ['hand', 'skin', 'muscles', 'dna', 'carbon', 'quieter', "don't", 'red', 'drifts', 'dead', 'white', 'end', "isn't"], breaks: ['are', 'came', 'into'],
  things: ALL,
  shots: [
    { at: 0, draw(t) { // your hand, built around carbon
      const k = seg(t, 0, LOOK + 2.2), c = seg(t, DNA + .2, CARB + .8); place(0, 0, 6, .35 + .03 * t); show(1, { dots: c > 0 }); dots.material.opacity = c; scatter(0, t * .4, .3); paint((i, y, r) => r < .5 ? RGB.white : [0, 0, 0]); const h = handAt(); cam(h.x + lerp(1.55, 1.2, k), h.y + .1, lerp(4.4, 3.6, k), h.x + lerp(1.55, 1.2, k), h.y + .02, 0);
      const r = seg(t, CARB - .9, CARB); ringC.visible = r > 0; ringC.position.set(h.x + 1.95, h.y - .05, -.2); ringC.scale.setScalar(.34 * r); ringC.rotation.set(.2, .5 * Math.sin(t * .3), t * .06);
      return () => { chip('Carbon', 1500, 880, seg(t, CARB, CARB + .5), { accent: '#cfd8e6', size: 48 }); }; } },
    { at: LOT - .5, fade: .8, draw(t) { // a small star swells, reddens, breathes its layers out, and leaves a white dwarf
      const g = seg(t, SWELL - .1, REDD + 1.3), b = clamp((t - BREATHE) / (LEFT + 2 - BREATHE)), gone = seg(t, BREATHE + 1, LEFT - .3), w = seg(t, DRIFT, LEFT), q = seg(t, END_, ISNT - .3), c2 = seg(t, ISNT - .2, ISNT + 1.2); const r = lerp(.85, 2.35, g) * (1 + .012 * Math.sin(t * 1.6)); s1.set(0, -.35, r, P.mixHex('#ffe08a', '#ff5a2a', g), 1, 1 - gone); s2.set(lerp(0, -1.2, c2), -.35, .20, P.mixHex('#eaf4ff', '#6f8fb8', q * (1 - c2)), (.9 - .5 * q) + .5 * c2, w); shell.set(0, -.35, .25 + .75 * b, 5.2, seg(t, BREATHE - .1, BREATHE + 1.5) * (1 - .75 * seg(t, LEFT + 1.5, END_ + 1)), t); shell.rotation.z = t * .012;
      veil.forEach((m, i) => { const u = clamp((t - BREATHE - i * 1.7) / 5.5); m.visible = u > 0 && u < 1; m.position.set(0, -.35, -.5); m.scale.setScalar(5 + 8 * u); m.material.opacity = .7 * Math.sin(u * 3.1416); }); if (c2 > 0) { P.earth.visible = false; s3.set(lerp(9, 4.3, c2), -.35, 1.5, '#ff9a4a', 1, 1); } cam(0, .1, lerp(9.4, lerp(9.8, 7.4, seg(t, LEFT, DWARF + 1)), seg(t, LOT, SWELL)), 0, -.3, 0);
      return () => { chip('A smaller star', 1450, 480, win(t, SMALL, SWELL - .1, .5), { accent: C.gold, at: toScreen(V(.7, -.1, .3)) }); chip('Carbon drifts away', 1560, 860, win(t, DRIFT + .2, LEFT - .1, .5), { accent: '#cfd8e6' }); chip('White dwarf', 1380, 480, win(t, DWARF + .5, ISNT - .3, .5), { accent: C.white, at: toScreen(V(.16, -.3, .1)), size: 44 }); }; } },
  ],
  cues: [{ t: LOOK + 1.6, s: 'air', db: -17, len: 1.2 }, { t: CARB + .8, s: 'chime', db: -14 }, { t: REDD + .9, s: 'rumble', db: -18, len: 2 }, { t: BREATHE + 4.4, s: 'air', db: -9, len: 2.4 }, { t: LEFT + 2.6, s: 'power-down', db: -20 }, { t: ISNT + 1.1, s: 'riser', db: -13, len: 1 }],
});
function handAt() { you.updateMatrixWorld(true); return V(.262, .84, .03).applyMatrix4(you.matrixWorld); }

