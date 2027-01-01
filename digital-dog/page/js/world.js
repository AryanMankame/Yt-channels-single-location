// The meadow: what is far away (painted once into a picture), the ground, the
// grass that bends under his paws, a few daisies and dust in the sun.
import * as T from "three";
import { light, LIGHT } from "./light.js";

const PASS = "out vec2 at; void main() { at = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }";
const WHERE = /* glsl */ `
  uniform sampler2D uSurround;
  vec2 whereAround(vec3 d) { return vec2(atan(d.x, d.z) * .15915 + .5, clamp(asin(clamp(d.y, -1., 1.)) / 1.9 + .28, .004, .996)); }
`;
/** Patches of the meadow: some lush, some dry. Blades and ground agree on them. */
const PATCH = /* glsl */ `
  vec3 patchOf(vec2 p) { float a = noise(p * .9), b = noise(p * 3.1 + 7.), c = noise(p * .23 + 3.); return vec3(a * .6 + b * .4, b, c); }
`;

const AFAR = /* glsl */ `
  ${LIGHT}
  in vec2 at; out vec4 o;
  const vec3 HAZE = vec3(.98, .87, .62);
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.3; a *= .5; } return s; }
  void main() {
    float az = (at.x - .5) * 6.28318, e = (at.y - .28) * 1.9;
    vec3 d = vec3(sin(az) * cos(e), sin(e), cos(az) * cos(e));
    vec2 ring = vec2(sin(az), cos(az)), wall = vec2(az, e);
    float s = max(dot(d, uSun), 0.), near = pow(max(dot(ring, normalize(uSun.xz)) * .5 + .5, 0.), 2.);

    vec3 c = mix(vec3(1.02, .93, .76), vec3(.56, .75, .93), smoothstep(.0, .36, e));
    c = mix(c, vec3(.22, .46, .8), smoothstep(.25, 1.2, e));
    float cloud = fbm(ring * 2.2 * (1.2 - e * .5) + vec2(e * 5., 3.));
    c = mix(c, vec3(1.1, 1.04, .97), smoothstep(.45, .8, cloud) * smoothstep(.04, .22, e) * .75);
    c += vec3(1.1, .75, .4) * (.14 * pow(s, 4.) + .45 * pow(s, 26.) + 3. * pow(s, 420.));

    // Far hills, blue with distance.
    float h = .07 + .05 * fbm(ring * 1.6 + 4.);
    c = mix(c, mix(vec3(.3, .42, .42), HAZE, .35 + .3 * near), smoothstep(.02, -.02, e - h));

    float gaps = 0.;
    // Trees, back to front. Round crowns, open places between them.
    for (int i = 0; i < 3; i++) {
      float k = float(i), f = 7. - k * 2.;
      float clump = fbm(ring * f + k * 31.), crown = .45 * clump + .55 * pow(noise(ring * f * 1.7 + k * 5.), .7);
      float gap = smoothstep(.34, .58, noise(ring * (2.4 + k * .5) + k * 11.));
      h = (.03 + k * .012) + (.1 + k * .06) * crown * gap;
      float soft = .03 + k * .008, inside = smoothstep(soft, -soft, e - h), up = clamp(e / max(h, .01), 0., 1.);
      float leaf = fbm(wall * vec2(13., 17.) + k * 9.), lump = noise(wall * vec2(7., 9.) + k * 3.);
      vec3 green = mix(vec3(.028, .07, .022), vec3(.13, .24, .05), smoothstep(.25, .75, leaf * .6 + lump * .5) * (.35 + .65 * up));
      green += vec3(.34, .36, .07) * smoothstep(.5, .85, lump + leaf * .3) * up * (.3 + near * .5);
      green = mix(green, HAZE * vec3(.62, .78, .5), .3 - k * .1 + near * .12);
      c = mix(c, green, inside);
      gaps = mix(gaps, smoothstep(.1, .5, up) * smoothstep(1.25, .7, up) * (.3 + .7 * near), inside); // where sun comes through
    }
    // The field running up to them.
    float row = fbm(vec2(az * 5., e * 60.)), patch_ = fbm(ring * 5. + e * 9.);
    vec3 field = mix(vec3(.16, .25, .05), vec3(.34, .36, .085), smoothstep(.3, .7, patch_ * .6 + row * .4));
    field = mix(field, HAZE * vec3(.6, .66, .32), smoothstep(-.12, .0, e) * (.3 + .3 * near));
    float low = smoothstep(.014, -.014, e); c = mix(c, field, low);
    o = vec4(c, gaps * (1. - low));
  }
`;

