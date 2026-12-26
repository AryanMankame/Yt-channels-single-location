import { create } from "zustand";
import type { BreathPattern } from "@/lib/breath";

/**
 * Everything the world is allowed to know. It is a picture of the app's state,
 * never the source of it: no personal text, no history beyond "how many lights".
 */
export const PLACES = ["sanctuary", "training", "observatory", "arena", "archive"] as const;
export type PlaceKey = (typeof PLACES)[number];

/** Stones run from the near shore to the gate. */
export const STONES = 9;

/** What the person is doing, in the only terms the scene needs. */
export type WorldMode = "idle" | "choosing" | "step" | "arrived";

export interface WorldLantern {
  id: string;
  /** Stable 0..1 number that decides where this light floats. */
  seed: number;
}

export interface WorldState {
  place: PlaceKey;
  mode: WorldMode;
  /** Steps taken in this session. Each one is a stone further across. */
  stone: number;
  /** Size of the step being asked for, 0 (tiny, stone is close) to 1. */
  reach: number;
  /** Where the words begin on the home screen, 0..1 from the top. The first stone stands just above. */
  floor: number | null;
  breath: { pattern: BreathPattern; cycles: number; startedAt: number } | null;
  lanterns: WorldLantern[];
  /** A thought just set down on the water; it drifts away and dims. */
  setDownAt: number | null;
  /** Local hour 0..24. null follows the clock. */
  hour: number | null;
  calm: boolean;
  quality: "auto" | "low" | "high";
}

export interface WorldActions {
  show(patch: Partial<WorldState>): void;
}

export const useWorld = create<WorldState & WorldActions>((set) => ({
  place: "sanctuary",
  mode: "idle",
  stone: 0,
  reach: 0.6,
  floor: null,
  breath: null,
  lanterns: [],
  setDownAt: null,
  hour: null,
  calm: false,
  quality: "auto",
  show: (patch) => set(patch),
}));

/** Things a person can touch in the scene. Each has an ordinary button too. */
export type WorldPick = { type: "unblock" } | { type: "place"; place: PlaceKey } | { type: "lantern"; id: string };
