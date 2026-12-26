import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BoxGeometry, type BufferGeometry, CylinderGeometry, type Group, LatheGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { arcBeam, seeded } from "./geometry";
import { FAR_PLACES } from "./layout";
import { farMaterial, lampMaterial } from "./materials";
import { type PlaceKey, useWorld, type WorldPick } from "./state";

type Far = Exclude<PlaceKey, "sanctuary">;
interface Shape {
  stone: BufferGeometry;
  lamps: BufferGeometry;
}

const join = (list: BufferGeometry[]) => {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
  return mergeGeometries(flat)!;
};

/** The rock a place floats on: flat above, ragged below. */
function floe(radius: number, depth: number, seed: number): BufferGeometry {
  const rnd = seeded(seed);
  const profile = [
    [0.02, -depth],
    [radius * 0.12, -depth * 0.94],
    [radius * 0.2, -depth * 0.7],
    [radius * 0.38, -depth * 0.55],
    [radius * 0.5, -depth * 0.36],
    [radius * 0.78, -depth * 0.24],
    [radius * 0.93, -depth * 0.1],
    [radius, -0.02],
    [radius * 0.99, 0.05],
    [0, 0.05],
  ].map(([x, y]) => new Vector2(x, y));
  const g = new LatheGeometry(profile, 40);
  const p = g.getAttribute("position");
  const bumps = Array.from({ length: 6 }, (_, i) => ({ k: i * 2 + 2, a: 0.13 / (i + 1), at: rnd() * 6.28 }));
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y > -0.01) continue;
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const f = 1 + bumps.reduce((s, b) => s + b.a * Math.sin(b.k * a + b.at + y * 1.4), 0);
    p.setXYZ(i, p.getX(i) * f, y * (0.84 + 0.2 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 11 + 2)), p.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, turn = 0) => {
  const g = new BoxGeometry(w, h, d);
  g.rotateY(turn);
  g.translate(x, y, z);
  return g;
};

const BUILD: Record<Far, () => Shape> = {
  // Thin leaves of stone fanned like the pages of a standing book, lit between.
  archive() {
    const stone: BufferGeometry[] = [floe(4.7, 3.4, 0.21)];
    const lamps: BufferGeometry[] = [];
    const many = 11;
    for (let i = 0; i < many; i++) {
      const u = (i / (many - 1)) * 2 - 1;
      const h = 2.2 + 5.6 * Math.pow(Math.cos(u * 1.25), 1.5) * (i % 2 ? 0.86 : 1);
      stone.push(box(0.2, h, 1.7 - Math.abs(u) * 0.5, u * 3.5, h / 2, -Math.abs(u) * 0.9, u * -0.55));
      if (i < many - 1) {
        const m = u + 1 / (many - 1);
        const lh = (2.2 + 5.6 * Math.pow(Math.cos(m * 1.25), 1.5)) * (0.34 + 0.2 * ((i * 7) % 5) * 0.4);
        lamps.push(box(0.16, lh, 0.04, m * 3.5, lh / 2 + 0.1, -Math.abs(m) * 0.9 - 0.5, 0));
      }
    }
    return { stone: join(stone), lamps: join(lamps) };
  },
  // A dome with an open slit, inside a tilted ring.
  observatory() {
    const dome = new LatheGeometry(
      Array.from({ length: 15 }, (_, i) => new Vector2(Math.cos((i / 14) * Math.PI * 0.5) * 2.7 + 0.001, Math.sin((i / 14) * Math.PI * 0.5) * 2.7)),
      44,
      0.14,
      Math.PI * 2 - 0.28,
    );
    dome.rotateY(0.18);
    dome.translate(0, 1.7, 0);
    const drum = new CylinderGeometry(2.72, 2.95, 1.7, 44);
    drum.translate(0, 0.85, 0);
    const ring = arcBeam(4.35, 0.2, 0.34, 0, Math.PI * 2, 96);
    ring.rotateX(Math.PI / 2 - 0.42);
    ring.rotateZ(0.2);
    ring.translate(0, 2.7, 0);
    const glow = new CylinderGeometry(2.35, 2.35, 0.03, 32, 1, true);
    glow.translate(0, 1.55, 0);
    return {
      stone: join([floe(4.6, 3.2, 0.62), dome, drum, ring]),
      lamps: join([box(0.62, 2.5, 0.05, 0.0, 2.85, 2.2, 0), glow]),
    };
  },
  // Terraces that climb: each one a little higher than the last.
  training() {
    const stone: BufferGeometry[] = [floe(7.2, 3.6, 0.44)];
    const lamps: BufferGeometry[] = [];
    for (let i = 0; i < 8; i++) {
      const a = -0.5 + i * 0.56;
      const r = 4.6 - i * 0.42;
      const h = 0.55 + i * 0.86;
      const w = 1.75 - i * 0.09;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.8;
      const drum = new CylinderGeometry(w, w * 1.03, h, 30);
      drum.translate(x, h / 2, z);
      stone.push(drum);
      const rim = arcBeam(w + 0.01, 0.03, 0.05, 0, Math.PI * 2, 30);
      rim.rotateX(Math.PI / 2);
      rim.translate(x, h - 0.1, z);
      lamps.push(rim);
    }
    return { stone: join(stone), lamps: join(lamps) };
  },
  // A ring of uprights around open ground.
  arena() {
    const stone: BufferGeometry[] = [floe(8.2, 3.2, 0.83)];
    const lamps: BufferGeometry[] = [];
    const many = 26;
    for (let i = 0; i < many; i++) {
      const a = (i / many) * Math.PI * 2;
      const h = 2.6 + 1.5 * Math.pow(Math.abs(Math.sin(a * 0.5 + 0.4)), 2);
      const slab = box(0.5, h, 0.95, 0, h / 2, 0);
      slab.rotateX(-0.17);
      slab.rotateY(-a + Math.PI / 2);
      slab.translate(Math.cos(a) * 6.9, 0, Math.sin(a) * 6.0);
      stone.push(slab);
    }
    for (const r of [5.4, 4.6, 3.8]) {
      const step = arcBeam(r, 0.72, 0.3 * (r - 3.2), 0, Math.PI * 2, 56);
      step.rotateX(Math.PI / 2);
      step.translate(0, 0.15 * (r - 3.2), 0);
      stone.push(step);
    }
    const floor = new CylinderGeometry(3.3, 3.3, 0.04, 40);
    floor.translate(0, 0.09, 0);
    lamps.push(floor);
    return { stone: join(stone), lamps: join(lamps) };
  },
};