const DOME_V = "out vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }";
const DOME_F = /* glsl */ `
  ${LIGHT} ${WHERE}
  in vec3 d; out vec4 o;
  /** Points of light far out of focus: soft discs, each in its own square of a grid. */
  float dots(vec2 p, float few, float seed) {
    vec2 i = floor(p), f = fract(p); float k = hash(i + seed); if (k > few) return 0.;
    vec2 c = .34 + .32 * vec2(hash(i + seed + 3.), hash(i + seed + 8.)); float r = mix(.14, .3, hash(i + seed + 5.)), l = length(f - c);
    return smoothstep(r, r * .9, l) * mix(.72, 1., smoothstep(r * .5, r, l)) * mix(.3, 1., hash(i + seed + 13.)) * (.8 + .2 * sin(uTime * (.5 + k) + k * 90.));
  }
  void main() {
    vec3 n = normalize(d); vec4 s = textureLod(uSurround, whereAround(n), 0.); vec3 c = s.rgb;
    vec2 w = vec2(atan(n.x, n.z), asin(n.y));
    c += vec3(1.15, .98, .55) * s.a * (.5 * dots(w * 15., .5, 3.) + .42 * dots(w * 21. + 5., .5, 29.) + .3 * dots(w * 31. + 9., .45, 57.));
    o = vec4(film(c) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
  }
`;

const GROUND_V = "out vec3 p; void main() { p = vec3(position.x, 0., position.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }";
const GROUND_F = /* glsl */ `
  ${LIGHT} ${WHERE} ${PATCH}
  in vec3 p; out vec4 o; uniform vec2 uFocus;
  void main() {
    vec3 v = p - uEye; float far = length(v.xz);
    vec3 k = patchOf(p.xz);
    float fine = noise(p.xz * 46.) * .5 + noise(p.xz * 110.) * .5, rough = noise(p.xz * vec2(9., 5.)) * .5 + noise(p.xz * vec2(21., 11.)) * .5;
    float close = smoothstep(2.2, 1.1, length(p.xz - uFocus));
    // Under the blades: earth and old grass. Beyond them: what many blades look like together.
    vec3 under_ = mix(vec3(.045, .062, .012), vec3(.15, .18, .04), fine * .5 + k.x * .3);
    vec3 over = mix(vec3(.1, .15, .024), vec3(.27, .31, .06), clamp(rough * .75 + k.x * .6 - .12, 0., 1.)); over = mix(over, vec3(.36, .3, .11), k.z * k.y * .5);
    vec3 c = mix(over, under_, close);
    float open = sunAt(p, 7.);
    // Where he stands, less light gets in between the blades.
    float under = 1.;
    for (int i = 0; i < 7; i++) { float r = uFeet[i].w; under *= 1. - .6 * smoothstep(r * 1.5, r * .2, length(p.xz - uFeet[i].xz)) * smoothstep(.16, .02, uFeet[i].y); }
    vec3 l = c * (around(vec3(0, 1, 0)) * under * 1.1 + uSunColor * uSun.y * mix(.3, 1., open) * mix(.62, .8, close));
    vec3 away = textureLod(uSurround, whereAround(normalize(v)), 0.).rgb;
    l = mix(l, away, smoothstep(5., 15., far));
    o = vec4(film(l), 1.);
  }
`;

