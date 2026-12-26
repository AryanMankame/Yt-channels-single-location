import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BackSide, type Mesh, ShaderMaterial, type Texture } from "three";
import { AIR_GLSL, air } from "./atmosphere";

const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const FRAG = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform float uTime, uDisc, uStars, uCloud, uIsMoon, uPhase, uFloor;
uniform vec3 uDeep;
uniform sampler2D tCloud;
${AIR_GLSL}

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
vec3 hash33(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float stars(vec3 d, float scale, float keep) {
  vec3 p = d * scale;
  vec3 cell = floor(p);
  float h = hash13(cell);
  if (h < keep) return 0.0;
  vec3 at = (hash33(cell) - 0.5) * 0.7;
  float r = length(fract(p) - 0.5 - at);
  float size = 0.09 + 0.11 * fract(h * 57.0);
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + 1.7 * fract(h * 91.0)) + h * 400.0);
  return smoothstep(size, 0.0, r) * twinkle * (0.35 + 0.65 * fract(h * 131.0));
}

void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyBase(d);
  float up = max(d.y, 0.0);

  if (uStars > 0.002) {
    float field = stars(d, 92.0, 0.945) * 1.25 + stars(d, 190.0, 0.95) * 0.5;
    // A faint band of denser light, so the night has depth.
    float band = exp(-pow(dot(d, normalize(vec3(0.55, 0.62, 0.35))) * 3.2, 2.0));
    float dust = texture2D(tCloud, vec2(d.x, d.y) * 0.8 + 0.3).r;
    c += vec3(0.80, 0.93, 0.92) * field * uStars * smoothstep(0.03, 0.22, up);
    c += vec3(0.10, 0.17, 0.18) * band * smoothstep(0.35, 0.8, dust) * uStars * 0.5 * smoothstep(0.05, 0.4, up);
  }

  // The sun, or tonight's real moon.
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir));
  vec3 above = cross(uSunDir, right);
  vec2 q = vec2(dot(d, right), dot(d, above)) / uDisc;
  float r = length(q);
  if (r < 1.25 && dot(d, uSunDir) > 0.0 && uDisc > 0.0005) {
    float edge = smoothstep(1.06, 0.94, r);
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 light = vec3(sin(uPhase), 0.12, -cos(uPhase));
    float lit = smoothstep(-0.06, 0.22, dot(vec3(q, z), normalize(light)));
    float seas = 0.80 + 0.32 * (texture2D(tCloud, q * 0.16 + 0.2).r - 0.35);
    vec3 moon = uSun * (0.05 + 1.25 * lit * seas);
    vec3 sun = uSun * 3.2;
    c = mix(c, mix(sun, moon + c * 0.4, uIsMoon), edge);
  }

  // High thin cloud, lit from below at the edges of the day.
  vec2 w = d.xz / (up + 0.16);
  float n = texture2D(tCloud, w * vec2(0.055, 0.12) + vec2(uTime * 0.0006, 0.0)).r;
  float n2 = texture2D(tCloud, w * vec2(0.13, 0.31) - vec2(uTime * 0.0011, 0.13)).g;
  float veil = smoothstep(0.42, 0.86, n * 0.72 + n2 * 0.38) * smoothstep(0.015, 0.16, up) * (1.0 - smoothstep(0.55, 1.0, up));
  float near = pow(max(dot(d, uSunDir), 0.0), 22.0);
  vec3 lining = mix(mix(uMid, uHorizon, 0.24) * 1.06, uHorizon * 1.05 + uSun * 0.22 * uGlow, near);
  c = mix(c, lining, veil * uCloud * 0.62);

  // For lighting only: below the horizon there is dark water, not more sky.
  c = mix(c, uDeep + uMid * 0.12, uFloor * smoothstep(0.0, -0.12, d.y));

  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Break up banding in the long dark gradients.
  gl_FragColor.rgb += (hash13(vec3(gl_FragCoord.xy, fract(uTime))) - 0.5) / 200.0;
}`;

/** Angle of tonight's moon, 0 new to 2pi. Never thinner than a clear crescent. */
export function moonPhase(now: Date): number {
  const synodic = 29.530588853;
  const days = (now.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  const phase = (((days % synodic) + synodic) % synodic) / synodic;
  const angle = phase * Math.PI * 2;
  const least = 0.85;
  return angle < least ? least : angle > Math.PI * 2 - least ? Math.PI * 2 - least : angle;
}

/** `floor` 1 darkens everything below the horizon; used when the sky lights the stone. */
export function skyMaterial(cloud: Texture, now: Date, floor: 0 | 1 = 0): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: { ...air, tCloud: { value: cloud }, uPhase: { value: moonPhase(now) }, uFloor: { value: floor } },
    side: BackSide,
    depthWrite: false,
  });
}

export function Sky({ cloud, now }: { cloud: Texture; now: Date }) {
  const mesh = useRef<Mesh>(null);
  const material = useMemo(() => skyMaterial(cloud, now), [cloud, now]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera }) => mesh.current?.position.copy(camera.position));

  return (
    <mesh ref={mesh} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[300, 32, 20]} />
    </mesh>
  );
}
