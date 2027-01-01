// The light everything in the meadow shares: one low sun, the sky, and the
// grass throwing some of it back up. All shaders take their light from here.
import * as T from "three";

export const light = {
  uSun: { value: new T.Vector3(-0.62, 0.5, -0.6).normalize() }, // towards the sun
  uSunColor: { value: new T.Color(3.5, 2.75, 1.75) },
  uSky: { value: new T.Color(0.6, 0.68, 0.8) },
  uFill: { value: new T.Color(0.46, 0.37, 0.24) }, // warm light from the viewer's side, like a photographer's reflector
  uBounce: { value: new T.Color(0.4, 0.36, 0.22) },
  uEye: { value: new T.Vector3() }, // where the camera is
  uTime: { value: 0 },
  uPixel: { value: 0.001 }, // how wide one pixel is at one metre
  uShadow: { value: null },
  uShadowMap: { value: new T.Matrix4() },
  uBreeze: { value: new T.Vector2(1, 0) },
  uSurround: { value: null }, // picture of what is all around
  uFeet: { value: Array.from({ length: 7 }, () => new T.Vector4(0, 9, 0, 0.05)) }, // places that press on the grass
};

export const LIGHT = /* glsl */ `
  precision highp float;
  precision highp sampler2DShadow;
  uniform vec3 uSun, uSunColor, uSky, uBounce, uFill, uEye;
  uniform float uTime, uPixel;
  uniform vec2 uBreeze;
  uniform sampler2DShadow uShadow;
  uniform mat4 uShadowMap;
  uniform vec4 uFeet[7];

  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  /** How much sun reaches a point: 1 in the open, 0 in shade. */
  float sunAt(vec3 p, float soft) {
    vec3 s = (uShadowMap * vec4(p, 1.)).xyz * .5 + .5;
    vec2 e = abs(s.xy - .5);
    if (max(e.x, e.y) > .49 || s.z > 1.) return 1.;
    float r = soft / 1024., z = s.z - .0012;
    return (textureLod(uShadow, vec3(s.xy + vec2(-.94, .34) * r, z), 0.) + textureLod(uShadow, vec3(s.xy + vec2(.34, .94) * r, z), 0.)
          + textureLod(uShadow, vec3(s.xy + vec2(.94, -.34) * r, z), 0.) + textureLod(uShadow, vec3(s.xy + vec2(-.34, -.94) * r, z), 0.)) * .25;
  }
  vec3 around(vec3 n) { return mix(uBounce, uSky, smoothstep(-.9, .9, n.y)); }
  /** From light to what a screen shows, with soft highlights like film. */
  vec3 film(vec3 c) {
    c *= .78;
    c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
    return pow(clamp(c, 0., 1.), vec3(.4545));
  }
`;

/** Bones, for everything that is part of him. */
export const BONES = 46;
export const SKINNING = /* glsl */ `
  uniform vec4 uBones[${BONES * 3}];
  mat4 boneMix(vec4 b, vec4 w) {
    vec4 x = vec4(0), y = vec4(0), z = vec4(0);
    for (int i = 0; i < 4; i++) { int k = int(b[i] + .5) * 3; x += uBones[k] * w[i]; y += uBones[k + 1] * w[i]; z += uBones[k + 2] * w[i]; }
    return transpose(mat4(x, y, z, vec4(0, 0, 0, 1)));
  }
`;
