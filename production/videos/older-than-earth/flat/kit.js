// Shared look for the long film: the gold / heaviest-atom Shorts style in 16:9.
// Black background, simple bright shapes, captions at the top (grey -> white, blue box on key words), pill labels, element cards, red crosses.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { THREE };
export const VERT = !!window.VERT, W = VERT ? 1080 : 1920, H = VERT ? 1920 : 1080, FPS = 30; // VERT = a Short (index.html?part=s1)
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (t, a, b) => sm((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, win = (t, a, b, f = 0.25) => seg(t, a, a + f) * (1 - seg(t, b - f, b));
export const back = (t, a, d = .6) => seg(t, a, a + d); // things ease in, no popping
export function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const C = { white: '#FFFFFF', dim: '#9AA0A6', box: '#3B82F6', chip: 'rgba(17,24,39,0.86)', cyan: '#38BDF8', amber: '#F59E0B', gold: '#F5C451', red: '#EF4444', green: '#22C55E', bone: '#F1E9D8' };
export const FONT = '"Inter","Helvetica Neue",Arial,sans-serif', MONO = '"JetBrains Mono","DejaVu Sans Mono",monospace';

export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
export const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = .7;
export const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 500);
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-4, 5, 5); scene.add(key); scene.add(new THREE.AmbientLight(0x404a60, .7));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const cam = (px, py, pz, lx = 0, ly = 0, lz = 0) => { camera.position.set(px, py, pz); camera.lookAt(lx, ly, lz); camera.updateMatrixWorld(); };
export const toScreen = (v) => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

export function glowTex(inner, outer) { // smooth round glow, half-float so that big ones show no blocks
  const N = 256, p = (c) => { const [r, g, b, a] = c.match(/[\d.]+/g).map(Number), q = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); return [q.r, q.g, q.b, a]; }, A = p(inner), B = p(outer), d = new Uint16Array(N * N * 4), h = THREE.DataUtils.toHalfFloat; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x - 127.5, y - 127.5) / 127.5, i = (y * N + x) * 4, k = r < .25 ? r / .25 : 1, f = r < .25 ? 1 : Math.max(0, (1 - r) / .75); for (let j = 0; j < 3; j++) d[i + j] = h(A[j] + (B[j] - A[j]) * k); d[i + 3] = h((A[3] + (B[3] - A[3]) * k) * f); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
export const TEX = { dot: glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0.35)'), blue: glowTex('rgba(140,200,255,.55)', 'rgba(60,140,255,.22)'), gold: glowTex('rgba(255,248,215,1)', 'rgba(255,180,60,.5)'), fire: glowTex('rgba(255,190,110,.7)', 'rgba(255,90,20,.28)') };
export const sprite = (tex, s, parent = scene) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.scale.setScalar(s); parent.add(m); return m; };
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .4, metalness: .05, ...o });
export const mesh = (geo, mat, parent = scene, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
export const group = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
export function pts(n, size, color, parent = scene, tex = TEX.dot) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const vc = Array.isArray(color); if (vc) { const c = new Float32Array(n * 3), q = color.map((x) => new THREE.Color(x)), R = rng(77); for (let i = 0; i < n; i++) q[Math.floor(R() * q.length)].toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size, map: tex, color: vc ? '#fff' : color, vertexColors: vc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.a = g.attributes.position.array; m.up = () => { g.attributes.position.needsUpdate = true; }; parent.add(m); return m; }
export const stars = (() => { const R = rng(11), n = 1800, m = pts(n, .6, '#bfd4ff'); for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.283, r = 120 + R() * 80, s = Math.sqrt(1 - u * u); m.a.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3); } m.up(); return m; })();

