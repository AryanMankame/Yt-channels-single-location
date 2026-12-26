import {
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  type Texture,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";

/**
 * Two small tiling textures, drawn once on the GPU at start-up, so the world
 * ships no image files and the per-frame shaders only do lookups.
 *   cloud: soft layered noise (r, g at two scales)
 *   waves: surface slope in rg, height in b
 */
const NOISE = /* glsl */ `
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}
float grad(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash2(mod(i, per)), f);
  float b = dot(hash2(mod(i + vec2(1.0, 0.0), per)), f - vec2(1.0, 0.0));
  float c = dot(hash2(mod(i + vec2(0.0, 1.0), per)), f - vec2(0.0, 1.0));
  float d = dot(hash2(mod(i + vec2(1.0, 1.0), per)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 uv, float per, float seed) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * grad(uv * per + seed, per);
    per *= 2.0; a *= 0.5;
  }
  return s;
}
`;

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

function bake(gl: WebGLRenderer, size: number, body: string): WebGLRenderTarget {
  const target = new WebGLRenderTarget(size, size, {
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    magFilter: LinearFilter,
    minFilter: LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
    anisotropy: 4,
  });
  const material = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: `precision highp float; varying vec2 vUv; ${NOISE} void main() { ${body} }`,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  const scene = new Scene();
  scene.add(quad);
  const before = gl.getRenderTarget();
  gl.setRenderTarget(target);
  gl.render(scene, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
  gl.setRenderTarget(before);
  quad.geometry.dispose();
  material.dispose();
  return target;
}

export interface WorldTextures {
  cloud: Texture;
  waves: Texture;
  dispose(): void;
}

export function bakeTextures(gl: WebGLRenderer): WorldTextures {
  const cloud = bake(
    gl,
    256,
    `float a = fbm(vUv, 4.0, 0.0), b = fbm(vUv, 8.0, 17.0), c = fbm(vUv, 16.0, 41.0);
     gl_FragColor = vec4(0.5 + a * 0.9, 0.5 + b * 0.9, 0.5 + c * 0.9, 1.0);`,
  );
  const waves = bake(
    gl,
    256,
    `float e = 1.0 / 256.0;
     #define H(o) (fbm(vUv + o, 4.0, 3.0) * 0.8 + fbm(vUv + o, 8.0, 29.0) * 0.45)
     float h = H(vec2(0.0));
     vec2 s = vec2(H(vec2(e, 0.0)) - h, H(vec2(0.0, e)) - h) / e;
     gl_FragColor = vec4(0.5 + s * 0.085, 0.5 + h * 0.8, 1.0);`,
  );
  return {
    cloud: cloud.texture,
    waves: waves.texture,
    dispose() {
      cloud.dispose();
      waves.dispose();
    },
  };
}
