import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type Texture,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { AIR_GLSL, HAZE, air } from "./atmosphere";
import { seeded, steppingStone, taperedTube } from "./geometry";
import { GATE } from "./layout";
import { stoneMaterial } from "./materials";

const LEAF_VERT = /* glsl */ `
attribute vec4 aAt;    // position, size
attribute vec4 aTurn;  // quaternion
attribute vec4 aOut;   // outward direction from the canopy, seed
varying vec2 vUv;
varying vec3 vWorld, vOut;
varying float vSeed;
uniform float uTime;
vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() {
  vUv = uv * 2.0 - 1.0;
  vSeed = aOut.w;
  vOut = aOut.xyz;
  vec3 p = aAt.xyz + turn(aTurn, position) * aAt.w;
  float gust = sin(uTime * 0.6 + aAt.x * 0.9 + aAt.y * 0.5);
  p.x += gust * 0.022 * (aAt.y - 0.6) + sin(uTime * 2.3 + vSeed * 60.0) * 0.008;
  p.y += sin(uTime * 1.9 + vSeed * 43.0) * 0.007;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** Several small five-petalled blossoms per card, cut out in the shader. */
const LEAF_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec3 vWorld, vOut;
varying float vSeed;
uniform float uLamp;
${AIR_GLSL}
float blossom(vec2 p, vec2 at, float size, float turn) {
  vec2 d = p - at;
  float r = length(d) / size;
  float a = atan(d.y, d.x) + turn;
  return r - (0.72 + 0.28 * cos(5.0 * a));
}
void main() {
  float s = vSeed * 6.28;
  float b = blossom(vUv, vec2(-0.42, 0.36), 0.46, s);
  b = min(b, blossom(vUv, vec2(0.44, 0.42), 0.38, s * 2.0));
  b = min(b, blossom(vUv, vec2(0.02, -0.10), 0.50, s * 3.0));
  b = min(b, blossom(vUv, vec2(-0.52, -0.50), 0.34, s * 4.0));
  b = min(b, blossom(vUv, vec2(0.52, -0.46), 0.42, s * 5.0));
  if (b > 0.0) discard;
  vec3 dir = normalize(vWorld - cameraPosition);
  float through = pow(max(dot(dir, uSunDir), 0.0), 4.0) * uGlow;
  float up = vOut.y * 0.5 + 0.5;
  float core = smoothstep(-0.1, -0.75, b);
  vec3 petal = mix(vec3(0.86, 0.70, 0.66), vec3(0.98, 0.93, 0.88), fract(vSeed * 7.3) * 0.7 + 0.3 * up);
  vec3 light = mix(uMid * 0.75, uHorizon * 0.62 + uZenith * 0.35, up) + uSun * (through * 0.42 + 0.07 * up);
  vec3 c = petal * light * (0.70 + 0.45 * fract(vSeed * 3.1));
  // The lamps on the landing light it from below.
  c += petal * vec3(1.0, 0.56, 0.25) * uLamp * 0.13 * (1.0 - up) * exp(-max(vWorld.y - 1.2, 0.0) * 0.5);
  c *= 1.0 - core * 0.22;
  gl_FragColor = vec4(throughAir(c, vWorld, ${HAZE}), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const PETAL_VERT = /* glsl */ `