// ---------- the body (y up, feet at 0, 1.75 high, faces +z) ----------
const dec = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Uint16Array(u.buffer); };
const pos = (d, sx = 1) => { const q = dec(d.v), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = (d.lo[i % 3] + q[i] * d.s) * (i % 3 ? 1 : sx); return p; };
const geo = (d, sx = 1) => { const g = new THREE.BufferGeometry(), ix = dec(d.i); if (sx < 0) for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } g.setAttribute('position', new THREE.BufferAttribute(pos(d, sx), 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); return g; };
const HD = HUMAN_DATA; let bodyGeo;
export const bodyShape = () => (bodyGeo ||= geo(HD.body));
export const rimMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 1 }, uB: { value: .035 } }, vertexShader: 'varying vec3 n,e; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; e=-m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform vec3 uC; uniform float uA,uB; varying vec3 n,e; void main(){ float v=abs(dot(normalize(n),normalize(e))), f=pow(1.-v,2.); gl_FragColor=vec4((uC*(uB+1.25*f)+vec3(.5)*pow(f,3.))*uA,1.); \n#include <colorspace_fragment>\n }' });
export function body(parent = scene) { const g = group(parent), mat = rimMat('#2f8dff'), pre = mat.clone(); pre.colorWrite = false; pre.depthWrite = true; mesh(bodyShape(), pre, g).renderOrder = 2; /* only the outside of the body shows */ g.shell = mesh(bodyShape(), mat, g); g.shell.renderOrder = 3; g.mat = mat; return g; }
export function bones(parent) { const g = group(parent), m = g.mat = std(C.bone, { emissive: '#fff2d8', emissiveIntensity: .12, roughness: .5, transparent: true }); for (const [n, d] of Object.entries(HD.bones)) { if (n === 'heart') continue; for (const sx of n.endsWith('L') ? [1, -1] : [1]) mesh(geo(d, sx), m, g); } return g; }
export function blood(parent) { const g = group(parent), d = HD.vessels, p = pos(d), pa = dec(d.p), r = dec(d.r), dd = dec(d.d), n = r.length, S = 5, P = [], Q = [], ix = []; const t = V(), u = V(), v = V(), a = V(), b = V();
  for (let i = 0; i < n; i++) { const k = i ? pa[i] : 1; a.fromArray(p, i * 3); b.fromArray(p, k * 3); t.subVectors(a, b).normalize(); u.set(.31, .2, 1); u.addScaledVector(t, -u.dot(t)).normalize(); v.crossVectors(t, u); for (let j = 0; j < S; j++) { const q = j / S * 6.2832, c = Math.cos(q) * r[i] * 1.5e-6, s = Math.sin(q) * r[i] * 1.5e-6; P.push(a.x + u.x * c + v.x * s, a.y + u.y * c + v.y * s, a.z + u.z * c + v.z * s); Q.push(dd[i] / 3e4); if (i) { const x = pa[i] * S, y = i * S, z = (j + 1) % S; ix.push(x + j, y + j, y + z, x + j, y + z, x + z); } } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('d', new THREE.Float32BufferAttribute(Q, 1)); q.setIndex(ix);
  g.mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uW: { value: 0 }, uT: { value: 0 } }, vertexShader: 'attribute float d; varying float q; void main(){ q=d; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uW,uT; varying float q; void main(){ float l=smoothstep(0.,.06,uW-q); if(l<.02) discard; float p=pow(.5+.5*sin(q*24.-uT*8.),6.); gl_FragColor=vec4(mix(vec3(.75,.05,.05),vec3(1.,.38,.30),p)*l,1.); }' });
  mesh(q, g.mat, g); g.heart = mesh(geo(HD.bones.heart), std('#ef4444', { emissive: '#ef2222', emissiveIntensity: .5 }), g); return g; }
export function bodyDots(n, parent, size = .035, color = ['#38BDF8', '#7cc8ff', '#ffffff', '#F5C451']) { const A = pos(HD.pts.in), B = pos(HD.pts.skin), m = pts(n, size, color, parent), R = rng(5), h = Math.floor(n / 2), o = m.home = new Float32Array(n * 3), f = m.dir = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const S = i < h ? A : B, k = Math.floor((i < h ? i / h : (i - h) / (n - h)) * (S.length / 3 - 1)) * 3; o.set([S[k], S[k + 1], S[k + 2]], i * 3); const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u); f.set([s * Math.cos(a), u, s * Math.sin(a), R()], i * 4); } m.a.set(o); m.up(); return m; }

// ---------- 2D overlay ----------
export const ui = document.getElementById('ui').getContext('2d');
export function chip(text, x, y, a, { accent = C.cyan, at, mono = false, size = 38 } = {}) { // x = centre. `at` = [x,y] the thing it points to
  if (a <= 0) return; ui.save(); ui.globalAlpha = Math.min(1, a); ui.font = `600 ${size}px ${mono ? MONO : FONT}`; const w = ui.measureText(text).width + 52, h = size * 1.85, s = lerp(.85, 1, a), bx = clamp(x - w / 2, 50, W - 50 - w);
  if (at) { ui.strokeStyle = 'rgba(255,255,255,.75)'; ui.lineWidth = 2.5; ui.beginPath(); ui.moveTo(...at); ui.lineTo(clamp(at[0], bx + 20, bx + w - 20), y); ui.stroke(); ui.fillStyle = '#fff'; ui.beginPath(); ui.arc(at[0], at[1], 7, 0, 7); ui.fill(); }
  ui.translate(bx + w / 2, y); ui.scale(s, s); ui.fillStyle = C.chip; ui.beginPath(); ui.roundRect(-w / 2, -h / 2, w, h, h / 2); ui.fill(); ui.strokeStyle = accent; ui.lineWidth = 2.5; ui.stroke(); ui.fillStyle = '#fff'; ui.textAlign = 'center'; ui.textBaseline = 'middle'; ui.fillText(text, 0, 2); ui.restore(); }
