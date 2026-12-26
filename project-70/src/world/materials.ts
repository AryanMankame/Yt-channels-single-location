import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, type Texture } from "three";
import { air, inAir } from "./atmosphere";

/**
 * Stone for the near world: pale, dry above, dark and slightly glossy where
 * the water has been.
 */
export function stoneMaterial(grain: Texture, color = "#c4cbc2", wetLine = 0.34): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color, roughness: 0.82, metalness: 0, envMapIntensity: 1 });
  return inAir(m, "stone", (shader) => {
    shader.uniforms.tGrain = { value: grain };
    shader.uniforms.uWetLine = { value: wetLine };
    shader.fragmentShader = shader.fragmentShader
      .replace("varying vec3 vAirWorld;", "varying vec3 vAirWorld;\nuniform sampler2D tGrain;\nuniform float uWetLine;")
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        vec3 gp = vAirWorld;
        float grain = texture2D(tGrain, gp.xy * 0.42 + gp.z * 0.31).b * 0.6 + texture2D(tGrain, gp.zy * 1.3 + gp.x * 0.7).g * 0.4;
        float broad = texture2D(tGrain, gp.xy * 0.07 + gp.z * 0.05).r;
        float fleck = texture2D(tGrain, gp.xz * 2.7 + gp.y * 1.9).b;
        diffuseColor.rgb *= 0.36 + 0.92 * grain + 0.34 * fleck;
        diffuseColor.rgb *= mix(vec3(0.86, 0.93, 0.90), vec3(1.05, 1.01, 0.95), smoothstep(0.35, 0.7, broad));
        float wet = 1.0 - smoothstep(0.0, uWetLine, gp.y + (broad - 0.5) * 0.22);
        diffuseColor.rgb *= mix(1.0, 0.34, wet);
        roughnessFactor = mix(roughnessFactor * (0.86 + grain * 0.3), 0.22, wet);`,
      );
  });
}

/** Lit seams and windows. Warm, never lime. */
export function lampMaterial(color = "#ffcf94", strength = 2.2): MeshBasicMaterial {
  const m = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide });
  return inAir(m, "lamp", (shader) => {
    shader.uniforms.uLampLevel = air.uLamp;
    shader.fragmentShader = shader.fragmentShader
      .replace("varying vec3 vAirWorld;", "varying vec3 vAirWorld;\nuniform float uLampLevel;")
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.rgb *= 0.35 + 0.65 * uLampLevel;");
  });
}

/** Distant architecture: mostly silhouette, shaped by the haze. */
export function farMaterial(): MeshStandardMaterial {
  return inAir(new MeshStandardMaterial({ color: "#8d9a96", roughness: 0.95, metalness: 0, envMapIntensity: 0.9 }), "far");
}