const GRASS_V = /* glsl */ `
  ${LIGHT} ${PATCH}
  in vec4 iSeed; in vec4 iLuck;
  uniform vec2 uFocus; uniform float uTile, uInner, uTall, uThin;
  out vec3 vColor;
  void main() {
    float t = position.y;
    vec2 cell = iSeed.xy * uTile, root = cell + uTile * floor((uFocus - cell) / uTile + .5);
    float keep = smoothstep(.5, .3, length(root - uFocus) / uTile) * smoothstep(uInner * .3, uInner * .5, length(root - uFocus) + .001 + (uInner > 0. ? 0. : 9.));
    vec3 k = patchOf(root);
    float a = iSeed.z * 6.28318 + position.z * 2.4, tall = uTall * mix(.55, 1.25, iSeed.w) * mix(.75, 1.2, k.x) * keep;
    vec2 face = vec2(cos(a), sin(a)), lean = vec2(-face.y, face.x) * mix(.15, .75, iLuck.x) + (iLuck.yz - .5) * .3;
    root += (vec2(fract(iLuck.w * 7.3 + position.z * .37), fract(iLuck.w * 3.7 + position.z * .61)) - .5) * (position.z > 0. ? uThin * 20. : 0.);

    float gust = noise(root * 1.1 - uTime * vec2(.55, .3)) * noise(root * .4 + uTime * .2);
    lean += uBreeze * (gust * .85 + .06 * sin(uTime * 3.1 + iSeed.z * 40.)) ;
    float press = 0.;
    for (int i = 0; i < 7; i++) {
      vec4 f = uFeet[i]; vec2 d = root - f.xz; float n = length(d), low = smoothstep(.14, .03, f.y);
      float w = smoothstep(f.w * 1.35, f.w * .55, n) * low; press = max(press, w); lean += d / max(n, .01) * w * 1.5;
    }
    tall *= 1. - press * .62;
    vec3 p = vec3(root.x, 0., root.y);
    float bend = t * t;
    p.xz += lean * tall * bend; p.y += tall * (t - bend * min(.55, dot(lean, lean) * .5));
    float away = distance(uEye, vec3(root.x, .03, root.y));
    float w = max(uThin * (1. - t * t * .9), away * uPixel * .5 * step(t, .9));
    p.xz += face * position.x * w;

    vec3 v = normalize(uEye - p);
    float open = sunAt(vec3(root.x, .035, root.y) + uSun * .01, 4.);
    vec3 green = mix(vec3(.16, .235, .038), vec3(.31, .345, .075), k.x * .7 + iLuck.y * .3);
    green = mix(green, vec3(.5, .4, .16), clamp(k.z * k.y * .55 + step(.93, iLuck.z) * .6, 0., .8));
    float under = 1.; for (int i = 0; i < 7; i++) under *= 1. - .5 * smoothstep(uFeet[i].w * 1.6, uFeet[i].w * .3, length(root - uFeet[i].xz)) * smoothstep(.16, .02, uFeet[i].y);
    vec3 N = normalize(vec3(lean.x * .6, 1., lean.y * .6));
    float glow = pow(clamp(dot(-v, uSun) * .5 + .5, 0., 1.), 3.);
    float depth = mix(mix(.16, .66, smoothstep(.9, 2.1, length(root - uFocus))), 1., smoothstep(0., .8, t));
    vec3 l = green * depth * (around(N) * 1.05 * under + uSunColor * open * (.5 * max(dot(N, uSun), 0.) + glow * 1.05 * t));
    l += uSunColor * open * .05 * pow(max(dot(normalize(uSun + v), N), 0.), 18.) * t;
    vColor = film(l);
    gl_Position = keep < .14 ? vec4(0., 0., 9., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`;
const PLAIN = "precision mediump float; in vec3 vColor; out vec4 o; void main() { o = vec4(vColor, 1.); }";

