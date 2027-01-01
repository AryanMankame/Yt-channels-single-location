// What he is made of: the file from tools/sculpt.mjs, over a hundred thousand
// hairs grown from it, his skin, eyes, collar and name tag.
import * as T from "three";
import { light, LIGHT, SKINNING } from "./light.js";

export async function load(url, onPart) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  let text = "";
  if (res.body && onPart) {
    const r = res.body.getReader(), read = new TextDecoder(); let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; text += read.decode(value, { stream: true }); n += value.length; onPart(n); }
  } else text = await res.text();
  // Sent as text, because claude.ai serves no plain binary files to a page.
  const raw = atob(JSON.parse(text).dog), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const buf = bytes.buffer;
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const types = { Float32Array, Int8Array, Uint8Array, Uint16Array }, a = {};
  for (const [k, d] of Object.entries(head.data)) a[k] = new types[d.type](buf, 4 + n + d.offset, d.length);
  return { head, a };
}

/* ------------------------------------------------------------------ coats */

const c = (hex) => new T.Color(hex); // three turns these into linear light
export const COATS = {
  golden: { name: "Golden", swatch: "#d99f5b", base: c("#cf9650"), light: c("#f4dcb2"), dark: c("#b98450"), point: c("#f0cf9a"), points: 0.15 },
  cream: { name: "Cream", swatch: "#efe0c4", base: c("#e6cfa6"), light: c("#faf0dd"), dark: c("#cfa873"), point: c("#fbf3e4"), points: 0.2 },
  brown: { name: "Brown", swatch: "#6b4226", base: c("#5c3419"), light: c("#8a5a35"), dark: c("#3a1e0e"), point: c("#8f5f39"), points: 0.3 },
  black: { name: "Black and tan", swatch: "#26211f", second: "#a5672f", base: c("#1d1a1a"), light: c("#2a2624"), dark: c("#121011"), point: c("#a5683a"), points: 1 },
  street: { name: "Brown and white", swatch: "#b97a45", second: "#fbf4e8", base: c("#b0743f"), light: c("#d9b182"), dark: c("#7c4a25"), point: c("#fbf4e8"), points: 1 },
};
const coat = { uBase: { value: c("#cf9650") }, uLight: { value: c("#fff") }, uDark: { value: c("#fff") }, uPoint: { value: c("#fff") }, uPoints: { value: 0 } };
export function wear(key) {
  const k = COATS[key] ?? COATS.golden;
  coat.uBase.value.copy(k.base); coat.uLight.value.copy(k.light); coat.uDark.value.copy(k.dark); coat.uPoint.value.copy(k.point); coat.uPoints.value = k.points;
}
const COAT = /* glsl */ `
  uniform vec3 uBase, uLight, uDark, uPoint; uniform float uPoints;
  vec3 coatColor(vec4 tone) {
    vec3 c = mix(uBase, uLight, tone.x);
    c = mix(c, uDark, tone.y);
    return mix(c, uPoint, smoothstep(.25, .75, tone.z) * uPoints);
  }
`;

/* ------------------------------------------------------------------- hair */