export function cross(x, y, a, r = 58) { if (a <= 0) return; ui.save(); ui.globalAlpha = Math.min(1, a); ui.translate(x, y); const s = lerp(1.7, 1, Math.min(1, a)) * r / 58; ui.scale(s, s); ui.fillStyle = C.red; ui.beginPath(); ui.arc(0, 0, 58, 0, 7); ui.fill(); ui.strokeStyle = '#fff'; ui.lineWidth = 14; ui.lineCap = 'round'; ui.beginPath(); ui.moveTo(-20, -20); ui.lineTo(20, 20); ui.moveTo(20, -20); ui.lineTo(-20, 20); ui.stroke(); ui.restore(); }
export function big(s, x, y, a, size = 110, col = C.gold, font = FONT) { if (a <= 0) return; ui.save(); ui.globalAlpha = Math.min(1, a); ui.font = `800 ${size}px ${font}`; ui.textAlign = 'center'; ui.textBaseline = 'middle'; ui.shadowColor = 'rgba(0,0,0,.8)'; ui.shadowBlur = 26; ui.fillStyle = col; const k = lerp(.8, 1, a); ui.translate(x, y); ui.scale(k, k); ui.fillText(s, 0, 0); ui.restore(); }
export function card(sym, z, name, x, y, a, col, dim = 0) { if (a <= 0) return; ui.save(); ui.globalAlpha = Math.min(1, a) * (1 - .45 * dim); const w = 330, h = 374, s = lerp(.7, 1, a); ui.translate(x, y); ui.scale(s, s); ui.fillStyle = 'rgba(17,24,39,.92)'; ui.beginPath(); ui.roundRect(-w / 2, -h / 2, w, h, 26); ui.fill(); ui.strokeStyle = col; ui.lineWidth = 5; ui.stroke(); ui.fillStyle = '#fff'; ui.font = `600 44px ${MONO}`; ui.fillText(String(z), -w / 2 + 26, -h / 2 + 58); ui.font = `800 154px ${FONT}`; ui.textAlign = 'center'; ui.fillStyle = col; ui.fillText(sym, 0, 46); ui.font = `600 42px ${FONT}`; ui.fillStyle = '#fff'; ui.fillText(name, 0, h / 2 - 36); ui.restore(); }
let WORDS = [], CH = [], T0 = 0, END = 1;
function captions(t) {
  const T = t + T0; let i = 0; CH.forEach((c, k) => { if (WORDS[c[0]].a - .06 <= T) i = k; }); const c = CH[i], e = WORDS[c.at(-1)].b, gone = seg(T, e + .55, e + .85); if (gone >= 1) return;
  ui.save(); ui.font = `800 ${VERT ? 78 : 68}px ${FONT}`; ui.textBaseline = 'middle'; const sp = 20, w = c.map((k) => ui.measureText(WORDS[k].w).width); let x = W / 2 - (w.reduce((a, b) => a + b, 0) + sp * (c.length - 1)) / 2; const y = VERT ? 400 : 104;
  c.forEach((k, j) => { const q = WORDS[k], on = T >= q.a, s = 1; ui.save(); ui.shadowColor = 'rgba(0,0,0,.8)'; ui.shadowBlur = 18; ui.fillStyle = on ? C.white : C.dim; ui.globalAlpha = (on ? 1 : .8) * (1 - gone); ui.translate(x + w[j] / 2, y); ui.scale(s, s); ui.fillText(q.w, -w[j] / 2, 0); ui.restore();
    if (q.box && on) { const a = seg(T, q.a, q.a + .15), bw = w[j] + 26, bx = x - 13, by = y - 46; ui.save(); ui.globalAlpha = a * (1 - gone); ui.strokeStyle = C.box; ui.lineWidth = 3; ui.strokeRect(bx, by, bw, 90); ui.fillStyle = '#fff'; for (const [px, py] of [[bx, by], [bx + bw, by], [bx, by + 90], [bx + bw, by + 90]]) { ui.fillRect(px - 7, py - 7, 14, 14); ui.strokeRect(px - 7, py - 7, 14, 14); } ui.restore(); } x += w[j] + sp; }); ui.restore(); }