const HOVER: Record<Far, number> = { archive: 3.6, observatory: 4.4, training: 3.4, arena: 3.0 };

/** The rest of the world, out on the water, already lit. */
export function Places({ calm, onPick }: { calm: boolean; onPick: (p: WorldPick) => void }) {
  const material = useMemo(() => farMaterial(), []);
  const lamp = useMemo(() => lampMaterial("#ffc987", 1.35), []);
  useEffect(
    () => () => {
      material.dispose();
      lamp.dispose();
    },
    [material, lamp],
  );
  return (
    <>
      {(Object.keys(FAR_PLACES) as Far[]).map((key, i) => (
        <Place key={key} name={key} phase={i * 1.9} calm={calm} onPick={onPick} material={material} lamp={lamp} />
      ))}
    </>
  );
}

function Place({
  name,
  phase,
  calm,
  onPick,
  material,
  lamp,
}: {
  name: Far;
  phase: number;
  calm: boolean;
  onPick: (p: WorldPick) => void;
  material: ReturnType<typeof farMaterial>;
  lamp: ReturnType<typeof lampMaterial>;
}) {
  const group = useRef<Group>(null);
  const shape = useMemo(() => BUILD[name](), [name]);
  useEffect(
    () => () => {
      shape.stone.dispose();
      shape.lamps.dispose();
    },
    [shape],
  );
  useFrame(({ clock }) => {
    if (!group.current || calm) return;
    group.current.position.y = HOVER[name] + Math.sin(clock.elapsedTime * 0.22 + phase) * 0.12;
  });
  const go = (e: ThreeEvent<MouseEvent>) => {
    if (useWorld.getState().mode !== "idle") return;
    e.stopPropagation();
    onPick({ type: "place", place: name });
  };
  const at = FAR_PLACES[name];
  return (
    <group ref={group} position={[at.x, HOVER[name], at.z]}>
      <mesh geometry={shape.stone} material={material} onClick={go} />
      <mesh geometry={shape.lamps} material={lamp} />
    </group>
  );
}
