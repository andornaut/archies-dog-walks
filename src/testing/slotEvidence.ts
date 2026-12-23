import { gameData } from "../data/index.ts";
import { minimumSlotDelivery } from "../runner/slotDelivery.ts";
import { SLOT_LIMITS } from "../runner/slotPlanner.ts";
import type { WalkItemKind } from "../runner/walkItems.ts";
import type { ZoneSlotDelivery } from "../runner/zonePlan.ts";
import { replayZoneSlots, type ZoneSlotInput } from "../runner/zoneSlotInput.ts";
import { walkWith } from "./walk.ts";

// A small road for replaying hand-built slot inputs.
export const SLOT_GEOMETRY: ZoneSlotInput<WalkItemKind>["geometry"] = {
  cellInset: 0,
  cellLength: 10,
  laneCount: 5,
  laneInset: 0,
  laneMoveSeconds: 0.1,
  maxEmptyRows: null,
  minOpenLanes: 2,
  minSpacing: 20,
  moverCaps: { darts: 6, slowVehicles: 4, total: 10 },
  packHitLength: 10,
  packLength: 10,
  pathLaneMoveSeconds: 0.3,
  pathStart: 2,
  reactionSeconds: 0.5,
  riderFollowGap: 10,
  roadLength: 100,
  scrollSpeed: 100,
  sightLength: 90,
  stepSeconds: 1 / 60,
  zoneLength: 1000,
};

// A zone that asks for one tip in a fixed minor slot.
export function slotInput(): ZoneSlotInput<WalkItemKind> {
  return {
    actualRun: walkWith(["ginger"]).run,
    auxiliary: [],
    catalogue: [
      {
        footprint: { lanes: 1, rows: 1 },
        kind: "tip",
        movement: null,
        role: "minorFixed",
        spec: { blocksLane: false },
        weight: 1,
      },
    ],
    config: {
      active: { encounterFixed: 0, encounterMoving: 0, minorFixed: 1, minorMoving: 0 },
      capacity: { encounterFixed: 0, encounterMoving: 0, minorFixed: 2, minorMoving: 0 },
      guarantees: [],
    },
    context: { limits: SLOT_LIMITS, seed: 7, zoneIndex: 3 },
    geometry: SLOT_GEOMETRY,
    tuning: gameData.tuning,
  };
}

let replayed: (ZoneSlotDelivery & { readonly status: "complete" }) | undefined;

// The slot evidence the planner certifies for slotInput's zone, replayed once: its delivery and
// its independent audit.
export function replayedSlots(): ZoneSlotDelivery & { readonly status: "complete" } {
  if (replayed === undefined) {
    const result = replayZoneSlots(slotInput());
    if (result.status !== "complete") {
      throw new Error("Expected the one-tip zone to plan completely");
    }
    replayed = { active: result.activeAudit, delivery: result.delivery, status: "complete" };
  }
  return replayed;
}

// The replayed certificate over a report fixture's own total: a complete delivery of configured
// requests, auxiliary of them counted in the fixed auxiliary role and the rest in the fixed minor
// role. Only the counts are the fixture's.
export function slotsDelivering(configured: number, auxiliary = 0): ZoneSlotDelivery {
  const slots = replayedSlots();
  const byRole = {
    ...slots.delivery.configuredByRole,
    auxiliaryFixed: auxiliary,
    minorFixed: configured - auxiliary,
  };
  return {
    ...slots,
    delivery: {
      ...slots.delivery,
      configured,
      configuredByRole: byRole,
      delivered: configured,
      deliveredByRole: byRole,
      required: minimumSlotDelivery(slots.delivery.policy, configured),
    },
  };
}
