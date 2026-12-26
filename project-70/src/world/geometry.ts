import { BufferAttribute, BufferGeometry, CatmullRomCurve3, LatheGeometry, Vector2, Vector3 } from "three";

/** Small deterministic random source, so the world is the same on every visit. */
export function seeded(seed: number): () => number {
  let a = (seed * 4294967296) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A beam with chamfered corners swept around part of a circle: the building
 * block for every arch and ring. Lies in the XY plane, centred on the origin.
 */
export function arcBeam(radius: number, width: number, depth: number, from: number, to: number, segments: number, chamfer = 0.18): BufferGeometry {
  const w = width / 2;
  const d = depth / 2;
  const c = Math.min(w, d) * 2 * chamfer;
  // Cross-section corners: x is outward, y is along the axis.
  const profile: [number, number][] = [
    [w - c, -d],
    [w, -d + c],
    [w, d - c],
    [w - c, d],
    [-w + c, d],
    [-w, d - c],
    [-w, -d + c],
    [-w + c, -d],
  ];
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const sides = profile.length;
  for (let s = 0; s < sides; s++) {
    const a = profile[s]!;
    const b = profile[(s + 1) % sides]!;
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const len = Math.hypot(ex, ey);
    const nx = ey / len;
    const ny = -ex / len;
    const base = position.length / 3;
    for (let i = 0; i <= segments; i++) {
      const t = from + ((to - from) * i) / segments;
      const cos = Math.cos(t);
      const sin = Math.sin(t);
      for (const p of [a, b]) {
        const r = radius + p[0];
        position.push(cos * r, sin * r, p[1]);
        normal.push(cos * nx, sin * nx, ny);
        uv.push(t * radius * 0.35, (p[0] + p[1]) * 0.35 + s * 0.13);
      }
    }
    for (let i = 0; i < segments; i++) {
      const k = base + i * 2;
      index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  // Close both ends unless this is a full ring.
  if (Math.abs(to - from) < Math.PI * 2 - 0.001) {
    for (const [t, flip] of [[from, true], [to, false]] as const) {
      const cos = Math.cos(t);
      const sin = Math.sin(t);
      const base = position.length / 3;
      for (const p of profile) {
        position.push(cos * (radius + p[0]), sin * (radius + p[0]), p[1]);
        normal.push(flip ? sin : -sin, flip ? -cos : cos, 0);
        uv.push(p[0], p[1]);
      }
      for (let i = 1; i < sides - 1; i++) {
        if (flip) index.push(base, base + i, base + i + 1);
        else index.push(base, base + i + 1, base + i);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}

/** Round platform with shallow steps going down into the water. */
export function steppedDisc(radius: number, steps: number, rise: number, tread: number, segments = 72): BufferGeometry {
  const points: Vector2[] = [new Vector2(0, steps * rise)];
  for (let s = 0; s < steps; s++) {
    const y = (steps - s) * rise;
    const r = radius + s * tread;
    points.push(new Vector2(r - 0.02, y), new Vector2(r, y - 0.02), new Vector2(r, y - rise));
  }
  points.push(new Vector2(radius + steps * tread, -0.8));
  // Lathe wants the profile from the outside in to face outward.
  return new LatheGeometry(points.reverse(), segments).toNonIndexed();
}

/** A worn, flat stepping stone. Slightly different for each seed. */
export function steppingStone(seed: number, radius: number, height: number): BufferGeometry {
  const rnd = seeded(seed);
  const lobes = Array.from({ length: 4 }, (_, i) => ({ k: i + 2, a: (0.075 / (i + 1)) * (0.5 + rnd()), p: rnd() * Math.PI * 2 }));
  const around = 56;
  const rings: [number, number, number][] = [
    // [radius factor, height, normal tilt]
    [0, 1, 0],
    [0.55, 1, 0],
    [0.88, 0.985, 0.12],
    [0.965, 0.93, 0.6],
    [1, 0.8, 1],
    [1.015, 0.3, 1],
    [0.97, -1.2, 1],
  ];
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const [f, h] of rings) {
    for (let i = 0; i <= around; i++) {
      const t = (i / around) * Math.PI * 2;
      const wobble = 1 + lobes.reduce((s, l) => s + l.a * Math.cos(l.k * t + l.p), 0);
      const r = radius * f * wobble;
      position.push(Math.cos(t) * r, height * h, Math.sin(t) * r);
      uv.push(Math.cos(t) * f * 0.5 + 0.5, Math.sin(t) * f * 0.5 + 0.5);
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < around; i++) {
      const a = r * (around + 1) + i;
      const b = a + around + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A tapering tube along points: trunk and branches. */
export function taperedTube(points: Vector3[], from: number, to: number, segments: number, sides: number): BufferGeometry {
  const curve = new CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(segments, false);
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const r = from + (to - from) * Math.pow(t, 0.8);
    const n = frames.normals[i]!;
    const b = frames.binormals[i]!;
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const dir = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a));
      position.push(p.x + dir.x * r, p.y + dir.y * r, p.z + dir.z * r);
      normal.push(dir.x, dir.y, dir.z);
      uv.push(s / sides, t * 4);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let s = 0; s < sides; s++) {
      const a = i * (sides + 1) + s;
      const b = a + sides + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}