function seeded(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Always the same luck for the same place. */
function luck(x, y, z, k) { let n = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(k + 1, 1640531527); n = Math.imul(n ^ (n >>> 13), 1274126177); n = Math.imul(n ^ (n >>> 15), 458671337); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }

/** Grows hairs all over the skin. Each leans towards its neighbours' tips, so they lie in locks. Stops for breath so the page can show how far it is. */
async function grow({ head, a }, onPart) {
  const rnd = seeded(7), P = a.position, I = a.index, coat = a.coat, sets = [[], []], breath = () => new Promise((r) => setTimeout(r));
  const end = head.skin[0] + head.skin[1], ranges = [[head.skin[0], end], [head.lids[0], head.lids[0] + head.lids[1]]];
  const mark = (x, y, z) => { // how far from the lines of his face, or the pads of his paws: under 0 is on one
    x = Math.abs(x); let best = 1;
    for (const c of y < 0.03 ? head.pads : head.creases) { const bx = c[4] - c[0], by = c[5] - c[1], bz = c[6] - c[2], px = x - c[0], py = y - c[1], pz = z - c[2], t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))), d = Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (c[3] + (c[7] - c[3]) * t); if (d < best) best = d; }
    return best;
  };
  let owed = 0;
  for (const [from, to] of ranges) for (let t = from; t < to; t += 3) {
    const A = I[t] * 3, B = I[t + 1] * 3, C = I[t + 2] * 3, ca = I[t] * 4, cb = I[t + 1] * 4, cc = I[t + 2] * 4;
    const ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], wx = P[C] - P[A], wy = P[C + 1] - P[A + 1], wz = P[C + 2] - P[A + 2];
    const area = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) * 5000, gap = ((coat[ca + 2] + coat[cb + 2] + coat[cc + 2]) / 765) * 0.5, near = P[A + 2] > 0.32 || P[A + 1] < 0.03; // square cm
    owed += area / (gap * gap);
    for (; owed >= 1; owed--) {
      let r = rnd(), q = rnd(); if (r + q > 1) { r = 1 - r; q = 1 - q; } const o = 1 - r - q, bare = (coat[ca + 3] * o + coat[cb + 3] * r + coat[cc + 3] * q) / 255;
      let long = ((coat[ca] * o + coat[cb] * r + coat[cc] * q) / 255) * 0.08; if (bare > 0.3 + rnd() * 0.4 || long < 0.0012) continue;
      if (near) { const m = mark(P[A] * o + P[B] * r + P[C] * q, P[A + 1] * o + P[B + 1] * r + P[C + 1] * q, P[A + 2] * o + P[B + 2] * r + P[C + 2] * q); if (m < 0.0003) continue; if (m < 0.016) long = Math.min(long, 0.0022 + m * 0.6); }
      sets[long > 0.018 ? 1 : 0].push(t, r, q, long);
    }
  }
  const total = (sets[0].length + sets[1].length) / 4, made = []; let done = 0, clock = performance.now();
  const B4 = new Int32Array(12), W4 = new Float32Array(12), lerp = (arr, n, k, i, j, l, o, r, q) => arr[i * n + k] * o + arr[j * n + k] * r + arr[l * n + k] * q;
  for (const list of sets) {
    const n = list.length / 4, order = new Uint32Array(n).map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), x = order[i]; order[i] = order[j]; order[j] = x; }
    const o = { iRoot: new Float32Array(n * 3), iNormal: new Int8Array(n * 4), iFlow: new Int8Array(n * 4), iBone: new Uint8Array(n * 4), iWeight: new Uint8Array(n * 4), iTone: new Uint8Array(n * 4), iCut: new Uint8Array(n * 4) };
    for (let i = 0; i < n; i++) {
      const at = order[i] * 4, t = list[at], r = list[at + 1], q = list[at + 2], long = list[at + 3], u = 1 - r - q, a0 = I[t], a1 = I[t + 1], a2 = I[t + 2], g = (arr, size, k) => lerp(arr, size, k, a0, a1, a2, u, r, q);
      const x = g(P, 3, 0), y = g(P, 3, 1), z = g(P, 3, 2), nx = g(a.normal, 4, 0) / 127, ny = g(a.normal, 4, 1) / 127, nz = g(a.normal, 4, 2) / 127; let fx = g(a.flow, 4, 0) / 127, fy = g(a.flow, 4, 1) / 127, fz = g(a.flow, 4, 2) / 127;
      // The lock this hair belongs to: a scattered middle near by that all its tips lean to.
      const size = long > 0.018 ? 0.017 : long > 0.009 ? 0.011 : 0.0075, cx = Math.floor(x / size), cy = Math.floor(y / size), cz = Math.floor(z / size); let best = 9, mx = x, my = y, mz = z, hx = 0, hy = 0, hz = 0;
      for (let e = cx - 1; e <= cx + 1; e++) for (let f = cy - 1; f <= cy + 1; f++) for (let h = cz - 1; h <= cz + 1; h++) { const px = (e + luck(e, f, h, 0)) * size, py = (f + luck(e, f, h, 1)) * size, pz = (h + luck(e, f, h, 2)) * size, d = (px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2; if (d < best) { best = d; mx = px; my = py; mz = pz; hx = e; hy = f; hz = h; } }
      const d = (mx - x) * nx + (my - y) * ny + (mz - z) * nz, soft = Math.min(1, long / 0.02), pull = (0.2 + 0.24 * soft) / Math.max(long, 0.006), stray = 0.06 + 0.1 * soft, own = 0.06 + 0.16 * soft;
      fx += (mx - x - d * nx) * pull + (luck(hx, hy, hz, 5) - 0.5) * own + (rnd() - 0.5) * stray; fy += (my - y - d * ny) * pull + (luck(hx, hy, hz, 6) - 0.5) * own + (rnd() - 0.5) * stray; fz += (mz - z - d * nz) * pull + (luck(hx, hy, hz, 7) - 0.5) * own + (rnd() - 0.5) * stray;
      const fl = 127 / (Math.hypot(fx, fy, fz) || 1), j = i * 4;
      o.iRoot[i * 3] = x; o.iRoot[i * 3 + 1] = y; o.iRoot[i * 3 + 2] = z;
      o.iNormal[j] = Math.round(nx * 127); o.iNormal[j + 1] = Math.round(ny * 127); o.iNormal[j + 2] = Math.round(nz * 127); o.iFlow[j] = Math.round(fx * fl); o.iFlow[j + 1] = Math.round(fy * fl); o.iFlow[j + 2] = Math.round(fz * fl); o.iFlow[j + 3] = Math.round(g(a.flow, 4, 3));
      // Its bones: the four strongest of the twelve at the corners.
      let m = 0; for (let k = 0; k < 3; k++) { const v = k === 0 ? a0 : k === 1 ? a1 : a2, s = k === 0 ? u : k === 1 ? r : q; for (let l = 0; l < 4; l++) { const w = a.weights[v * 4 + l] * s; if (w <= 0) continue; const b = a.bones[v * 4 + l]; let e = 0; while (e < m && B4[e] !== b) e++; if (e === m) { B4[m] = b; W4[m++] = 0; } W4[e] += w; } }
      let sum = 0; const top = Math.min(4, m); for (let k = 0; k < top; k++) { let e = k; for (let l = k + 1; l < m; l++) if (W4[l] > W4[e]) e = l; const b = B4[k], w = W4[k]; B4[k] = B4[e]; W4[k] = W4[e]; B4[e] = b; W4[e] = w; sum += W4[k]; }
      for (let k = 0; k < top; k++) { o.iBone[j + k] = B4[k]; o.iWeight[j + k] = Math.round((W4[k] / sum) * 255); }
      for (let k = 0; k < 4; k++) o.iTone[j + k] = Math.round(g(a.tone, 4, k));
      o.iCut[j] = Math.round(Math.min(1, (long * (0.84 + 0.2 * luck(hx, hy, hz, 9) + 0.16 * (rnd() - 0.5))) / 0.08) * 255); o.iCut[j + 1] = Math.round(g(coat, 4, 1) * (0.75 + rnd() * 0.5)); o.iCut[j + 2] = Math.round(luck(hx, hy, hz, 12) * 255); o.iCut[j + 3] = Math.round(rnd() * 255);
      if ((++done & 1023) === 0 && performance.now() - clock > 24) { onPart?.(done / total); await breath(); clock = performance.now(); }
    }
    made.push({ n, o });
  }
  return made;
}

