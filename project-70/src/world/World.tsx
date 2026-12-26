import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  type DirectionalLight,
  Mesh,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  type WebGLRenderTarget,
} from "three";
import { air, applyPalette } from "./atmosphere";
import { Gate } from "./Gate";
import { Lanterns } from "./Lanterns";
import { paletteAt } from "./palette";
import { Places } from "./Places";
import { motion, Rig } from "./Rig";
import { Mist, Motes, Reeds } from "./Shore";
import { Sky, skyMaterial } from "./Sky";
import { useWorld, type WorldPick } from "./state";
import { Stones } from "./Stones";
import { bakeTextures, type WorldTextures } from "./textures";
import { Tree } from "./Tree";
import { Water } from "./Water";

/** What each tier spends. `every` 2 redraws the reflection on every other frame. */
const TIERS = {
  low: { dpr: 1, mirror: 0.36, every: 2, leaves: 520, reeds: 90, motes: 22, sheets: 3 },
  mid: { dpr: 1.5, mirror: 0.5, every: 1, leaves: 1100, reeds: 170, motes: 44, sheets: 5 },
  high: { dpr: 2, mirror: 0.6, every: 1, leaves: 1700, reeds: 240, motes: 70, sheets: 5 },
} as const;
type Tier = keyof typeof TIERS;

function firstGuess(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const small = (nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4;
  return small ? "low" : "mid";
}

export interface WorldProps {
  onPick: (pick: WorldPick) => void;
  /** First real frame is on screen. */
  onReady?: () => void;
  /** No WebGL, a lost context or a crash. The app carries on without the world. */
  onFail?: (reason: string) => void;
}

export default function World({ onPick, onReady, onFail }: WorldProps) {
  const calm = useWorld((s) => s.calm);
  const wish = useWorld((s) => s.quality);
  const cut = useWorld((s) => (s.calm ? `${s.place}/${s.mode}/${s.stone}` : ""));
  const [tier, setTier] = useState<Tier>(firstGuess);
  const [shrink, setShrink] = useState(1);
  const active: Tier = wish === "auto" ? tier : wish;
  const spend = TIERS[active];
  const dpr = Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio : 1, spend.dpr) * (wish === "auto" ? shrink : 1);

  // Too slow for a second or two: first fewer pixels, then a lighter scene.
  const struggle = () => {
    if (wish !== "auto") return;
    if (shrink > 0.75) setShrink(shrink - 0.2);
    else if (tier !== "low") setTier("low");
  };

  return (
    <Guard onFail={onFail}>
      <Canvas
        frameloop="never"
        dpr={dpr}
        camera={{ near: 0.1, far: 700, fov: 46 }}
        gl={{ antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" }}
        style={{ touchAction: "none" }}
        fallback={null}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
          gl.outputColorSpace = SRGBColorSpace;
          gl.domElement.addEventListener("webglcontextlost", () => onFail?.("context lost"), { once: true });
        }}
      >
        <Loop calm={calm} onStruggle={struggle} />
        <Contents spend={spend} calm={calm} onPick={onPick} onReady={onReady} />
      </Canvas>
      {calm && <div key={cut} className="world-cut" aria-hidden />}
    </Guard>
  );
}

interface ContentsProps {
  spend: (typeof TIERS)[Tier];
  calm: boolean;
  onPick: (p: WorldPick) => void;
  onReady?: () => void;
}

function Contents({ spend, calm, onPick, onReady }: ContentsProps) {
  const gl = useThree((s) => s.gl);
  const dpr = useThree((s) => s.viewport.dpr);
  const height = useThree((s) => s.size.height);
  const now = useMemo(() => new Date(), []);
  const [baked, setBaked] = useState<WorldTextures | null>(null);

  useEffect(() => {
    const made = bakeTextures(gl);
    // Drawing needs the GPU, so it can only happen after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBaked(made);
    return () => made.dispose();
  }, [gl]);

  if (!baked) return null;
  return (
    <>
      <Rig calm={calm} />
      <Daylight cloud={baked.cloud} now={now} />
      <Sky cloud={baked.cloud} now={now} />
      <Water waves={baked.waves} scale={spend.mirror} every={spend.every} />
      <Gate grain={baked.cloud} calm={calm} />
      <Tree grain={baked.cloud} leaves={spend.leaves} calm={calm} />
      <Stones grain={baked.cloud} calm={calm} onPick={onPick} />
      <Places calm={calm} onPick={onPick} />
      <Lanterns onPick={onPick} />
      <Reeds count={spend.reeds} />
      <Mist cloud={baked.cloud} sheets={spend.sheets} />
      {!calm && <Motes count={spend.motes} dpr={dpr} height={height} />}
      <Settled onReady={onReady} />
    </>
  );
}