const DAISY_V = /* glsl */ `
  ${LIGHT}
  in vec4 iSeed; uniform vec2 uFocus; uniform float uTile;
  out vec2 q; out vec3 vLight; out float vLuck;
  void main() {
    vec2 cell = iSeed.xy * uTile, root = cell + uTile * floor((uFocus - cell) / uTile + .5), off = abs(root - uFocus);
    float keep = smoothstep(.5, .42, max(off.x, off.y) / uTile), press = 0.;
    for (int i = 0; i < 7; i++) press = max(press, smoothstep(uFeet[i].w * 1.5, uFeet[i].w * .6, length(root - uFeet[i].xz)) * smoothstep(.14, .03, uFeet[i].y));
    float high = mix(.055, .1, iSeed.w) * (1. - press * .8), r = mix(.008, .0125, iSeed.z) * keep;
    vec2 sway = uBreeze * (.01 + .012 * sin(uTime * 1.7 + iSeed.x * 50.)) + (iSeed.zw - .5) * .5;
    vec3 n = normalize(vec3(sway.x * 2., 1., sway.y * 2. + .25)), x = normalize(cross(n, vec3(0, .1, 1))), y = cross(n, x);
    vec3 p = vec3(root.x + sway.x * .06, high, root.y + sway.y * .06) + (x * position.x + y * position.y) * r;
    q = position.xy; vLuck = iSeed.z;
    vLight = around(n) * 1.1 + uSunColor * (max(dot(n, uSun), 0.) * .5 + .25) * sunAt(vec3(root.x, high, root.y), 4.);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }
`;
const DAISY_F = /* glsl */ `
  ${LIGHT}
  in vec2 q; in vec3 vLight; in float vLuck; out vec4 o;
  void main() {
    float r = length(q), a = atan(q.y, q.x), petal = .68 + .3 * abs(cos(a * 6.5 + vLuck * 9.));
    if (r > petal) discard;
    vec3 c = mix(vec3(.86, .85, .82), vec3(.9, .55, .05), smoothstep(.33, .27, r)) * mix(.75, 1., smoothstep(.25, .6, r) + step(r, .28));
    o = vec4(film(c * vLight * .8), 1.);
  }
`;

const DUST_V = /* glsl */ `
  ${LIGHT}
  in vec4 iSeed; uniform vec2 uFocus; uniform float uScale; out float vA;
  void main() {
    vec3 p = vec3(iSeed.x * 3., iSeed.y * 1.1, iSeed.z * 3.) + vec3(sin(uTime * .21 + iSeed.w * 30.), sin(uTime * .17 + iSeed.x * 40.) * .5, cos(uTime * .19 + iSeed.z * 20.)) * .16 + vec3(uTime * .03, 0., 0.);
    p.xz = mod(p.xz - uFocus + 1.5, 3.) - 1.5 + uFocus; p.y = mod(p.y + uTime * .012 * (iSeed.w + .3), 1.1) + .05;
    vec4 c = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * c;
    gl_PointSize = uScale * mix(.006, .016, iSeed.w) / -c.z;
    vec3 v = normalize(uEye - p); float back = pow(clamp(dot(-v, uSun) * .5 + .5, 0., 1.), 4.);
    vA = back * (.35 + .35 * sin(uTime * 1.1 + iSeed.w * 60.)) * smoothstep(1.5, 1.1, max(abs(p.x - uFocus.x), abs(p.z - uFocus.y)));
  }
`;
const DUST_F = "precision mediump float; in float vA; out vec4 o; void main() { float r = length(gl_PointCoord - .5) * 2.; o = vec4(vec3(1., .88, .6), 1.) * vA * smoothstep(1., .1, r) * .8; }";

const mat = (v, f, u = {}, o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: v, fragmentShader: f, uniforms: { ...light, ...u }, ...o });
const seeds = (n, k) => { let a = k * 9973; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; for (let i = 0; i < 9; i++) r(); return new Float32Array(n * 4).map(r); };