const HAIR = /* glsl */ `
  ${LIGHT} ${SKINNING} ${COAT}
  in vec3 iRoot; in vec4 iNormal, iFlow, iBone, iWeight, iTone, iCut;
  uniform float uWide; uniform vec3 uDrag;
  uniform vec4 uHand, uStroke;
  out vec3 vColor;
  void main() {
    float t = position.x;
    mat4 m = boneMix(iBone, iWeight);
    vec3 root = (m * vec4(iRoot, 1.)).xyz, n = normalize(mat3(m) * iNormal.xyz), f = mat3(m) * iFlow.xyz;
    f = normalize(f - n * dot(f, n));
    float len = iCut.x * .08, rise = iFlow.w * 1.5708 + (iCut.w - .5) * .2;

    // A hand on him presses the hair flat and combs it along.
    float touch = uStroke.w * smoothstep(uHand.w, uHand.w * .25, distance(root, uHand.xyz));
    vec3 comb = uStroke.xyz - n * dot(uStroke.xyz, n);
    f = normalize(f + comb * touch * 1.6); rise *= 1. - touch * .85;

    vec3 d0 = f * cos(rise) + n * sin(rise);
    float stiff = len * 14.;
    vec3 wind = vec3(uBreeze.x, 0., uBreeze.y) * (.5 + .5 * sin(uTime * 2.3 + root.x * 9. + root.y * 6. + root.z * 11.)) * .3;
    vec3 d1 = d0 + (vec3(0., -.55, 0.) + wind - uDrag) * stiff;
    d1 -= n * min(dot(d1, n) - .06, 0.);
    d1 = normalize(d1);
    vec3 a = d0 * len * .5, b = a + d1 * len * .5;
    vec3 p = root + 2. * (1. - t) * t * a + t * t * b, T = normalize(mix(d0, d1, t));
    vec3 v = normalize(uEye - p);
    float away = distance(uEye, p);
    float w = max(iCut.y * .0025 * uWide * (1. - .72 * t * t), away * uPixel * .55);
    p += normalize(cross(T, v)) * w * position.y;

    vec3 c = coatColor(iTone);
    float luck = iCut.z, own = iCut.w;
    c *= mix(.88, 1.1, luck) * mix(.9, 1.1, own);
    c = mix(c, c * vec3(1.04, .9, .76), (1. - luck) * .3);
    float shade = iTone.w * iTone.w, tip = smoothstep(.0, .75, t);

    float open = sunAt(root + n * .014 + uSun * .004, 3.);
    vec3 L = uSun;
    vec3 N = normalize(n + T * .18);
    float nl = dot(N, L), tl = dot(T, L), along = sqrt(max(0., 1. - tl * tl));
    float lit = clamp((nl + .28) / 1.28, 0., 1.); lit *= mix(.72, 1., along);
    vec3 h = normalize(L + v);
    float th = dot(T, h) + (own - .5) * .22, shine = pow(max(0., 1. - th * th), 36.);
    float edge = pow(1. - abs(dot(n, v)), 2.2), through = pow(clamp(dot(-v, L) * .5 + .5, 0., 1.), 5.);
    float body = smoothstep(.004, .024, len); // long coats are darker at the root
    vec3 depth = mix(vec3(mix(.82, .46, body)), vec3(1.04), tip);
    vec3 sky = around(N) * mix(.5, 1.05, shade) * (.42 + .58 * smoothstep(-.02, .2, root.y));
    sky += uFill * (.25 + .75 * max(dot(N, v), 0.)) * mix(.45, 1., shade);
    vec3 o = c * depth * (sky + uSunColor * lit * open * mix(.55, 1., shade));
    o += (c * .55 + .12) * uSunColor * shine * open * tip * .16 * clamp(nl + .4, 0., 1.);
    o += (c * .8 + .08) * uSunColor * edge * through * open * tip * 1.9;
    vColor = film(o);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`;
