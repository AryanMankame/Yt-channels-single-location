import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CylinderGeometry, type Group, type PointLight, type Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { air } from "./atmosphere";
import { arcBeam, seeded, steppedDisc } from "./geometry";
import { GATE, GATE_RADIUS } from "./layout";
import { lampMaterial, stoneMaterial } from "./materials";

const FULL = Math.PI * 2;

/** Three lamps left burning on the landing: x, z, height. They are always lit. */
const LAMPS: [number, number, number][] = [
  [-1.72, 0.75, 0.3],
  [-1.42, 1.12, 0.19],
  [1.62, 0.9, 0.24],
];

/**
 * The gate. A whole ring of pale stone, half of it under the water line, with
 * two broken outer rings that turn slowly around it. What you see in the water
 * is a real reflection.
 */
export function Gate({ grain, calm }: { grain: Texture; calm: boolean }) {
  const outer = useRef<Group>(null);
  const middle = useRef<Group>(null);
  const light = useRef<PointLight>(null);

  const parts = useMemo(() => {
    const stone = stoneMaterial(grain);
    const lamp = lampMaterial("#ffd7a1", 1.9);
    const flame = lampMaterial("#ffa24d", 1.5);
    return {
      stone,
      lamp,
      flame,
      ring: arcBeam(GATE_RADIUS, 0.36, 0.78, 0, FULL, 160, 0.16),
      seam: arcBeam(GATE_RADIUS - 0.185, 0.02, 0.05, 0, FULL, 160, 0.05),
      middle: mergeGeometries([
        arcBeam(GATE_RADIUS + 0.62, 0.15, 0.36, 0.25, 1.95, 72),
        arcBeam(GATE_RADIUS + 0.62, 0.15, 0.36, 2.35, 4.1, 72),
        arcBeam(GATE_RADIUS + 0.62, 0.15, 0.36, 4.6, 6.0, 60),
      ])!,
      outer: mergeGeometries([
        arcBeam(GATE_RADIUS + 1.22, 0.085, 0.2, 0.1, 1.15, 48),
        arcBeam(GATE_RADIUS + 1.22, 0.085, 0.2, 1.5, 3.4, 84),
        arcBeam(GATE_RADIUS + 1.22, 0.085, 0.2, 3.9, 5.7, 80),
      ])!,
      landing: steppedDisc(2.35, 3, 0.13, 0.42),
      flames: mergeGeometries(
        LAMPS.map(([x, z, h]) => {
          const g = new CylinderGeometry(0.085, 0.07, h, 12);
          g.translate(x, 0.3 + h / 2, z);
          return g;
        }),
      )!,
    };
  }, [grain]);

  useEffect(
    () => () => {
      for (const p of Object.values(parts)) p.dispose();
    },
    [parts],
  );

  useFrame((_, dt) => {
    if (light.current) {
      const t = calm ? 0 : air.uTime.value;
      light.current.intensity = (9 + Math.sin(t * 2.1) * 0.5 + Math.sin(t * 5.3) * 0.25) * air.uLamp.value;
    }
    if (calm) return;
    if (middle.current) middle.current.rotation.z += dt * 0.012;
    if (outer.current) outer.current.rotation.z -= dt * 0.019;
  });

  return (
    <group position={GATE}>
      <mesh geometry={parts.ring} material={parts.stone} />
      <mesh geometry={parts.seam} material={parts.lamp} />
      <group ref={middle} position-z={-0.3}>
        <mesh geometry={parts.middle} material={parts.stone} />
      </group>
      <group ref={outer} position-z={-0.62}>
        <mesh geometry={parts.outer} material={parts.stone} />
      </group>
      <mesh geometry={parts.landing} material={parts.stone} position-y={-0.09} />
      <mesh geometry={parts.flames} material={parts.flame} />
      <pointLight ref={light} position={[-0.5, 0.95, 0.9]} color="#ff9d52" distance={9} decay={1.8} />
      <Standing grain={grain} />
    </group>
  );
}

/** Slender uprights receding on both sides, to give the water depth and scale. */
function Standing({ grain }: { grain: Texture }) {
  const { geometry, material } = useMemo(() => {
    const rnd = seeded(0.413);
    const slabs = [];
    const rows: [number, number][] = [
      [-7.6, 9.5],
      [7.9, 7.0],
      [-9.8, 1.5],
      [10.6, -2.0],
      [-7.2, -8.5],
      [8.1, -13.0],
      [-18.5, -15.0],
      [14.0, -24.0],
      [-9.5, -31.0],
    ];
    for (const [x, z] of rows) {
      const tall = 3.4 + rnd() * 4.6;
      const g = arcBeam(60, 0.55 + rnd() * 0.3, 0.3 + rnd() * 0.12, 0, tall / 60, 3, 0.14);
      // A very slight curve, straightened up and set in the water.
      g.translate(-60, 0, 0);
      g.rotateY(rnd() * 0.7 - 0.35);
      g.translate(x, -0.6, z);
      slabs.push(g);
    }
    return { geometry: mergeGeometries(slabs)!, material: stoneMaterial(grain, "#aeb9b1", 0.6) };
  }, [grain]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} />;
}
