import { describe, expect, it } from "vitest";

import { LANE_COUNT } from "../data/screen.ts";
import type { ZoneId } from "../data/types.ts";
import { GAME_ROAD, inZone, REAL, realRun } from "../testing/planner.ts";
import { createLaneClearance } from "./slotLaneClearance.ts";
import { rowSpacing, type SpawnPlan, zoneRows } from "./spawning.ts";
import { startRoad } from "./walk/step.ts";
import { planZoneWithContext, type ZonePlanObservation } from "./zonePlan.ts";

const geometry: Omit<SpawnPlan<string>, "quotas"> = {
  cellInset: 5,
  cellLength: 30,
  laneCount: 4,
  laneInset: 5,
  laneMoveSeconds: 0.1,
  maxEmptyRows: 2,
  minOpenLanes: 1,
  minSpacing: 100,
  moverCaps: { darts: 3, slowVehicles: 3, total: 6 },
  packHitLength: 30,
  packLength: 30,
  pathLaneMoveSeconds: 0.1,
  pathStart: 3,
  reactionSeconds: 0,
  riderFollowGap: 30,
  roadLength: 100,
  scrollSpeed: 100,
  sightLength: 80,
  stepSeconds: 0.05,
  zoneLength: 1000,
};
const spacing = rowSpacing({ ...geometry, quotas: [] });
const rowCount = zoneRows(geometry, spacing).length;
// The road with only the given cells blocked.
function blocking(cells: readonly (readonly [row: number, lane: number])[]): Uint8Array {
  const lanes = new Uint8Array(rowCount * geometry.laneCount);
  for (const [row, lane] of cells) {
    lanes[row * geometry.laneCount + lane] = 1;
  }
  return lanes;
}
const everyRow = (lane: number) =>
  Array.from({ length: rowCount }, (_, row) => [row, lane] as const);

describe("lane clearance", () => {
  const clearance = createLaneClearance(geometry);

  it.each([
    { cells: [], name: "keeps the given order on an open road", order: [2, 3, 0, 1], width: 1 },
    {
      cells: [[2, 2] as const, [4, 2] as const, [1, 3] as const],
      name: "tries the lane left clear longest first",
      order: [0, 1, 3, 2],
      width: 1,
    },
    {
      cells: [...everyRow(1), ...everyRow(2), [2, 3] as const],
      name: "scores a wide footprint by the longest run it breaks",
      order: [0, 2, 1],
      width: 2,
    },
  ])("$name", ({ cells, order, width }) => {
    const starts = width === 1 ? [2, 3, 0, 1] : [2, 1, 0];
    expect(clearance.clearestFirst(blocking(cells), 3, width, starts)).toEqual(order);
  });

  it("finds the stretches clear for the time given, longest first", () => {
    const seconds = (3 * spacing) / geometry.scrollSpeed;
    const lanes = blocking([...everyRow(0), ...everyRow(3), [3, 1], [2, 2]]);
    const last = rowCount - 1;
    expect(clearance.longStretches(seconds, lanes)).toEqual([
      { breaks: Math.floor((last - 2) / 3), first: 3, lane: 2, last },
      { breaks: Math.floor((last - 3) / 3), first: 4, lane: 1, last },
      { breaks: 1, first: 0, lane: 1, last: 2 },
    ]);
  });

  // The slowest neighbourhood, where a lane would stay clear longest.
  it.each([1753536851, 1274836067, 2627756241, 320578117])(
    "leaves no lane of High Park clear for 30 seconds on seed %i",
    (seed) => {
      let seen: ZonePlanObservation | undefined;
      const outcome = planZoneWithContext(
        REAL,
        GAME_ROAD,
        { observePlan: (plan) => (seen = plan), seed, zoneIndex: 0 },
        { road: startRoad(LANE_COUNT), run: inZone(realRun(REAL), "highPark" as ZoneId, 0) },
      );
      expect(outcome.status).not.toBe("failed");
      const road = createLaneClearance(seen!.plan);
      expect(road.longStretches(30, road.blocked(seen!.slots.assignments))).toEqual([]);
    },
  );
});