const PLAIN = /* glsl */ `precision mediump float; in vec3 vColor; out vec4 o; void main() { o = vec4(vColor, 1.); }`;

/** A tapering ribbon with `n` bends. x runs root to tip, y from edge to edge. */
function ribbon(n) {
  const p = [], i = [];
  for (let k = 0; k < n; k++) p.push(k / n, -1, 0, k / n, 1, 0);
  p.push(1, 0, 0);
  for (let k = 0; k < n - 1; k++) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  i.push(n * 2 - 2, n * 2 - 1, n * 2);
  return { p: new Float32Array(p), i };
}

/* -------------------------------------------------------- skin, nose, mouth */

const SKIN_V = /* glsl */ `
  ${LIGHT} ${SKINNING}
  in vec4 flow, bones, weights, tone, coat, more;
  out vec3 vAt, vN, vBind; out vec4 vTone, vMore; out float vBare, vLong; flat out int vKind;
  void main() {
    mat4 m = boneMix(bones, weights);
    vec3 p = (m * vec4(position, 1.)).xyz;
    vN = mat3(m) * normal; vAt = p; vBind = position; vTone = tone; vMore = more; vBare = coat.w; vLong = coat.x * .08; vKind = int(more.y * 255. + .5);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`;
const SKIN_F = /* glsl */ `
  ${LIGHT} ${COAT}
  uniform vec3 uCollar; uniform vec4 uCrease[CREASES * 2], uPad[PADS * 2];
  float upTo(vec4 a, vec4 b, vec3 q) { vec3 e = b.xyz - a.xyz, k = q - a.xyz; float t = clamp(dot(k, e) / dot(e, e), 0., 1.); return length(k - e * t) - mix(a.w, b.w, t); }
  uniform sampler2D uSurround; uniform float uWet;
  in vec3 vAt, vN, vBind; in vec4 vTone, vMore; in float vBare, vLong; flat in int vKind;
  out vec4 o;
  vec3 surround(vec3 d, float blur) { return textureLod(uSurround, vec2(atan(d.x, d.z) * .15915 + .5, clamp(asin(clamp(d.y, -1., 1.)) / 1.9 + .28, .01, .99)), blur).rgb; }
  void main() {
    vec3 n = normalize(vN), v = normalize(uEye - vAt), L = uSun;
    if (!gl_FrontFacing) n = -n;
    float shade = vTone.w * vTone.w, open = sunAt(vAt + n * .012, 2.), nl = dot(n, L);
    vec3 c, h = normalize(L + v); float gloss = 20., shine = .03, mirror = 0., soft = .25, dim = 1.;
    vec3 dark = vec3(.022, .017, .017);
    if (vKind == 0) {
      c = coatColor(vTone) * mix(.86, .5, smoothstep(.003, .02, vLong));
      vec3 in_ = mix(vec3(.3, .08, .075), vec3(.1, .025, .025), smoothstep(.5, 1., vMore.x));
      c = mix(c, dark, smoothstep(.25, .6, vBare)); c = mix(c, in_, smoothstep(.3, .7, vMore.x));
      vec3 q = vec3(abs(vBind.x), vBind.yz); float m = 1.;
      if (q.z > .32) { for (int i = 0; i < CREASES; i++) m = min(m, upTo(uCrease[i * 2], uCrease[i * 2 + 1], q)); c = mix(c, dark, smoothstep(.0006, -.0002, m)); }
      else if (q.y < .03) { for (int i = 0; i < PADS; i++) m = min(m, upTo(uPad[i * 2], uPad[i * 2 + 1], q)); c = mix(c, vec3(.1, .055, .05), smoothstep(.0008, -.0004, m)); }
      shine = mix(.0, .12, smoothstep(.4, .8, vBare)); gloss = 34.; dim = mix(1., .35, vMore.x);
    } else if (vKind == 1) {
      // Nose: fine pebbled leather, wet.
      vec3 q = vBind * 900.; float g = sin(q.x * 1.3 + sin(q.y * 1.1)) * sin(q.y * 1.2 + sin(q.z * 1.4)) * sin(q.z * 1.1 + sin(q.x));
      n = normalize(n + g * .16 * v.yzx);
      c = vec3(.026, .021, .022); shine = .22; gloss = 26.; mirror = .2; soft = .1;
    } else if (vKind == 2) {
      c = coatColor(vTone) * .55; c = mix(c, dark, smoothstep(.15, .7, vBare)); shine = .18 * vBare; gloss = 60.;
    } else if (vKind == 3) {
      c = vec3(.62, .17, .17); shine = .35; gloss = 50.; mirror = .18; soft = .5;
    } else if (vKind == 4) { c = vec3(.82, .76, .64); shine = .4; gloss = 70.; mirror = .1; }
    else if (vKind == 5) { c = vec3(.06, .05, .045); shine = .25; gloss = 50.; }
    else { c = uCollar * mix(.75, 1.05, noise(vBind.xy * 900.)); shine = .12; gloss = 24.; soft = .1; }
    n = normalize(n);
    nl = dot(n, L);
    float lit = clamp((nl + soft) / (1. + soft), 0., 1.) * open;
    float f = .04 + .96 * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
    vec3 l = c * ((around(n) + uFill * (.25 + .75 * max(dot(n, v), 0.))) * mix(.35, 1., shade) + uSunColor * lit) * dim;
    l += uSunColor * shine * pow(max(dot(n, h), 0.), gloss) * open;
    if (mirror > 0.) l += surround(reflect(-v, n), 3.5) * (f * .8 + .06) * mirror * 1.4;
    o = vec4(film(l), 1.);
  }
`;

