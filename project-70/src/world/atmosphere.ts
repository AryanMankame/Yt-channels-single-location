import { Color, type Material, Vector3, type WebGLProgramParametersWithUniforms } from "three";
import type { Palette } from "./palette";

/**
 * One atmosphere for everything. The sky, the water and every stone share these
 * uniform objects by reference, so distance always fades into the exact colour
 * of the sky behind it and nothing looks pasted in.
 */
export const air = {
  uTime: { value: 0 },
  uZenith: { value: new Color() },
  uMid: { value: new Color() },
  uHorizon: { value: new Color() },
  uSun: { value: new Color() },
  uSunDir: { value: new Vector3(0, 0.1, -1) },
  uDisc: { value: 0.015 },
  uGlow: { value: 1 },
  uStars: { value: 0 },
  uCloud: { value: 0.5 },
  uDeep: { value: new Color() },
  uMist: { value: 1 },
  uLamp: { value: 1 },
  uIsMoon: { value: 0 },
  /** 0..1, quiets the scene during UNBLOCK. */
  uHush: { value: 0 },
};

export function applyPalette(p: Palette): void {
  air.uZenith.value.copy(p.zenith);
  air.uMid.value.copy(p.mid);
  air.uHorizon.value.copy(p.horizon);
  air.uSun.value.copy(p.sun);
  air.uSunDir.value.copy(p.sunDir);
  air.uDisc.value = p.disc;
  air.uGlow.value = p.glow;
  air.uStars.value = p.stars;
  air.uCloud.value = p.cloud;
  air.uDeep.value.copy(p.deep);
  air.uMist.value = p.mist;
  air.uLamp.value = p.lamp;
  air.uIsMoon.value = p.isMoon;
}

/** GLSL: sky colour in a direction, and the haze that distance adds. */
export const AIR_GLSL = /* glsl */ `
uniform vec3 uZenith, uMid, uHorizon, uSun, uSunDir;
uniform float uGlow, uMist;

vec3 skyBase(vec3 d) {
  float h = max(d.y, 0.0);
  vec3 c = mix(uHorizon, uMid, 1.0 - exp(-h * 7.5));
  c = mix(c, uZenith, smoothstep(0.06, 0.7, h));
  float s = max(dot(d, uSunDir), 0.0);
  float low = exp(-h * 3.5);
  c += uSun * uGlow * (pow(s, 6.0) * 0.035 * low + pow(s, 60.0) * 0.17 + pow(s, 420.0) * 0.36);
  return c;
}

vec3 throughAir(vec3 color, vec3 world, float density) {
  vec3 ray = world - cameraPosition;
  float dist = length(ray);
  vec3 dir = ray / max(dist, 0.001);
  // Haze sits on the water and thins out with height.
  float height = exp(-max(world.y, 0.0) * 0.045);
  float haze = 1.0 - exp(-pow(dist * density * (0.55 + 0.45 * uMist), 1.35) * height);
  return mix(color, skyBase(normalize(vec3(dir.x, max(dir.y, 0.0) * 0.6, dir.z))), clamp(haze, 0.0, 1.0));
}
`;

const DENSITY = 0.0125;
export const HAZE = DENSITY.toFixed(5);

/**
 * Teach a built-in material to sit in this atmosphere. `key` must differ for
 * every different `extra`: three.js caches programs by source text, and all of
 * these share the same callback source.
 */
export function inAir<M extends Material>(material: M, key: string, extra?: (shader: WebGLProgramParametersWithUniforms) => void): M {
  material.customProgramCacheKey = () => `air/${key}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAirWorld;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 airWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          airWorld = instanceMatrix * airWorld;
        #endif
        vAirWorld = (modelMatrix * airWorld).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vAirWorld;\nuniform float uTime;\n${AIR_GLSL}`)
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
        gl_FragColor.rgb = throughAir(gl_FragColor.rgb, vAirWorld, ${HAZE});`,
      );
    extra?.(shader);
  };
  return material;
}