// ---------- parts ----------
let SHOTS = [], ALL = [], CUES = [];
export async function init(n) { const [w, p] = await Promise.all([fetch(VERT ? `../audio/${n}.json` : '../audio/paced.json').then((r) => r.json())]).then(([q]) => [q.words, q.parts]); T0 = p['part' + n][0]; END = (p['part' + (n + 1)] || [p['part' + n][1] + 1])[0] - T0; WORDS = w.filter((x) => x.part === n); await document.fonts.ready; }
// at('it isn’t the iron', 3): when the 4th word of that phrase starts, in seconds of this part. Use it for every cue, so a new voice only needs new word times.
const plain = (x) => x.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' -]/g, '');
export function at(phrase, k = 0) { const p = plain(phrase).split(' '), i = WORDS.findIndex((_, i) => p.every((q, j) => WORDS[i + j] && plain(WORDS[i + j].w) === q)); if (i < 0) throw new Error('not in the script: ' + phrase); return WORDS[i + k].a - T0; }
// boxes: one key word per caption, written as "word" or "word#2" (second time it is said). notes: shots show "Conceptual illustration" unless note:false
export function part({ tail = 0, boxes, breaks = [], things, shots, cues }) {
  const seen = {}; WORDS.forEach((q) => { const k = q.w.toLowerCase().replace(/[^a-z0-9'-]/g, ''); seen[k] = (seen[k] || 0) + 1; q.box = boxes.includes(seen[k] > 1 ? `${k}#${seen[k]}` : k); });
  let c = []; WORDS.forEach((q, i) => { c.push(i); const nx = WORDS[i + 1]; if (!nx || /[.?!]$/.test(q.w) || breaks.includes(nx.w.toLowerCase()) || c.length >= (VERT ? 4 : 8) || (/,$/.test(q.w) && c.length > 1)) { CH.push(c); c = []; } }); // no lonely last word
  for (let i = 1; i < CH.length; i++) if (CH[i].length === 1 && CH[i - 1].length >= (VERT ? 3 : 5) && !/[.?!,]$/.test(WORDS[CH[i - 1].at(-1)].w)) CH[i].unshift(CH[i - 1].pop());
  END += tail; ALL = things; SHOTS = shots; CUES = cues; }
const old = document.createElement('canvas'); old.width = W; old.height = H; const og = old.getContext('2d');
const tag = () => { ui.save(); ui.font = `700 30px ${FONT}`; ui.textAlign = 'center'; ui.textBaseline = 'middle'; ui.letterSpacing = '4px'; ui.fillStyle = 'rgba(255,255,255,.62)'; ui.fillText('SPACE MYSTERIES', W / 2, 270); ui.restore(); };
function shot(s, t) { ui.clearRect(0, 0, W, H); ALL.forEach((o) => { o.visible = false; }); stars.visible = true; const ov = s.draw(t) || (() => {}); renderer.render(scene, camera); ov(); }
function frame(t) { t = clamp(t, 0, END - 1e-4); let i = SHOTS.length - 1; while (i > 0 && t < SHOTS[i].at) i--; const s = SHOTS[i], f = s.fade ?? .7, k = i ? seg(t, s.at, s.at + f) : 1; // shots melt into each other
  if (k < 1) { shot(SHOTS[i - 1], t); og.globalAlpha = 1; og.drawImage(renderer.domElement, 0, 0); og.drawImage(ui.canvas, 0, 0); } shot(s, t); if (k < 1) { ui.save(); ui.globalAlpha = 1 - k; ui.drawImage(old, 0, 0); ui.restore(); } captions(t); if (VERT) tag();
  if (s.note !== false) { ui.save(); ui.font = `500 26px ${FONT}`; ui.fillStyle = 'rgba(255,255,255,.5)'; ui.textAlign = 'left'; ui.fillText('Conceptual illustration · not to scale', 48, H - 32); ui.restore(); } }
export function start() { window.DURATION = END; window.FPS = FPS; window.CUES = CUES; window.seek = (t) => { frame(t); return true; }; frame(+(new URLSearchParams(location.search).get('t') || 0)); window.READY = true; }