const EYE_V = /* glsl */ `
  ${LIGHT} ${SKINNING}
  uniform mat4 uTurn[2];
  in float side;
  out vec3 vAt, vN, vL; 
  void main() {
    mat4 m = uTurn[int(side)];
    vec4 p = m * vec4(position, 1.);
    vAt = p.xyz; vN = mat3(m) * normal; vL = normal;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`;
const EYE_F = /* glsl */ `
  ${LIGHT}
  uniform sampler2D uSurround; uniform float uPupil; uniform vec3 uIris, uCamUp, uCamSide;
  in vec3 vAt, vN, vL; out vec4 o;
  vec3 surround(vec3 d, float blur) { return textureLod(uSurround, vec2(atan(d.x, d.z) * .15915 + .5, clamp(asin(clamp(d.y, -1., 1.)) / 1.9 + .28, .01, .99)), blur).rgb; }
  void main() {
    vec3 n = normalize(vN), v = normalize(uEye - vAt), l = normalize(vL); // z is where the eye looks
    float r = length(l.xy), a = atan(l.y, l.x);
    float ray = noise(vec2(a * 9., r * 5.)) * .6 + noise(vec2(a * 26., r * 7.)) * .4;
    vec3 iris = uIris * mix(.6, 1.45, ray) * mix(1.5, .35, smoothstep(.3, .84, r));
    vec3 white = vec3(.34, .29, .25) * mix(1., .4, smoothstep(.9, 1., r));
    vec3 c = mix(iris, vec3(.012, .008, .007), smoothstep(.7, .84, r));
    c = mix(c, white, smoothstep(.87, .93, r));
    c = mix(vec3(.004), c, smoothstep(uPupil, uPupil + .07, r));
    float open = sunAt(vAt + n * .016, 2.);
    float lid = smoothstep(1.02, .1, l.y); // shade from the upper lid
    vec3 lit = c * (around(n) * 1.15 + uSunColor * clamp(dot(n, uSun) * .6 + .4, 0., 1.) * open * .5) * lid;
    // Light that fell in from the other side of the eye glows in the iris.
    lit += iris * .5 * clamp(-l.y * .8 + .15, 0., 1.) * smoothstep(.8, .45, r) * smoothstep(uPupil, uPupil + .12, r);
    vec3 m = reflect(-v, n); float f = .035 + .965 * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
    lit += surround(m, 2.2) * f * 1.5 * smoothstep(1., .3, l.y + .1);
    // The window of sky every living eye carries.
    vec3 k = normalize(v + uCamUp * .55 - uCamSide * .42), k2 = normalize(v - uCamUp * .5 + uCamSide * .4);
    lit += vec3(1., .98, .94) * smoothstep(.9835, .9905, dot(n, normalize(k + v * .35))) * 2.2;
    lit += vec3(.7, .8, .9) * smoothstep(.985, .999, dot(n, normalize(k2 + v * .6))) * .22;
    lit += uSunColor * pow(max(dot(n, normalize(uSun + v)), 0.), 420.) * open * 1.6;
    o = vec4(film(lit), 1.);
  }
`;