attribute vec4 aAt;
varying vec2 vUv;
varying vec3 vWorld;
varying float vSeed;
uniform float uTime;
void main() {
  vUv = uv * 2.0 - 1.0;
  float seed = aAt.w;
  vSeed = seed;
  float life = fract(uTime * (0.028 + seed * 0.02) + seed * 7.0);
  vec3 p = aAt.xyz;
  p.y = mix(aAt.y, 0.01, life);
  p.x += -life * (1.2 + seed) + sin(life * 14.0 + seed * 20.0) * 0.16;
  p.z += life * 1.5 + cos(life * 11.0 + seed * 30.0) * 0.14;
  float a = life * 20.0 + seed * 50.0;
  vec3 q = position * 0.034 * smoothstep(0.0, 0.05, life) * smoothstep(1.0, 0.985, life);
  float cs = cos(a), sn = sin(a);
  q = vec3(q.x * cs, q.y, q.x * sn);
  q.yz = mat2(cs, -sn, sn, cs) * q.yz;
  vec4 w = modelMatrix * vec4(p + q, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const PETAL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec3 vWorld;
varying float vSeed;
${AIR_GLSL}
void main() {
  if (dot(vUv * vec2(1.0, 1.5), vUv * vec2(1.0, 1.5)) > 1.0) discard;
  vec3 c = vec3(1.0, 0.90, 0.86) * (uHorizon * 1.05 + uMid * 0.5 + uSun * 0.16);
  gl_FragColor = vec4(throughAir(c, vWorld, ${HAZE}), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** One old tree leaning over the gate. The only thing here that grew. */
export function Tree({ grain, leaves, calm }: { grain: Texture; leaves: number; calm: boolean }) {
  const parts = useMemo(() => {
    const limbs: BufferGeometry[] = [
      taperedTube([v(0, -0.4, 0), v(0.1, 0.35, 0.02), v(0.02, 1.0, 0.05), v(-0.34, 1.7, 0.08), v(-0.86, 2.35, 0.0), v(-1.5, 2.86, -0.08)], 0.19, 0.035, 26, 9),
      taperedTube([v(-0.12, 1.3, 0.06), v(0.22, 1.9, 0.16), v(0.55, 2.5, 0.1), v(0.72, 3.15, 0.2)], 0.095, 0.02, 14, 7),
      taperedTube([v(-0.52, 1.95, 0.05), v(-0.42, 2.55, -0.2), v(-0.55, 3.15, -0.32), v(-0.36, 3.6, -0.3)], 0.075, 0.016, 14, 7),
      taperedTube([v(-0.95, 2.44, 0.0), v(-1.5, 2.5, 0.28), v(-2.05, 2.42, 0.42), v(-2.5, 2.2, 0.5)], 0.055, 0.012, 14, 6),
      taperedTube([v(0.3, 2.05, 0.14), v(0.85, 2.3, -0.05), v(1.3, 2.42, -0.12)], 0.05, 0.012, 10, 6),
      taperedTube([v(-1.2, 2.66, -0.04), v(-1.5, 3.1, -0.2), v(-1.95, 3.42, -0.25)], 0.045, 0.01, 10, 6),
    ];
    const islet = steppingStone(0.61, 0.92, 0.2);
    islet.translate(0.05, 0, 0);
    const wood = mergeGeometries([...limbs, islet])!;
    for (const l of limbs) l.dispose();
    islet.dispose();

    const canopy: [Vector3, number, number][] = [
      [v(-1.6, 2.95, -0.05), 0.72, 0.42],
      [v(-0.75, 3.3, -0.15), 0.78, 0.5],
      [v(0.1, 3.2, 0.1), 0.72, 0.48],
      [v(0.78, 3.15, 0.15), 0.6, 0.4],
      [v(1.3, 2.5, -0.1), 0.52, 0.32],
      [v(-2.45, 2.32, 0.45), 0.5, 0.28],
      [v(-0.4, 3.78, -0.3), 0.6, 0.36],
      [v(-1.95, 3.42, -0.25), 0.5, 0.3],
      [v(-1.05, 2.62, 0.35), 0.5, 0.26],
    ];
    const rnd = seeded(0.52);
    const at = new Float32Array(leaves * 4);
    const turn = new Float32Array(leaves * 4);
    const out = new Float32Array(leaves * 4);
    const total = canopy.reduce((s, c) => s + c[1] * c[1], 0);
    for (let i = 0; i < leaves; i++) {
      let pick = rnd() * total;
      let c = canopy[0]!;
      for (const k of canopy) {
        c = k;
        pick -= k[1] * k[1];
        if (pick <= 0) break;
      }
      const u = rnd() * Math.PI * 2;
      const w = Math.acos(1 - 2 * rnd());
      const d = v(Math.sin(w) * Math.cos(u), Math.cos(w), Math.sin(w) * Math.sin(u));
      const r = 0.55 + 0.45 * Math.cbrt(rnd());
      at.set([c[0].x + d.x * c[1] * r, c[0].y + d.y * c[2] * r, c[0].z + d.z * c[1] * 0.8 * r, 0.075 + rnd() * 0.06], i * 4);
      out.set([d.x, d.y, d.z, rnd()], i * 4);
      // Uniform random rotation.
      const a = rnd();
      const b = rnd() * Math.PI * 2;
      const e = rnd() * Math.PI * 2;
      turn.set([Math.sqrt(1 - a) * Math.sin(b), Math.sqrt(1 - a) * Math.cos(b), Math.sqrt(a) * Math.sin(e), Math.sqrt(a) * Math.cos(e)], i * 4);
    }
    const card = new PlaneGeometry(2, 2);
    const leafy = new InstancedBufferGeometry();
    leafy.index = card.index;
    leafy.setAttribute("position", card.getAttribute("position"));
    leafy.setAttribute("uv", card.getAttribute("uv"));
    leafy.setAttribute("aAt", new InstancedBufferAttribute(at, 4));
    leafy.setAttribute("aTurn", new InstancedBufferAttribute(turn, 4));
    leafy.setAttribute("aOut", new InstancedBufferAttribute(out, 4));
    leafy.instanceCount = leaves;
    const blossom = new Mesh(leafy, new ShaderMaterial({ vertexShader: LEAF_VERT, fragmentShader: LEAF_FRAG, uniforms: air, side: DoubleSide }));
    blossom.frustumCulled = false;
    blossom.raycast = () => {};

    const falling = 26;
    const start = new Float32Array(falling * 4);
    for (let i = 0; i < falling; i++) start.set([-2.2 + rnd() * 3.2, 2.2 + rnd() * 1.2, -0.4 + rnd() * 0.9, rnd()], i * 4);
    const loose = new InstancedBufferGeometry();
    loose.index = card.index;
    loose.setAttribute("position", card.getAttribute("position"));
    loose.setAttribute("uv", card.getAttribute("uv"));
    loose.setAttribute("aAt", new InstancedBufferAttribute(start, 4));
    loose.instanceCount = falling;
    const petals = new Mesh(loose, new ShaderMaterial({ vertexShader: PETAL_VERT, fragmentShader: PETAL_FRAG, uniforms: air, side: DoubleSide }));
    petals.frustumCulled = false;
    petals.raycast = () => {};

    return { wood, bark: stoneMaterial(grain, "#5d5a50", 0.12), blossom, petals };
  }, [grain, leaves]);

  useEffect(
    () => () => {
      parts.wood.dispose();
      parts.bark.dispose();
      for (const m of [parts.blossom, parts.petals]) {
        m.geometry.dispose();
        (m.material as ShaderMaterial).dispose();
      }
    },
    [parts],
  );

  return (
    <group position={[GATE.x + 3.25, 0, GATE.z + 1.9]} scale={1.08}>
      <mesh geometry={parts.wood} material={parts.bark} />
      <primitive object={parts.blossom} />
      {!calm && <primitive object={parts.petals} />}
    </group>
  );
}
