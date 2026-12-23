import { randomInt } from "@andornaut/game-kit/runtime/random";

import { MAX_SEED } from "../index.ts";

// A walk's seed: uniform over the seeds seededRandom distinguishes.
export function randomSeed(): number {
  return randomInt(Math.random, 0, MAX_SEED + 1);
}