const DEPTH_V = /* glsl */ `
  ${SKINNING}
  in vec4 flow, bones, weights, tone, coat, more;
  void main() { mat4 m = boneMix(bones, weights); vec3 n = normalize(mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * vec4((m * vec4(position, 1.)).xyz + n * coat.x * .018, 1.); }
`;

/** Builds all of him. `bones` is the skeleton's own list of numbers, read every frame. */
export async function body(data, bones, onPart) {
  const { head, a } = data, group = new T.Group(), shared = { ...light, ...coat, uBones: { value: bones } };
  const raw = (v, f, more = {}, o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: v.replace("precision highp float;", ""), fragmentShader: f, uniforms: { ...shared, ...more }, ...o });
  const at = (arr, n, unit = true) => new T.BufferAttribute(arr, n, unit);

  const g = new T.BufferGeometry();
  g.setAttribute("position", at(a.position, 3, false)); g.setAttribute("normal", at(a.normal, 4)); g.setAttribute("flow", at(a.flow, 4));
  g.setAttribute("bones", at(a.bones, 4, false)); g.setAttribute("weights", at(a.weights, 4));
  for (const k of ["tone", "coat", "more"]) g.setAttribute(k, at(a[k], 4));
  g.setIndex(at(a.index, 1, false));
  const lines = (list) => list.flatMap((k) => [new T.Vector4(...k.slice(0, 4)), new T.Vector4(...k.slice(4))]);
  const skinMat = raw(SKIN_V, SKIN_F.replaceAll("CREASES", head.creases.length).replaceAll("PADS", head.pads.length), { uCrease: { value: lines(head.creases) }, uPad: { value: lines(head.pads) }, uCollar: { value: new T.Color("#a3261d") }, uWet: { value: 1 } }, { side: T.DoubleSide });
  const skin = new T.Mesh(g, skinMat);
  const shadow = new T.Mesh(g, raw(DEPTH_V, "precision lowp float; out vec4 o; void main() { o = vec4(1.); }", {}, { side: T.DoubleSide }));

  const hair = { uWide: { value: 1 }, uDrag: { value: new T.Vector3() }, uHand: { value: new T.Vector4(0, 0, 0, 0.09) }, uStroke: { value: new T.Vector4() } };
  const sets = (await grow(data, onPart)).map(({ n, o }, i) => {
    const q = new T.InstancedBufferGeometry(), r = ribbon(i ? 3 : 2);
    q.setAttribute("position", new T.BufferAttribute(r.p, 3)); q.setIndex(r.i);
    for (const [k, arr] of Object.entries(o)) q.setAttribute(k, new T.InstancedBufferAttribute(arr, k === "iRoot" ? 3 : 4, k !== "iRoot" && k !== "iBone"));
    q.instanceCount = n;
    return { n, mesh: new T.Mesh(q, raw(HAIR, PLAIN, hair, { side: T.DoubleSide })) };
  });

  const ball = new T.SphereGeometry(head.eye.r, 40, 28); // turned so that z looks out
  ball.rotateX(Math.PI / 2);
  const two = new T.BufferGeometry(), E = ball.attributes, k = E.position.count;
  const twice = (arr) => { const r = new Float32Array(arr.length * 2); r.set(arr); r.set(arr, arr.length); return r; };
  two.setAttribute("position", new T.BufferAttribute(twice(E.position.array), 3)); two.setAttribute("normal", new T.BufferAttribute(twice(E.normal.array), 3));
  two.setAttribute("side", new T.BufferAttribute(new Float32Array(k * 2).map((_, i) => (i < k ? 0 : 1)), 1));
  two.setIndex([...ball.index.array, ...[...ball.index.array].map((i) => i + k)]);
  const turn = [new T.Matrix4(), new T.Matrix4()];
  const eyeMat = raw(EYE_V, EYE_F, { uTurn: { value: turn }, uPupil: { value: 0.36 }, uIris: { value: new T.Color("#5e2f12") }, uCamUp: { value: new T.Vector3(0, 1, 0) }, uCamSide: { value: new T.Vector3(1, 0, 0) } });
  const eyes = new T.Mesh(two, eyeMat);

  for (const m of [skin, shadow, eyes, ...sets.map((s) => s.mesh)]) m.frustumCulled = false;
  group.add(skin, eyes, ...sets.map((s) => s.mesh));
  return {
    group, shadow, skin: skinMat, eye: eyeMat, turn, hair, hairs: sets[0].n + sets[1].n,
    /** How much of the coat to draw, from a third to all of it. Fewer hairs are drawn wider. */
    thick(part) { for (const s of sets) s.mesh.geometry.instanceCount = Math.round(s.n * part); hair.uWide.value = Math.pow(part, -0.5); },
  };
}
