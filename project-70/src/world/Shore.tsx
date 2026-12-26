import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  type Texture,
} from "three";
import { AIR_GLSL, HAZE, air } from "./atmosphere";
import { seeded } from "./geometry";

const REED_VERT = /* glsl */ `
attribute vec4 aAt;      // x, z, height, turn
attribute vec3 aBend;    // lean x, lean z, phase
varying float vUp, vSeed;
varying vec3 vWorld;
uniform float uTime;
void main() {
  float t = position.y;
  vUp = t;
  vSeed = aBend.z;
  float width = position.x * 0.017 * (1.0 - t * t * 0.96);
  float c = cos(aAt.w), s = sin(aAt.w);
  vec3 p = vec3(aAt.x + width * c, t * aAt.z - 0.08, aAt.y + width * s);
  float gust = sin(uTime * 0.55 + aAt.x * 0.55 + aAt.y * 0.35) * 0.6 + sin(uTime * 1.35 + aBend.z * 6.28) * 0.25;
  float bend = t * t * aAt.z;
  p.x += (aBend.x + gust * 0.075) * bend;
  p.z += aBend.y * bend;
  p.y -= dot(aBend.xy, aBend.xy) * bend * 0.35;
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const REED_FRAG = /* glsl */ `
precision highp float;
varying float vUp, vSeed;
varying vec3 vWorld;
${AIR_GLSL}
void main() {
  vec3 dir = normalize(vWorld - cameraPosition);
  float toSun = pow(max(dot(dir, uSunDir), 0.0), 6.0);
  vec3 dark = mix(uMid, vec3(0.02, 0.035, 0.03), 0.80) * 0.42;
  vec3 tip = mix(dark * 1.8, uHorizon * 0.42 + uSun * uGlow * 0.16, toSun * 0.8 + 0.10);
  vec3 c = mix(dark, tip, pow(vUp, 1.6)) * (0.8 + 0.4 * fract(vSeed * 13.0));
  gl_FragColor = vec4(throughAir(c, vWorld, ${HAZE}), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Reeds along the near shore. They frame the view and move with the air. */
export function Reeds({ count }: { count: number }) {
  const mesh = useMemo(() => {
    const rnd = seeded(0.271);
    const blade = new PlaneGeometry(2, 1, 1, 6);
    blade.translate(0, 0.5, 0);
    const g = new InstancedBufferGeometry();
    g.index = blade.index;
    g.setAttribute("position", blade.getAttribute("position"));
    const at = new Float32Array(count * 4);
    const bend = new Float32Array(count * 3);
    const clumps = [
      [-0.72, 7.7, 0.17, 0.84],
      [0.8, 7.3, 0.16, 0.7],
      [-1.75, 7.6, 0.55, 1.25],
      [-2.7, 6.3, 0.8, 1.55],
      [-3.9, 4.1, 0.9, 1.3],
      [1.95, 7.2, 0.5, 1.05],
      [2.9, 5.7, 0.8, 1.4],
      [4.3, 3.2, 1.0, 1.2],
      [-5.6, 0.5, 1.3, 1.25],
      [6.2, -1.2, 1.4, 1.15],
      [-3.3, -8.8, 0.7, 0.8],
    ] as const;
    for (let i = 0; i < count; i++) {
      const c = clumps[Math.floor(rnd() * rnd() * clumps.length)] ?? clumps[0];
      const r = Math.sqrt(rnd()) * c[2];
      const a = rnd() * Math.PI * 2;
      at.set([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.8, c[3] * (0.45 + rnd() * 0.75), rnd() * Math.PI], i * 4);
      bend.set([(rnd() - 0.5) * 0.55, (rnd() - 0.5) * 0.35, rnd()], i * 3);
    }
    g.setAttribute("aAt", new InstancedBufferAttribute(at, 4));
    g.setAttribute("aBend", new InstancedBufferAttribute(bend, 3));
    g.instanceCount = count;
    const m = new Mesh(g, new ShaderMaterial({ vertexShader: REED_VERT, fragmentShader: REED_FRAG, uniforms: air, side: DoubleSide }));
    m.frustumCulled = false;
    m.raycast = () => {};
    return m;
  }, [count]);
  useDispose(mesh);
  return <primitive object={mesh} />;
}

const MIST_VERT = /* glsl */ `
attribute vec4 aSheet;  // z, half width, height, seed
varying vec2 vUv;
varying float vSeed;
varying vec3 vWorld;
void main() {
  vUv = vec2(position.x * 0.5 + 0.5, position.y);
  vSeed = aSheet.w;
  vec3 p = vec3(position.x * aSheet.y, position.y * aSheet.z - 0.1, aSheet.x);
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;

const MIST_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying float vSeed;
varying vec3 vWorld;
uniform float uTime;
uniform sampler2D tCloud;
${AIR_GLSL}
void main() {
  vec2 q = vec2(vWorld.x * 0.011 + vSeed * 3.7 + uTime * 0.0022 * (0.6 + vSeed), vUv.y * 0.16 + vSeed);
  float n = texture2D(tCloud, q).r * 0.65 + texture2D(tCloud, q * 2.3 - uTime * 0.0012).g * 0.45;
  float shape = smoothstep(0.42, 0.80, n + 0.16 * (1.0 - vUv.y));
  float a = shape * pow(1.0 - vUv.y, 1.7) * smoothstep(0.0, 0.08, vUv.y);
  a *= smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
  // Never a wall in front of the eye.
  a *= smoothstep(4.0, 16.0, distance(cameraPosition, vWorld));
  vec3 dir = normalize(vWorld - cameraPosition);
  vec3 c = skyBase(normalize(vec3(dir.x, 0.012, dir.z))) * 1.04;
  gl_FragColor = vec4(c, clamp(a * 0.62 * uMist, 0.0, 0.85));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Low sheets of mist lying on the water. */
export function Mist({ cloud, sheets }: { cloud: Texture; sheets: number }) {
  const mesh = useMemo(() => {
    const plane = new PlaneGeometry(2, 1);
    plane.translate(0, 0.5, 0);
    const g = new InstancedBufferGeometry();
    g.index = plane.index;
    g.setAttribute("position", plane.getAttribute("position"));
    const all = [
      [-58, 120, 9, 0.13],
      [-40, 90, 6.5, 0.57],
      [-24, 60, 3.6, 0.83],
      [-16.5, 40, 2.2, 0.31],
      [-5, 26, 1.1, 0.69],
    ];
    g.setAttribute("aSheet", new InstancedBufferAttribute(new Float32Array(all.slice(0, sheets).flat()), 4));
    g.instanceCount = Math.min(sheets, all.length);
    const m = new Mesh(
      g,
      new ShaderMaterial({
        vertexShader: MIST_VERT,
        fragmentShader: MIST_FRAG,
        uniforms: { ...air, tCloud: { value: cloud } },
        transparent: true,
        depthWrite: false,
      }),
    );
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.raycast = () => {};
    return m;
  }, [cloud, sheets]);
  useDispose(mesh);
  return <primitive object={mesh} />;
}

const MOTE_VERT = /* glsl */ `
attribute float aSeed;
varying float vGlow;
uniform float uTime, uSize;
void main() {
  vec3 p = position;
  float t = uTime * (0.05 + 0.05 * aSeed);
  p.x += sin(t * 2.0 + aSeed * 60.0) * 0.9 + sin(t * 5.1 + aSeed * 13.0) * 0.18;
  p.y += sin(t * 2.7 + aSeed * 31.0) * 0.32;
  p.z += cos(t * 1.6 + aSeed * 47.0) * 0.8;
  float pulse = sin(uTime * (0.5 + aSeed) + aSeed * 100.0);
  vGlow = smoothstep(-0.2, 1.0, pulse);
  vec4 v = viewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * (0.7 + aSeed * 0.8) / max(-v.z, 0.6);
  gl_Position = projectionMatrix * v;
}`;

const MOTE_FRAG = /* glsl */ `
precision highp float;
varying float vGlow;
uniform float uStars;
uniform vec3 uSun;
void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float g = exp(-r * r * 4.0) - 0.018;
  vec3 warm = mix(uSun * 0.5, vec3(1.0, 0.68, 0.32), uStars);
  gl_FragColor = vec4(warm * max(g, 0.0) * vGlow * mix(0.22, 0.75, uStars), 1.0);
  #include <colorspace_fragment>
}`;

/** Fireflies at night, drifting seed heads by day. */
export function Motes({ count, dpr, height }: { count: number; dpr: number; height: number }) {
  const points = useMemo(() => {
    const rnd = seeded(0.77);
    const at = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const side = rnd() < 0.5 ? -1 : 1;
      at.set([side * (0.6 + rnd() * 6.5), 0.25 + rnd() * rnd() * 2.8, 7 - rnd() * 24], i * 3);
      seed[i] = rnd();
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(at, 3));
    g.setAttribute("aSeed", new BufferAttribute(seed, 1));
    const p = new Points(
      g,
      new ShaderMaterial({
        vertexShader: MOTE_VERT,
        fragmentShader: MOTE_FRAG,
        uniforms: { ...air, uSize: { value: 60 } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    p.frustumCulled = false;
    p.renderOrder = 6;
    p.raycast = () => {};
    return p;
  }, [count]);
  useEffect(() => {
    const m = points.material as ShaderMaterial;
    m.uniforms.uSize!.value = 0.075 * height * dpr;
  }, [points, dpr, height]);
  useDispose(points);
  return <primitive object={points} />;
}

function useDispose(object: Mesh | Points): void {
  useEffect(
    () => () => {
      object.geometry.dispose();
      (object.material as ShaderMaterial).dispose();
    },
    [object],
  );
}
