// Small things around him: the ball, a biscuit, the name tag on his collar and
// a butterfly that comes by.
import * as T from "three";
import { light, LIGHT } from "./light.js";

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const VERT = "in vec3 tint; out vec3 vAt, vN, vTint; out vec2 vUv; void main() { vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xyz; vN = mat3(modelMatrix) * normal; vTint = tint; vUv = uv; gl_Position = projectionMatrix * viewMatrix * p; }";
const FRAG = /* glsl */ `
  ${LIGHT}
  uniform sampler2D uSurround, uMap; uniform float uFuzz, uShine, uMetal, uThrough, uPicture;
  in vec3 vAt, vN, vTint; in vec2 vUv; out vec4 o;
  void main() {
    vec3 n = normalize(vN), v = normalize(uEye - vAt); if (!gl_FrontFacing) n = -n;
    vec3 c = vTint; if (uPicture > 0.) c *= texture(uMap, vUv).rgb;
    float open = sunAt(vAt + n * .01, 2.), nl = dot(n, uSun), edge = pow(1. - clamp(dot(n, v), 0., 1.), 3.);
    vec3 l = c * (around(n) + uFill * (.25 + .75 * max(dot(n, v), 0.)) + uSunColor * open * (clamp((nl + .15) / 1.15, 0., 1.) + uThrough * max(-nl, 0.)));
    l += (c * .7 + .1) * uSunColor * edge * uFuzz * open * .5 + c * edge * uFuzz * .6;
    l += uSunColor * uShine * pow(max(dot(n, normalize(uSun + v)), 0.), 40.) * open;
    if (uMetal > 0.) { vec3 d = reflect(-v, n); l = mix(l, c * textureLod(uSurround, vec2(atan(d.x, d.z) * .15915 + .5, clamp(asin(clamp(d.y, -1., 1.)) / 1.9 + .28, .01, .99)), 3.).rgb * 2.1, uMetal); }
    o = vec4(film(l), 1.);
  }
`;
const made = (o = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide, uniforms: { ...light, uFuzz: { value: 0 }, uShine: { value: 0 }, uMetal: { value: 0 }, uThrough: { value: 0 }, uPicture: { value: 0 }, uMap: { value: null }, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }])) } });
const DARK = new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: "void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }", fragmentShader: "precision lowp float; out vec4 o; void main() { o = vec4(1.); }", side: T.DoubleSide });
function dye(g, color) { const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute("tint", new T.BufferAttribute(a, 3)); return g; }

export const BALL = 0.033;

