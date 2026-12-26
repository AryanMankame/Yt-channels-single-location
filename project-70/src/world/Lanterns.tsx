import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  MathUtils,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import { AIR_GLSL, HAZE, air } from "./atmosphere";
import { seeded } from "./geometry";
import { GATE, stoneAt } from "./layout";
import { motion } from "./Rig";
import { useWorld, type WorldLantern, type WorldPick } from "./state";

const MOST = 160;
/** Seconds a thought takes to leave: from your feet, through the gate, out of sight. */
const DRIFT = 18;

/** Where a light floats. Decided once by its seed; it never moves or goes out. */
export function lanternSpot(seed: number): Vector3 {
  const rnd = seeded(seed);
  const side = rnd() < 0.5 ? -1 : 1;
  const depth = Math.pow(rnd(), 0.8);
  const z = 4.2 - depth * 34;
  const x = side * (1.55 + Math.pow(rnd(), 1.4) * (3.4 + depth * 9));
  return new Vector3(x, 0, z);
}

const BODY_VERT = /* glsl */ `
attribute float aSeed;
varying vec3 vWorld;
varying float vHeight, vSeed, vFacing;
uniform float uTime;
void main() {
  vHeight = position.y / 0.34;
  vSeed = aSeed;
  vec3 p = position;
  float bob = sin(uTime * 0.7 + aSeed * 40.0) * 0.016;
  float tilt = sin(uTime * 0.5 + aSeed * 70.0) * 0.045;
  p.x += p.y * tilt;
  p.y += bob;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal);
  vFacing = abs(dot(n, normalize(cameraPosition - w.xyz)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const BODY_FRAG = /* glsl */ `