/** One blade, or a tuft of several. x is the edge, y root to tip, z which blade. */
function blades(n, bends) {
  const p = [], i = [];
  for (let b = 0; b < n; b++) {
    const o = p.length / 3;
    for (let k = 0; k < bends; k++) p.push(-1, k / bends, b, 1, k / bends, b);
    p.push(0, 1, b);
    for (let k = 0; k < bends - 1; k++) i.push(o + k * 2, o + k * 2 + 1, o + k * 2 + 2, o + k * 2 + 1, o + k * 2 + 3, o + k * 2 + 2);
    i.push(o + bends * 2 - 2, o + bends * 2 - 1, o + bends * 2);
  }
  return { p: new Float32Array(p), i };
}

export function meadow(renderer) {
  const group = new T.Group(), focus = { value: new T.Vector2() };
  // Paint what is far away, once.
  const fine = renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  const far = new T.WebGLRenderTarget(2048, 640, { type: fine ? T.HalfFloatType : T.UnsignedByteType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, depthBuffer: false });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat(PASS, AFAR, { uSurround: { value: null }, uShadow: { value: null } }, { depthTest: false, depthWrite: false })); quad.frustumCulled = false;
  const s = new T.Scene(); s.add(quad); renderer.setRenderTarget(far); renderer.render(s, new T.Camera()); renderer.setRenderTarget(null);
  light.uSurround.value = far.texture;

  const dome = new T.Mesh(new T.SphereGeometry(30, 48, 24), mat(DOME_V, DOME_F, {}, { side: T.BackSide, depthWrite: false })); dome.renderOrder = 5;
  const ground = new T.Mesh(new T.CircleGeometry(60, 64).rotateX(-Math.PI / 2), mat(GROUND_V, GROUND_F, { uFocus: focus })); ground.renderOrder = 4;

  const patches = [
    { n: 42000, tile: 4, inner: 0, tall: 0.058, thin: 0.0024, of: 1, bends: 2 },
    { n: 17000, tile: 11, inner: 2.9, tall: 0.062, thin: 0.0042, of: 5, bends: 2 },
  ].map((o, k) => {
    const g = new T.InstancedBufferGeometry(), b = blades(o.of, o.bends);
    g.setAttribute("position", new T.BufferAttribute(b.p, 3)); g.setIndex(b.i);
    g.setAttribute("iSeed", new T.InstancedBufferAttribute(seeds(o.n, k + 1), 4)); g.setAttribute("iLuck", new T.InstancedBufferAttribute(seeds(o.n, k + 11), 4));
    g.instanceCount = o.n;
    const m = new T.Mesh(g, mat(GRASS_V, PLAIN, { uFocus: focus, uTile: { value: o.tile }, uInner: { value: o.inner }, uTall: { value: o.tall }, uThin: { value: o.thin } }, { side: T.DoubleSide }));
    m.userData = o; m.renderOrder = 2; return m;
  });

  const many = (n, geo, v, f, u, o, k) => { const g = new T.InstancedBufferGeometry(); g.setAttribute("position", geo.attributes.position); if (geo.index) g.setIndex(geo.index); g.setAttribute("iSeed", new T.InstancedBufferAttribute(seeds(n, k), 4)); g.instanceCount = n; return new T.Mesh(g, mat(v, f, u, o)); };
  const daisies = many(230, new T.PlaneGeometry(2, 2), DAISY_V, DAISY_F, { uFocus: focus, uTile: { value: 6 } }, { side: T.DoubleSide }, 21); daisies.renderOrder = 3;
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute("position", new T.BufferAttribute(new Float32Array(60 * 3), 3)); dustGeo.setAttribute("iSeed", new T.BufferAttribute(seeds(60, 31), 4));
  const scale = { value: 1000 };
  const dust = new T.Points(dustGeo, mat(DUST_V, DUST_F, { uFocus: focus, uScale: scale }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); dust.renderOrder = 9;

  for (const m of [dome, ground, ...patches, daisies, dust]) { m.frustumCulled = false; group.add(m); }
  return {
    group, focus: focus.value, scale,
    thick(part) { for (const m of patches) { m.geometry.instanceCount = Math.round(m.userData.n * part); m.material.uniforms.uThin.value = m.userData.thin * Math.pow(part, -0.45); } },
  };
}