export function things() {
  const group = new T.Group(), shade = new T.Group(), pairs = [];
  const add = (o) => { group.add(o); o.traverse((m) => { if (!m.isMesh) return; m.frustumCulled = false; const s = new T.Mesh(m.geometry, DARK); s.matrixAutoUpdate = false; s.frustumCulled = false; shade.add(s); pairs.push([m, s]); }); return o; };

  /* A tennis ball: felt, and the one curved seam. */
  const ball = new T.Group(), a = 0.74, b = 0.26, c = 2 * Math.sqrt(a * b);
  const seam = new (class extends T.Curve { getPoint(t, to = V()) { const k = t * Math.PI * 2; return to.set(a * Math.cos(k) + b * Math.cos(3 * k), a * Math.sin(k) - b * Math.sin(3 * k), c * Math.sin(2 * k)).multiplyScalar(BALL * 0.985); } })();
  ball.add(new T.Mesh(dye(new T.SphereGeometry(BALL, 40, 26), "#c3d935"), made({ uFuzz: 1 })), new T.Mesh(dye(new T.TubeGeometry(seam, 120, BALL * 0.055, 6, true), "#f4f4ea"), made()));
  add(ball);

  /* A biscuit in the shape of a bone. */
  const s = new T.Shape(), w = 0.021, r = 0.0088, h = 0.0062;
  s.moveTo(-w, h); s.lineTo(w, h); s.absarc(w + 0.0035, h + 0.0022, r, Math.PI * 1.15, -Math.PI * 0.25, true); s.absarc(w + 0.0035, -h - 0.0022, r, Math.PI * 0.25, -Math.PI * 1.15, true);
  s.lineTo(-w, -h); s.absarc(-w - 0.0035, -h - 0.0022, r, Math.PI * 0.15, -Math.PI * 1.25, true); s.absarc(-w - 0.0035, h + 0.0022, r, Math.PI * 1.25, -Math.PI * 0.15, true);
  const bone = new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0024, bevelSize: 0.002, bevelSegments: 3, curveSegments: 10 }); bone.translate(0, 0, -0.003); bone.computeVertexNormals();
  const biscuit = new T.Group(); biscuit.add(new T.Mesh(dye(bone, "#c98a45"), made({ uShine: 0.05 }))); biscuit.visible = false; add(biscuit);

  /* The tag: brass, with his name on both sides. */
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256; const ink = canvas.getContext("2d"), map = new T.CanvasTexture(canvas); map.anisotropy = 4;
  const tag = new T.Group(), R = 0.02, side = new T.CylinderGeometry(R, R, 0.0022, 40, 1, true).rotateX(Math.PI / 2), front = new T.CircleGeometry(R, 40), ring = new T.TorusGeometry(0.0045, 0.0009, 8, 20);
  front.translate(0, 0, 0.0011); const rear = new T.CircleGeometry(R, 40).rotateY(Math.PI).translate(0, 0, -0.0011);
  const brass = made({ uShine: 0.5, uMetal: 0.1, uPicture: 1, uMap: map }), plain = made({ uShine: 0.9, uMetal: 0.5 });
  const face = new T.Group(); for (const g of [front, rear]) face.add(new T.Mesh(dye(g, "#ffffff"), brass)); face.add(new T.Mesh(dye(side, "#c48a28"), plain)); face.position.y = -R - 0.005;
  const loop = new T.Mesh(dye(ring, "#c9c9c9"), plain); loop.rotation.y = Math.PI / 2; loop.position.y = -0.003; tag.add(face, loop); add(tag);
  function engrave(name) {
    ink.fillStyle = "#c98f2c"; ink.fillRect(0, 0, 256, 256); ink.strokeStyle = "#7d5312"; ink.lineWidth = 6; ink.beginPath(); ink.arc(128, 128, 116, 0, 7); ink.stroke(); ink.fillStyle = "#1f1002";
    if (name) { let size = 104; do { ink.font = `700 ${size}px "Baloo 2", system-ui, sans-serif`; size -= 4; } while (size > 24 && ink.measureText(name).width > 208); ink.textAlign = "center"; ink.textBaseline = "middle"; ink.fillText(name, 128, 134); }
    else { const dot = (x, y, a, b, t = 0) => { ink.beginPath(); ink.ellipse(x, y, a, b, t, 0, 7); ink.fill(); }; dot(128, 158, 38, 32); dot(74, 120, 15, 21, -0.5); dot(106, 88, 16, 23, -0.15); dot(150, 88, 16, 23, 0.15); dot(182, 120, 15, 21, 0.5); }
    map.needsUpdate = true;
  }
  engrave("");

  /* A butterfly. Each wing is one flat shape that turns at the body. */
  const wing = new T.Shape(); wing.moveTo(0, 0.002); wing.bezierCurveTo(0.004, 0.016, 0.022, 0.03, 0.03, 0.023); wing.bezierCurveTo(0.034, 0.016, 0.026, 0.004, 0.016, 0.001); wing.bezierCurveTo(0.026, -0.002, 0.026, -0.016, 0.016, -0.02); wing.bezierCurveTo(0.008, -0.021, 0.002, -0.01, 0, -0.003);
  const g = new T.ShapeGeometry(wing, 10), P = g.attributes.position, tint = new Float32Array(P.count * 3), inner = new T.Color("#ffb43a"), outer = new T.Color("#c8420f");
  for (let i = 0; i < P.count; i++) { const k = new T.Color().lerpColors(inner, outer, Math.min(1, Math.hypot(P.getX(i), P.getY(i)) / 0.034)); tint.set([k.r, k.g, k.b], i * 3); } g.setAttribute("tint", new T.BufferAttribute(tint, 3));
  const fly = new T.Group(), wings = [1, -1].map((k) => { const m = new T.Mesh(g, made({ uThrough: 0.9 })); m.scale.x = k; const hinge = new T.Group(); m.rotation.x = -Math.PI / 2; hinge.add(m); fly.add(hinge); return hinge; });
  fly.add(new T.Mesh(dye(new T.CapsuleGeometry(0.0016, 0.014, 3, 8).rotateX(Math.PI / 2), "#2a1a10"), made())); fly.visible = false; add(fly);

  const q = new T.Quaternion(), swing = { x: 0, z: 0, vx: 0, vz: 0 }, was = V(), vWas = V();
  return {
    group, shade, ball, biscuit, tag, fly, engrave,
    update(rig, dt, time) {
      // The tag hangs from the collar and swings when he moves.
      const hang = rig.p[rig.id.tag], chest = rig.q[rig.id.neck1], ahead = V(0, 0, 1).applyQuaternion(chest).setY(0).normalize(), v = V().subVectors(hang, was).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 5), acc = V().subVectors(v, vWas).divideScalar(Math.max(dt, 1e-3)).clampLength(0, 30); was.copy(hang); vWas.lerp(v, 0.5);
      const across = V(ahead.z, 0, -ahead.x), px = acc.dot(across) * 0.03, pz = acc.dot(ahead) * 0.02, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) { swing.vx += (-240 * swing.x - 5 * swing.vx - px * 240) * h; swing.x += swing.vx * h; swing.vz += (-240 * swing.z - 7 * swing.vz - pz * 240) * h; swing.z = Math.max(-0.15, swing.z + swing.vz * h); }
      // It lies on his chest where that bulges out below the collar.
      const bulge = rig.point("chest", V(0, 0.345, 0.262)).sub(hang), lie = Math.max(0.1, Math.min(0.55, Math.atan2(bulge.dot(ahead) + 0.012, Math.max(0.01, -bulge.y))));
      tag.position.copy(hang).addScaledVector(ahead, 0.021); tag.quaternion.setFromAxisAngle(V(0, 1, 0), Math.atan2(ahead.x, ahead.z)).multiply(q.setFromEuler(new T.Euler(-lie - Math.max(0, Math.min(0.5, swing.z)), 0, Math.max(-0.7, Math.min(0.7, swing.x)))));
      const flap = fly.userData.still ? 0.9 + Math.sin(time * 1.7) * 0.45 : 0.35 + Math.sin(time * 52) * 0.95; wings[0].rotation.z = flap; wings[1].rotation.z = -flap;
      group.updateMatrixWorld(true);
      for (const [m, s] of pairs) { s.matrixWorld.copy(m.matrixWorld); s.matrix.copy(m.matrixWorld); let v = true; for (let o = m; o && o !== group; o = o.parent) v = v && o.visible; s.visible = v; }
    },
  };
}