/** Reports once the whole scene has really been drawn, not just mounted. */
function Settled({ onReady }: { onReady?: () => void }) {
  const drawn = useRef(0);
  useEffect(() => {
    motion.settled = false;
    drawn.current = 0;
  }, []);
  useFrame(() => {
    if (++drawn.current !== 4) return;
    motion.settled = true;
    onReady?.();
  });
  return null;
}

const hourOf = (d: Date) => d.getHours() + d.getMinutes() / 60;

/** Sets the light for the time of day, and lights the stone with that same sky. */
function Daylight({ cloud, now }: { cloud: Texture; now: Date }) {
  const { gl, scene } = useThree();
  const fixed = useWorld((s) => s.hour);
  const [clock, setClock] = useState(() => hourOf(now));
  const key = useRef<DirectionalLight>(null);
  const hour = fixed ?? clock;

  useEffect(() => {
    const id = setInterval(() => setClock(hourOf(new Date())), 120_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const p = paletteAt(hour);
    applyPalette(p);
    if (key.current) {
      key.current.color.copy(p.key);
      key.current.intensity = p.keyPower;
      // Raised a little above the real sun, so edges catch light even at dusk.
      key.current.position.copy(p.sunDir).multiplyScalar(60);
      key.current.position.y = Math.max(key.current.position.y, 22);
      key.current.position.x += 16;
    }
    const box = new Scene();
    const sky = new Mesh(new SphereGeometry(300, 24, 16), skyMaterial(cloud, now, 1));
    box.add(sky);
    const generator = new PMREMGenerator(gl);
    const target: WebGLRenderTarget = generator.fromScene(box, 0.02, 0.1, 700);
    scene.environment = target.texture;
    scene.environmentIntensity = p.ambient;
    generator.dispose();
    sky.geometry.dispose();
    sky.material.dispose();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [cloud, gl, hour, now, scene]);

  return <directionalLight ref={key} />;
}

/**
 * The frame governor. 60 while the camera moves, 30 at rest, nothing at all in
 * a hidden tab, and in calm mode only when something changed.
 */
function Loop({ calm, onStruggle }: { calm: boolean; onStruggle: () => void }) {
  const advance = useThree((s) => s.advance);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const wake = useRef(0);
  const live = useRef(onStruggle);
  useEffect(() => {
    live.current = onStruggle;
  });

  useEffect(() => {
    // Anything that changes the picture keeps it drawing for a moment.
    const stir = () => (wake.current = performance.now() + 1500);
    stir();
    return useWorld.subscribe(stir);
  }, []);
  useEffect(() => {
    wake.current = performance.now() + 1500;
  }, [size, dpr]);

  useFrame((_, dt) => {
    air.uTime.value += Math.min(dt, 0.1);
  }, -3);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let seen = last;
    let time = 0;
    let frames = 0;
    let slow = 0;
    let count = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const gap = t - seen;
      seen = t;
      if (document.hidden || gap > 400) {
        last = t;
        if (document.hidden) return;
      }
      // The gap between display ticks stretches when the GPU cannot keep up.
      if (frames > 30 && gap < 400) {
        count++;
        slow += gap > 27 ? 1 : 0;
        if (count === 100) {
          if (slow > 55) live.current();
          count = slow = 0;
        }
      }
      const awake = motion.busy || !motion.settled || t < wake.current;
      if (calm && !awake) return;
      const wait = awake ? 0 : 1000 / 30 - 4;
      if (t - last < wait) return;
      time += Math.min((t - last) / 1000, 0.1);
      last = t;
      advance(time);
      frames++;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [advance, calm]);

  return null;
}

/** A crash in the picture must never take the help down with it. */
class Guard extends Component<{ children: ReactNode; onFail?: (reason: string) => void }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  override componentDidCatch(error: Error) {
    this.props.onFail?.(error.message);
  }
  override render() {
    return this.state.broken ? null : this.props.children;
  }
}
