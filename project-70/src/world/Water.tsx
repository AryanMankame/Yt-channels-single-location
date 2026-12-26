import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  HalfFloatType,
  Matrix4,
  type Mesh,
  PerspectiveCamera,
  Plane,
  type Scene,
  ShaderMaterial,
  type Texture,
  Vector3,
  Vector4,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { AIR_GLSL, HAZE, air } from "./atmosphere";
import { FIRST_STONE } from "./layout";
import { RIPPLES, ripples } from "./ripples";

const VERT = /* glsl */ `
uniform mat4 uMirror;
varying vec4 vMirror;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vMirror = uMirror * world;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec4 vMirror;
varying vec3 vWorld;
uniform sampler2D tMirror, tWaves;
uniform float uTime, uHush;
uniform vec3 uDeep, uAccent;
uniform vec4 uRipples[${RIPPLES}];
uniform vec4 uBeacon;   // xz, radius, strength
uniform vec4 uRing;     // breath ring: xz, radius, strength
${AIR_GLSL}

vec2 slopeAt(vec2 p, float dist) {
  float near = exp(-dist * 0.055);
  vec2 a = texture2D(tWaves, p * 0.031 + vec2(uTime * 0.0030, uTime * 0.0019)).rg * 2.0 - 1.0;
  vec2 b = texture2D(tWaves, p * 0.097 + vec2(-uTime * 0.0061, uTime * 0.0047)).rg * 2.0 - 1.0;
  vec2 c = texture2D(tWaves, p * 0.330 + vec2(uTime * 0.0150, -uTime * 0.0120)).rg * 2.0 - 1.0;
  return a * 0.030 + b * 0.034 + c * 0.030 * near;
}

void main() {
  vec3 toEye = cameraPosition - vWorld;
  float dist = length(toEye);
  vec3 V = toEye / dist;
  vec2 p = vWorld.xz;

  vec2 slope = slopeAt(p, dist) * mix(1.0, 0.45, uHush);
  float crest = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if (r.w <= 0.0 || age < 0.0 || age > 9.0) continue;
    vec2 away = p - r.xy;
    float d = length(away);
    float w = d - age * 0.95;
    float env = exp(-w * w * 2.2) * exp(-age * 0.42) * smoothstep(0.0, 0.35, d) * r.w;
    float phase = w * 9.5;
    slope += (away / max(d, 0.001)) * cos(phase) * env * 0.20;
    crest += sin(phase) * env;
  }

  vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec2 uv = vMirror.xy / vMirror.w + slope * vec2(0.55, 1.0) * (0.35 + 1.1 / (1.0 + dist * 0.11));
  uv = clamp(uv, vec2(0.002), vec2(0.998));
  vec3 mirror = texture2D(tMirror, uv).rgb;

  float facing = max(dot(N, V), 0.0);
  float fresnel = 0.035 + 0.965 * pow(1.0 - facing, 4.2);
  // Looking down you see into dark clear water, with a little sky scattered in it.
  vec3 body = uDeep + uMid * 0.035 * (1.0 + crest * 1.4);
  vec3 c = mix(body, mirror, clamp(fresnel * 1.12, 0.0, 1.0));

  // Glitter towards the light.
  vec3 R = reflect(-V, N);
  float spark = max(dot(R, uSunDir), 0.0);
  c += uSun * uGlow * (pow(spark, 900.0) * 2.2 + pow(spark, 120.0) * 0.10);

  // The glow under the next stone. This colour means "help is here" and is used for nothing else.
  float b = length(p - uBeacon.xy);
  float halo = exp(-pow(b / max(uBeacon.z, 0.01), 2.0) * 1.1);
  c += uAccent * halo * uBeacon.w * (0.24 + 0.34 * abs(slope.x + slope.y) * 6.0);

  // Breath: a ring that widens as you breathe in.
  if (uRing.w > 0.001) {
    float k = length(p - uRing.xy) - uRing.z;
    float line = exp(-k * k * 120.0) * 0.85 + exp(-k * k * 11.0) * 0.17;
    float fill = smoothstep(uRing.z, 0.0, length(p - uRing.xy)) * 0.035;
    c += uAccent * (line + fill) * uRing.w * (0.55 + 0.45 * fresnel);
  }

  c = throughAir(c, vWorld, ${HAZE} * 0.82);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** The one accent colour, in linear light. Same lime as the UNBLOCK button. */
export const ACCENT = new Color("#cdf76a");

export const beacon = new Vector4(FIRST_STONE.x, FIRST_STONE.z, 1, 0);
export const breathRing = new Vector4(FIRST_STONE.x, FIRST_STONE.z, 1, 0);

export function Water({ waves, scale, every }: { waves: Texture; scale: number; every: number }) {
  const mesh = useRef<Mesh>(null);
  const { gl, scene } = useThree();
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const target = useMemo(() => new WebGLRenderTarget(16, 16, { type: HalfFloatType }), []);
  const mirror = useMemo(() => ({ camera: new PerspectiveCamera(), matrix: new Matrix4(), tick: 0 }), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: {
          ...air,
          tMirror: { value: target.texture },
          tWaves: { value: waves },
          uMirror: { value: mirror.matrix },
          uRipples: { value: ripples },
          uBeacon: { value: beacon },
          uRing: { value: breathRing },
          uAccent: { value: ACCENT },
        },
      }),
    [mirror, target, waves],
  );

  useEffect(() => {
    target.setSize(Math.max(64, Math.round(size.width * dpr * scale)), Math.max(64, Math.round(size.height * dpr * scale)));
  }, [target, size, dpr, scale]);

  useEffect(
    () => () => {
      target.dispose();
      material.dispose();
    },
    [target, material],
  );

  useFrame(({ camera }) => {
    const water = mesh.current;
    if (!water || !(camera instanceof PerspectiveCamera)) return;
    water.position.set(camera.position.x, 0, camera.position.z);
    water.updateMatrixWorld();
    if (mirror.tick++ % every !== 0) return;
    renderMirror(gl, scene, camera, mirror.camera, mirror.matrix, target, water);
  }, -1);

  return (
    <mesh ref={mesh} material={material} rotation-x={-Math.PI / 2} frustumCulled={false}>
      {/* Three cells a side, so no corner ever sits exactly under the camera. */}
      <planeGeometry args={[620, 620, 3, 3]} />
    </mesh>
  );
}

const forward = new Vector3();
const focus = new Vector3();
const plane = new Plane();
const clip = new Vector4();
const q = new Vector4();
const UP = new Vector3(0, 1, 0);
const ORIGIN = new Vector3();

/** Draw the scene again from below the water line (Lengyel's oblique clip). */
function renderMirror(
  gl: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  mirrored: PerspectiveCamera,
  matrix: Matrix4,
  target: WebGLRenderTarget,
  water: Mesh,
): void {
  camera.updateMatrixWorld();
  camera.getWorldDirection(forward);
  mirrored.position.set(camera.position.x, -camera.position.y, camera.position.z);
  focus.set(camera.position.x + forward.x, -(camera.position.y + forward.y), camera.position.z + forward.z);
  mirrored.up.copy(UP).applyQuaternion(camera.quaternion).reflect(UP);
  mirrored.lookAt(focus);
  mirrored.far = camera.far;
  mirrored.updateMatrixWorld();
  mirrored.projectionMatrix.copy(camera.projectionMatrix);
  // The mirrored view is flipped left to right, so a sideways lens shift is too.
  mirrored.projectionMatrix.elements[8]! *= -1;
  mirrored.projectionMatrix.elements[12]! *= -1;

  matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  matrix.multiply(mirrored.projectionMatrix).multiply(mirrored.matrixWorldInverse);

  plane.setFromNormalAndCoplanarPoint(UP, ORIGIN).applyMatrix4(mirrored.matrixWorldInverse);
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  const e = mirrored.projectionMatrix.elements;
  q.set((Math.sign(clip.x) + e[8]!) / e[0]!, (Math.sign(clip.y) + e[9]!) / e[5]!, -1, (1 + e[10]!) / e[14]!);
  clip.multiplyScalar(2 / clip.dot(q));
  e[2] = clip.x;
  e[6] = clip.y;
  e[10] = clip.z + 1 - 0.002;
  e[14] = clip.w;

  water.visible = false;
  const before = gl.getRenderTarget();
  gl.setRenderTarget(target);
  gl.clear();
  gl.render(scene, mirrored);
  gl.setRenderTarget(before);
  water.visible = true;
}