precision highp float;
varying vec3 vWorld;
varying float vHeight, vSeed, vFacing;
uniform float uTime, uLamp;
${AIR_GLSL}
void main() {
  float flicker = 0.92 + 0.08 * sin(uTime * 3.1 + vSeed * 90.0) * sin(uTime * 1.7 + vSeed * 31.0);
  float flame = exp(-pow((vHeight - 0.34) * 2.1, 2.0));
  vec3 paper = mix(vec3(0.62, 0.20, 0.055), vec3(1.0, 0.62, 0.28), flame * (0.45 + 0.55 * vFacing));
  vec3 c = paper * (0.42 + 1.25 * flame) * flicker * (0.5 + 0.7 * uLamp);
  // Wooden rim at the top and the float at the bottom.
  float wood = step(vHeight, 0.05) + step(0.965, vHeight);
  c = mix(c, vec3(0.035, 0.028, 0.022), clamp(wood, 0.0, 1.0));
  gl_FragColor = vec4(throughAir(c, vWorld, ${HAZE} * 0.7), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const GLOW_VERT = /* glsl */ `
attribute float aSeed;
varying vec2 vUv;
varying float vFade, vSeed;
uniform float uTime;
void main() {
  vUv = uv * 2.0 - 1.0;
  vSeed = aSeed;
  vec4 center = modelMatrix * instanceMatrix * vec4(0.0, 0.14, 0.0, 1.0);
  float dist = distance(cameraPosition, center.xyz);
  vFade = 1.0 / (1.0 + dist * 0.085);
  vec4 v = viewMatrix * center;
  v.xy += position.xy * (0.85 + dist * 0.012);
  gl_Position = projectionMatrix * v;
}`;

const GLOW_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying float vFade, vSeed;
uniform float uTime, uLamp;
void main() {
  float r = length(vUv);
  float g = exp(-r * r * 5.5) - 0.004;
  float flicker = 0.94 + 0.06 * sin(uTime * 2.7 + vSeed * 77.0);
  vec3 c = vec3(1.0, 0.50, 0.17) * max(g, 0.0) * 0.34 * vFade * flicker * (0.35 + 0.65 * uLamp);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/**
 * Lights on the water. Each one is a real session: a time the person came back
 * when things were hard. No count, no streak, and none of them ever goes out.
 */
export function Lanterns({ onPick }: { onPick: (p: WorldPick) => void }) {
  const lanterns = useWorld((s) => s.lanterns);
  const parts = useMemo(() => build(), []);
  const shown = useRef<WorldLantern[]>([]);
  const grow = useRef<number[]>([]);
  const drift = useRef<{ at: number | null; from: Vector3 }>({ at: null, from: new Vector3() });

  useEffect(() => () => parts.dispose(), [parts]);

  useEffect(() => {
    const list = lanterns.slice(-MOST);
    const known = new Set(shown.current.map((l) => l.id));
    // Lights that were here on arrival are simply here. A new one kindles.
    grow.current = list.map((l) => (known.has(l.id) || shown.current.length === 0 ? 1 : 0));
    if (shown.current.length === 0 && list.length === 1) grow.current = [0];
    shown.current = list;
    const seeds = parts.seeds.array as Float32Array;
    list.forEach((l, i) => (seeds[i] = l.seed));
    parts.seeds.needsUpdate = true;
    // One place is kept for a thought on its way out.
    seeds[list.length] = 0.37;
    parts.body.count = parts.glow.count = list.length;
    place(parts, list, grow.current);
  }, [lanterns, parts]);

  useFrame((_, dt) => {
    const { setDownAt, stone, calm } = useWorld.getState();
    const gone = setDownAt === null ? 1 : (performance.now() - setDownAt) / 1000 / DRIFT;
    const list = shown.current.length;
    if (gone >= 0 && gone < 1 && !calm) {
      if (drift.current.at !== setDownAt) drift.current = { at: setDownAt, from: stoneAt(stone + 1).add(new Vector3(0.75, 0, 0.9)) };
      // A push out over the water, then it lifts: through the ring and away.
      const t = 1 - Math.pow(1 - gone, 1.35);
      const { from } = drift.current;
      const a = (1 - t) * (1 - t);
      const b = 2 * (1 - t) * t;
      const c = t * t;
      spot.set(from.x * a + 0.3 * b + away.x * c, away.y * c, from.z * a - 8 * b + away.z * c);
      spot.x += Math.sin(gone * 7) * 0.18 * (1 - gone);
      const size = Math.min(1, gone * 14) * (1 - MathUtils.smoothstep(gone, 0.8, 1));
      matrix.compose(spot, still, scale.setScalar(Math.max(0.001, size)));
      parts.body.setMatrixAt(list, matrix);
      parts.glow.setMatrixAt(list, matrix);
      parts.body.instanceMatrix.needsUpdate = parts.glow.instanceMatrix.needsUpdate = true;
      parts.body.count = parts.glow.count = list + 1;
      motion.busy = true;
    } else if (parts.glow.count !== list) parts.body.count = parts.glow.count = list;

    let moving = false;
    for (let i = 0; i < grow.current.length; i++) {
      const g = grow.current[i]!;
      if (g < 1) {
        grow.current[i] = Math.min(1, g + dt * 0.45);
        moving = true;
      }
    }
    if (moving) place(parts, shown.current, grow.current);
  });

  const pick = (e: ThreeEvent<MouseEvent>) => {
    const l = e.instanceId === undefined ? undefined : shown.current[e.instanceId];
    if (!l || useWorld.getState().mode !== "idle") return;
    e.stopPropagation();
    onPick({ type: "lantern", id: l.id });
  };

  return (
    <group>
      <primitive object={parts.body} onClick={pick} />
      <primitive object={parts.glow} />
    </group>
  );
}

interface Parts {
  body: InstancedMesh;
  glow: InstancedMesh;
  seeds: InstancedBufferAttribute;
  dispose(): void;
}

function build(): Parts {
  const outline = [
    [0.0, 0.0],
    [0.1, 0.0],
    [0.112, 0.018],
    [0.122, 0.06],
    [0.134, 0.14],
    [0.134, 0.21],
    [0.12, 0.3],
    [0.108, 0.328],
    [0.104, 0.34],
    [0.086, 0.34],
  ].map(([x, y]) => new Vector2(x, y));
  const geometry = new LatheGeometry(outline, 14);
  const seeds = new InstancedBufferAttribute(new Float32Array(MOST + 1), 1);
  geometry.setAttribute("aSeed", seeds);
  const quad = new PlaneGeometry(2, 2);
  quad.setAttribute("aSeed", seeds);

  const paper = new ShaderMaterial({ vertexShader: BODY_VERT, fragmentShader: BODY_FRAG, uniforms: air });
  const light = new ShaderMaterial({
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    uniforms: air,
    transparent: true,
    depthWrite: false,
    // Glow behaves like light in the air: the water line must not cut it.
    depthTest: false,
    blending: AdditiveBlending,
  });
  const body = new InstancedMesh(geometry, paper, MOST + 1);
  const glow = new InstancedMesh(quad, light, MOST + 1);
  body.count = glow.count = 0;
  body.frustumCulled = glow.frustumCulled = false;
  glow.renderOrder = 5;
  glow.raycast = () => {};
  return {
    body,
    glow,
    seeds,
    dispose() {
      geometry.dispose();
      quad.dispose();
      paper.dispose();
      light.dispose();
      body.dispose();
      glow.dispose();
    },
  };
}

const spot = new Vector3();
const away = new Vector3(-1.6, 9.5, GATE.z - 44);
const matrix = new Matrix4();
const still = new Quaternion();
const scale = new Vector3();

function place(parts: Parts, list: WorldLantern[], grow: number[]): void {
  list.forEach((l, i) => {
    const g = grow[i] ?? 1;
    const eased = 1 - Math.pow(1 - g, 3);
    matrix.compose(lanternSpot(l.seed), still, scale.setScalar(Math.max(0.001, eased)));
    parts.body.setMatrixAt(i, matrix);
    parts.glow.setMatrixAt(i, matrix);
  });
  parts.body.instanceMatrix.needsUpdate = true;
  parts.glow.instanceMatrix.needsUpdate = true;
  parts.body.computeBoundingSphere();
}
