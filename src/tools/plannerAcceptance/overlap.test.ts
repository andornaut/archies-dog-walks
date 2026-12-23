import { expect, it } from "vitest";

import { WORLD } from "../../data/world.ts";
import { movementOf, type WalkItemKind } from "../../runner/index.ts";
import { moverFixture } from "../../testing/moverFixtures.ts";
import {
  FASTEST_WALKER,
  GAME_ROAD,
  inZone,
  REAL,
  realRun,
  ROAD_LENGTH,
} from "../../testing/planner.ts";
import { standingOverlaps } from "./overlap.ts";

// A stop-and-go across of the game's data on a hand-built road: a bin on its row in a lane it
// crosses overlaps it, one two roads farther on does not, and a dart on the same path overlaps
// neither.
it("names a standing obstacle where a mover other than a dart crosses", () => {
  const crossers = WORLD.zones.flatMap(({ id, weights }) =>
    [...Object.entries(weights.minorObstacles), ...Object.entries(weights.obstacles)].flatMap(
      ([kind, weight]) =>
        weight > 0 && movementOf(REAL, kind as WalkItemKind)?.kind === "stopAndGoAcross"
          ? [{ kind: kind as WalkItemKind, zone: id }]
          : [],
    ),
  );
  const [{ kind, zone } = { kind: undefined, zone: undefined }] = crossers;
  if (kind === undefined) {
    throw new Error("Expected a zone that weighs a stop-and-go across");
  }
  const { lane, mover } = moverFixture(
    REAL,
    GAME_ROAD,
    inZone(realRun(REAL, FASTEST_WALKER), zone, 0),
    { placement: "native-default", seed: 1 },
    kind,
  );
  if (mover.motion !== "cross" || mover.pause === undefined) {
    throw new Error(`Expected ${kind} to pause as it crosses`);
  }
  const crosser = { distance: 2000, kind, lane, mover };
  const row = crosser.distance - mover.enterTravel + mover.warning;
  const bin = (distance: number) => ({ distance, kind: "trashCan", lane: 2 }) as const;
  expect(standingOverlaps(REAL, GAME_ROAD, [crosser, bin(row)])).toEqual([
    `trashCan at ${row} on ${kind} at ${crosser.distance}`,
  ]);
  expect(standingOverlaps(REAL, GAME_ROAD, [crosser, bin(row + 2 * ROAD_LENGTH)])).toEqual([]);
  const { pause, ...dart } = mover;
  expect(pause.length).toBeGreaterThan(0);
  expect(standingOverlaps(REAL, GAME_ROAD, [{ ...crosser, mover: dart }, bin(row)])).toEqual([]);
});
