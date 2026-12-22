// Shared by every scene: the planet, its cut, the star sprite, noise and the sky.
const NIGHT = { light: 'backlit', key: '#cfe2ff', rim: '#7fb4ff', fill: '#33507a', backdrop: '#070b16', top: '#02030a', from: [-3.2, 1.8, 3.4], keyP: 1.25, fillP: .35, accent: '#a9d2ff', haze: .005 };
const LENS = { blur: .03, bloom: .55, exposure: 1.1 };
function EARTH(D) {
    const T = D.THREE, rad = Math.PI / 180;
    // smooth 3D noise, so the map has no seam
    const h = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1103515245); n = Math.imul(n ^ (n >>> 15), 1597334677); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, s = (v) => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
    const cache = new Map(), H = (x, y, z) => { const k = x + ',' + y + ',' + z; let v = cache.get(k); if (v === undefined) cache.set(k, v = h(x + 90, y + 90, z + 90)); return v; };
    const N = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = s(x - X), b = s(y - Y), c = s(z - Z); return mix(mix(mix(H(X, Y, Z), H(X + 1, Y, Z), a), mix(H(X, Y + 1, Z), H(X + 1, Y + 1, Z), a), b), mix(mix(H(X, Y, Z + 1), H(X + 1, Y, Z + 1), a), mix(H(X, Y + 1, Z + 1), H(X + 1, Y + 1, Z + 1), a), b), c); };
    const fbm = (x, y, z, n) => { let v = 0, a = .5, f = 1, q = 0; for (let i = 0; i < n; i++) { v += a * N(x * f, y * f, z * f); q += a; a *= .5; f *= 2.07; } return v / q; };
    const cv = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; return c; }, tx = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t; };
    const W = 1024, HH = 512, land = cv(W, HH), ice = cv(W, HH), bump = cv(W, HH), gl = land.getContext('2d'), gi = ice.getContext('2d'), gb = bump.getContext('2d'), L = gl.createImageData(W, HH), I = gi.createImageData(W, HH), B = gb.createImageData(W, HH);
    for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) {
      const th = j / HH * Math.PI, ph = i / W * 2 * Math.PI, x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th), k = (j * W + i) * 4;
      const c = fbm(x * 1.7 + 4, y * 1.7 + 2, z * 1.7 + 7, 6), d = fbm(x * 7, y * 7, z * 7, 4), e = Math.min(1, Math.max(0, (c - .515) / .02)), dry = Math.min(1, Math.max(0, (d - .4) * 3));
      const sea = [10 + 26 * d, 38 + 40 * d, 78 + 60 * d], gr = [mix(52, 134, dry), mix(80, 112, dry), mix(44, 74, dry)]; for (let q = 0; q < 3; q++) L.data[k + q] = mix(sea[q], gr[q] * (.7 + .6 * d), e); L.data[k + 3] = 255;
      const f = Math.min(1, Math.max(0, .55 * Math.pow(Math.abs(y), 1.5) + .75 * fbm(x * 3.2 + 9, y * 3.2, z * 3.2, 6) - .08)), w = 196 + 50 * d; I.data[k] = w * .86; I.data[k + 1] = w * .95; I.data[k + 2] = w; I.data[k + 3] = f * 255;
      B.data[k] = B.data[k + 1] = B.data[k + 2] = 90 * e + 150 * e * d + 20; B.data[k + 3] = 255;
    }
    gl.putImageData(L, 0, 0); gi.putImageData(I, 0, 0); gb.putImageData(B, 0, 0);
    // the cut: crust, mantle, outer core, inner core, with convection swirls in the mantle
    const cut = cv(1024, 1024), g = cut.getContext('2d'), cd = g.createImageData(1024, 1024), stops = [[0, 255, 246, 214], [.19, 255, 226, 150], [.215, 255, 178, 66], [.52, 255, 122, 24], [.55, 206, 58, 14], [.78, 128, 26, 12], [.93, 74, 18, 14], [.95, 40, 26, 24], [1, 30, 24, 24]];
    for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) { const x = (i - 512) / 512, y = (j - 512) / 512, r = Math.hypot(x, y), n = fbm(x * 5 + 20, y * 5 + 20, 3, 5), rr = Math.min(1, Math.max(0, r + (n - .5) * (r > .56 && r < .92 ? .22 : .03))); let a = 0; while (a < stops.length - 2 && stops[a + 1][0] < rr) a++; const p = stops[a], q = stops[a + 1], u = Math.min(1, (rr - p[0]) / (q[0] - p[0])), k = (j * 1024 + i) * 4; for (let c = 0; c < 3; c++) cd.data[k + c] = mix(p[c + 1], q[c + 1], u) * (.72 + .55 * n); cd.data[k + 3] = 255; }
    g.putImageData(cd, 0, 0);
    const tl = tx(land), ti = tx(ice), tb = tx(bump, false), tc = tx(cut);
    D.rock = D.mat('#ffffff', { map: tl, bumpMap: tb, bumpScale: 2.2, rough: .72 });
    D.ice = D.mat('#ffffff', { map: ti, rough: .42, alphaTest: .5, side: T.FrontSide });
    D.face = D.mat('#1a0d0a', { rough: .85, side: T.DoubleSide, emissive: new T.Color('#ffffff'), emissiveMap: tc, emissiveIntensity: 0 });
    // the planet in two parts: the body, and the segment that slides out
    const A = 62, Z = 152, ball = (R, from, len) => { const q = new T.SphereGeometry(R, 128, 96, from * rad, len * rad), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (from + u.getX(i) * len) / 360); return q; }, part = (from, len, parent) => { D.add(ball(1, from, len), D.rock, [0, 0, 0], parent); D.add(ball(1.006, from, len), D.ice, [0, 0, 0], parent); [from, from + len].forEach((p) => { const f = D.add(new T.CircleGeometry(.998, 96, -Math.PI / 2, Math.PI), D.face, [0, 0, 0], parent); f.rotation.y = Math.PI + p * rad; }); };
    D.earth = D.group(); D.mark('earth', D.earth); part(Z, 360 - (Z - A), D.earth);
    D.seg = D.group([0, 0, 0], D.earth); part(A, Z - A, D.seg); D.mid = (A + Z) / 2 * rad;
    // the inner core stands proud of the cut
    D.coreM = D.glow('#ffd27a', 0); D.core = D.add(new T.SphereGeometry(.205, 48, 32), D.coreM, [0, 0, 0], D.earth); D.mark('core', D.core);
    D.hot = new T.PointLight('#ff8a35', 0, 0, 1.3); D.hot.position.set(-Math.cos(D.mid) * .45, .1, Math.sin(D.mid) * .45); D.earth.add(D.hot);
    // chips of crust along the seam
    const cm = D.mat('#4a3a34', { rough: .9 }); D.bits = [...Array(46)].map((_, i) => { const q = new T.IcosahedronGeometry(.012 + .030 * D.rnd(i + 7) ** 2, 0), side = D.rnd(i + 90) > .5 ? A : Z, lat = (D.rnd(i + 200) - .5) * 2.5, p = side * rad, o = D.add(q, cm, [0, 0, 0], D.earth); o.userData = { b: [-Math.cos(p) * Math.cos(lat), Math.sin(lat), Math.sin(p) * Math.cos(lat)], v: [(D.rnd(i + 300) - .5) * .5, (D.rnd(i + 400) - .5) * .5, .25 + .5 * D.rnd(i + 500)], r: 2 + 4 * D.rnd(i + 600) }; return o; });
    // the seeds: star-light burning in the mantle, on the two open faces
    const sc = cv(128, 128), sg = sc.getContext('2d'), rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.10, 'rgba(205,228,255,.95)'); rg.addColorStop(.3, 'rgba(110,170,255,.28)'); rg.addColorStop(1, 'rgba(60,110,255,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128); sg.globalCompositeOperation = 'lighter'; for (const [w, hh] of [[122, 2.4], [2.4, 122]]) { const e = sg.createRadialGradient(64, 64, 0, 64, 64, 61); e.addColorStop(0, 'rgba(225,238,255,.95)'); e.addColorStop(1, 'rgba(120,170,255,0)'); sg.fillStyle = e; sg.fillRect(64 - w / 2, 64 - hh / 2, w, hh); }
    const st = tx(sc); D.seeds = [...Array(34)].map((_, i) => { const p = (i % 2 ? A : Z) * rad, r = .60 + .31 * D.rnd(i + 11), a = (D.rnd(i + 51) - .5) * 2.5, m = new T.SpriteMaterial({ map: st, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }), o = new T.Sprite(m), n = D.mid; o.position.set(-Math.cos(p) * r * Math.cos(a) - Math.cos(n) * .03, r * Math.sin(a), Math.sin(p) * r * Math.cos(a) + Math.sin(n) * .03); o.userData = { s: .10 + .13 * D.rnd(i + 71), d: D.rnd(i + 31) }; D.earth.add(o); return o; });
    // far stars, two depths
    [[520, .035, .55], [90, .075, .95]].forEach(([n, z, op], q) => { const a = []; for (let i = 0; i < n; i++) a.push((D.rnd(i + 900 + q * 999) - .5) * 15, (D.rnd(i + 1900 + q * 999) - .5) * 24, -7 - 3 * D.rnd(i + 2900)); const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(a, 3)); D.scene.add(new T.Points(b, new T.PointsMaterial({ map: st, size: z * 3.2, color: new T.Color(2.6, 2.8, 3.2), transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, fog: false }))); }); D.dust(70, [6, 9, 3], [0, 0, 1], '#9fc0ff', .25);
}
function EDRAW(t, m, D) {
    const o = m['seg.out'], heat = m['light.heat'], sd = m['light.seeds'];
    D.earth.rotation.set(.16, m.spin, -.08); D.ice.alphaTest = 1.0 - m.frost;
    const k = o * .86; D.seg.position.set(-Math.cos(D.mid) * k + o * .62, -.10 * o, Math.sin(D.mid) * k * .55); D.seg.rotation.y = m['seg.turn'];
    D.face.emissiveIntensity = .95 * heat; D.coreM.power(2.6 * heat * (1 + .05 * Math.sin(t * 5))); D.hot.intensity = 3.2 * heat;
    D.bits.forEach((b, i) => { const u = b.userData, q = Math.max(0, o) * (1 + .12 * (t - 1.3)) + m.chips * .25; b.visible = o > .01; b.position.set(u.b[0] + u.v[0] * q, u.b[1] + u.v[1] * q, u.b[2] + u.v[2] * q); b.rotation.set(u.r * q, u.r * q * .7, i); });
    D.seeds.forEach((q, i) => { const u = q.userData, on = Math.min(1, Math.max(0, sd * 1.9 - u.d * .9)), tw = .82 + .18 * Math.sin(t * (3 + 3 * u.d) + i); q.material.opacity = on * tw; q.scale.setScalar(u.s * (.4 + .6 * on) * tw); });
}
function KIT(D) {
  const T = D.THREE, hh = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1103515245); n = Math.imul(n ^ (n >>> 15), 1597334677); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }, q = (v) => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
  const N = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = q(x - X), b = q(y - Y), c = q(z - Z); return mix(mix(mix(hh(X, Y, Z), hh(X + 1, Y, Z), a), mix(hh(X, Y + 1, Z), hh(X + 1, Y + 1, Z), a), b), mix(mix(hh(X, Y, Z + 1), hh(X + 1, Y, Z + 1), a), mix(hh(X, Y + 1, Z + 1), hh(X + 1, Y + 1, Z + 1), a), b), c); };
  const fbm = (x, y, z, n) => { let v = 0, a = .5, f = 1, s = 0; for (let i = 0; i < n; i++) { v += a * N(x * f + 50, y * f + 50, z * f + 50); s += a; a *= .5; f *= 2.07; } return v / s; };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t; };
  const paint = (w, h, f) => { const c = cv(w, h), g = c.getContext('2d'), d = g.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = f(i / w, j / h), k = (j * w + i) * 4; d.data[k] = p[0]; d.data[k + 1] = p[1]; d.data[k + 2] = p[2]; d.data[k + 3] = p[3] ?? 255; } g.putImageData(d, 0, 0); return tex(c); };
  const spr = (a, b, cross) => { const c = cv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.12, `rgba(${a},.9)`); r.addColorStop(.35, `rgba(${b},.26)`); r.addColorStop(1, `rgba(${b},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); if (cross) { g.globalCompositeOperation = 'lighter'; for (const [w, h] of [[122, 2.4], [2.4, 122]]) { const e = g.createRadialGradient(64, 64, 0, 64, 64, 61); e.addColorStop(0, 'rgba(225,238,255,.95)'); e.addColorStop(1, 'rgba(120,170,255,0)'); g.fillStyle = e; g.fillRect(64 - w / 2, 64 - h / 2, w, h); } } return tex(c); };
  const K = { T, fbm, mix, paint, blue: spr('205,228,255', '110,170,255', true), dot: spr('235,242,255', '150,190,255'), warm: spr('255,226,170', '255,120,30') };
  K.sprite = (map, s, parent) => { const o = new T.Sprite(new T.SpriteMaterial({ map, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); o.scale.setScalar(s); (parent || D.scene).add(o); return o; };
  K.points = (n, size, map, parent) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); b.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3), 3)); const p = new T.Points(b, new T.PointsMaterial({ map, size, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); p.frustumCulled = false; (parent || D.scene).add(p); p.P = b.attributes.position; p.C = b.attributes.color; return p; };
  K.sky = (z = -8, w = 15) => { const p = K.points(600, .11, K.dot); for (let i = 0; i < 600; i++) { p.P.setXYZ(i, (D.rnd(i + 900) - .5) * w, (D.rnd(i + 1900) - .5) * w * 1.7, z - 3 * D.rnd(i + 2900)); const v = .4 + 2.2 * D.rnd(i + 3900) ** 4; p.C.setXYZ(i, v, v * 1.08, v * 1.25); } };
  return K;
}
