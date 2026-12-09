import type { HoldRule } from "@andornaut/game-kit/runtime/input/hold";

import type { LiveTuning } from "../data/index.ts";
import { read } from "../rules/index.ts";

// The shared hold duration: a scene reads it when a press begins, a DOM action root when it is
// bound.
export function holdRule(tuning: LiveTuning, slopPx: number): HoldRule {
  return { holdMs: read(tuning, "seconds", "holdSeconds") * 1000, slopPx };
}

export const TILE_SLOP_PX = 10;
