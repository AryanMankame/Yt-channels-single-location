import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { type Group, type Mesh, MeshBasicMaterial, type Texture } from "three";
import { arcBeam, steppingStone } from "./geometry";
import { STONES, stoneAt } from "./layout";
import { stoneMaterial } from "./materials";
import { ripple } from "./ripples";
import { useWorld, type WorldPick } from "./state";
import { ACCENT, beacon } from "./Water";

const TOP = 0.13;
const SUNK = -0.34;

/**
 * The path. At rest only the first stone is up, with the lime light under it.
 * In UNBLOCK there are only ever two: the one you are on, and the next. The
 * rest stay under the surface, because the rest is not needed yet.
 */
export function Stones({ grain, calm, onPick }: { grain: Texture; calm: boolean; onPick: (p: WorldPick) => void }) {
  const stones = useRef<(Group | null)[]>([]);
  const inlay = useRef<Mesh>(null);
  const strength = useRef(0);

  const parts = useMemo(() => {
    const material = stoneMaterial(grain, "#b9c2b9", 0.07);
    const glow = new MeshBasicMaterial({ color: ACCENT.clone().multiplyScalar(1.5), transparent: true, opacity: 0 });
    const shapes = Array.from({ length: STONES }, (_, i) => steppingStone(0.17 + i * 0.137, i === 0 ? 0.62 : 0.5 + ((i * 37) % 11) * 0.012, TOP));
    const ring = arcBeam(0.36, 0.022, 0.012, 0, Math.PI * 2, 64, 0.3);
    return { material, glow, shapes, ring };
  }, [grain]);

  useEffect(
    () => () => {
      parts.material.dispose();
      parts.glow.dispose();
      parts.ring.dispose();
      for (const s of parts.shapes) s.dispose();
    },
    [parts],
  );

  const risen = useRef<boolean[]>([]);

  useFrame((_, dt) => {
    const { mode, stone, place } = useWorld.getState();
    const active = mode === "idle" || mode === "choosing" ? 0 : Math.min(stone + (mode === "arrived" ? 0 : 1), STONES - 1);
    const k = calm ? 1 : 1 - Math.exp(-dt * 2.6);
    for (let i = 0; i < STONES; i++) {
      const g = stones.current[i];
      if (!g) continue;
      const up = i === active || i === active - 1;
      const goal = up ? 0 : SUNK;
      g.position.y += (goal - g.position.y) * k;
      if (up && !risen.current[i] && i > 0) ripple(stoneAt(i).x, stoneAt(i).z, 0.9, 0.15);
      risen.current[i] = up;
    }
    const at = stoneAt(active);
    const wanted = place !== "sanctuary" ? 0.35 : mode === "arrived" ? 0.25 : 1;
    strength.current += (wanted - strength.current) * k;
    const breath = 0.86 + 0.14 * Math.sin(performance.now() / 1400);
    beacon.set(beacon.x + (at.x - beacon.x) * k, beacon.y + (at.z - beacon.y) * k, 0.86, strength.current * breath);
    if (inlay.current) {
      inlay.current.position.set(beacon.x, TOP + 0.008 + (stones.current[active]?.position.y ?? 0), beacon.y);
      parts.glow.opacity = strength.current * breath;
    }
  });

  const open = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (useWorld.getState().mode === "idle") onPick({ type: "unblock" });
  };

  return (
    <group>
      {parts.shapes.map((shape, i) => {
        const p = stoneAt(i);
        return (
          <group key={i} position={[p.x, i === 0 ? 0 : SUNK, p.z]} ref={(g) => void (stones.current[i] = g)}>
            <mesh geometry={shape} material={parts.material} onClick={i === 0 ? open : undefined} />
          </group>
        );
      })}
      <mesh ref={inlay} geometry={parts.ring} material={parts.glow} rotation-x={-Math.PI / 2} />
    </group>
  );
}
