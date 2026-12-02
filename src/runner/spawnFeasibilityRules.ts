import { laneMask } from "../layout/index.ts";
import type { MoverSpec } from "./moverModel.ts";
import type { LaneBlocks, PlacedPlaces, SpawnCells } from "./spawnCells.ts";
import type { FeasibilityWitness } from "./spawnFeasibilityDiagnostics.ts";
import {
  blockingPlace,
  type Cell,
  type Footprint,
  hitLength,
  lastHitRow,
  lastRowTaken,
  moverRestSpans,
  quotaFootprint,
  type SpawnEvent,
  type SpawnPlan,
  type SpawnQuota,
  WIDE_LANES,
} from "./spawning.ts";
// What a standing spawn is fitted against: the zone's rows, the planner's cells, lane blocks and
// places, and the board's refusals for showing a standing spawn of a quota at a cell
// (showRefusal) and for sharing road with a planned mover's body (bodyRefusal).
export interface StandingFitContext {
  readonly laneMode?: "complete" | "partial";
  readonly completeLaneCheck?: true;
  readonly retainBlocks?: true;
  readonly plan: SpawnPlan<string>;
  readonly rows: readonly number[];
  readonly spacing: number;
  readonly cells: SpawnCells;
  readonly lanes: LaneBlocks;
  readonly places: PlacedPlaces;
  bodyRefusal(cell: Cell, footprint: Footprint): FeasibilityWitness | undefined;
  showRefusal(quota: SpawnQuota<string>, cell: Cell): FeasibilityWitness | undefined;
}
export function standingSpan(
  context: Pick<StandingFitContext, "plan" | "rows" | "spacing">,
  cell: Cell,
  footprint: Footprint,
  quota: SpawnQuota<string>,
): { readonly last: number } | { readonly rule: "outside-road" | "outside-rows" } {
  if (cell.lane + footprint.lanes > context.plan.laneCount) {
    return { rule: "outside-road" };
  }
  const last = lastRowTaken(context.plan, context.spacing, cell, footprint, quota.blocksLane);
  return last >= context.rows.length ? { rule: "outside-rows" } : { last };
}
// A standing spawn's refusal at a cell, or undefined to admit it: the first rule it fails, of
// showing, the zone's rows, its cells, the cells reserved, a mover's body, a wide spawn's gap, the
// pack's room between places and the open lanes.
export function standingRefusal(
  context: StandingFitContext,
  cell: Cell,
  footprint: Footprint,
  quota: SpawnQuota<string>,
): FeasibilityWitness | undefined {
  const { bodyRefusal, cells, lanes, places, plan, rows, showRefusal, spacing } = context;
  const hidden = showRefusal(quota, cell);
  if (hidden !== undefined) {
    return hidden;
  }
  const span = standingSpan(context, cell, footprint, quota);
  if ("rule" in span) {
    return { intrinsic: true, rule: span.rule };
  }
  const { last } = span;
  const covered = laneMask(cell.lane, footprint.lanes);
  const standingCells: Cell[] = [];
  for (let row = cell.row; row <= last; row++) {
    const held = cells.heldFor(row, quota) & covered;
    if (held !== 0) {
      return { mask: held, row, rule: "cells" };
    }
    for (let lane = cell.lane; lane < cell.lane + footprint.lanes; lane++) {
      standingCells.push({ lane, row });
    }
  }
  const needed = cells.untaken(standingCells);
  if (footprint.lanes * footprint.rows > 1 && !cells.leavesRoom(needed)) {
    return { rule: "reservation" };
  }
  if (!quota.blocksLane) {
    return undefined;
  }
  const body = bodyRefusal(cell, footprint);
  if (body !== undefined) {
    return body;
  }
  const lastRow = lastHitRow(plan, spacing, cell, footprint);
  if (footprint.lanes >= WIDE_LANES && !lanes.clearOfWide(cell.row, lastRow)) {
    return { lastRow, row: cell.row, rule: "wide-gap" };
  }
  return (
    places.refusal(blockingPlace(plan, rows, quota, cell, footprint)) ??
    lanes.tryBlock(
      { mode: context.laneMode ?? "complete", wholeZone: context.completeLaneCheck ?? false },
      cell,
      footprint,
    )
  );
}
export function keepStanding(
  context: StandingFitContext,
  quota: SpawnQuota<string>,
  cell: Cell,
): void {
  const { cells, lanes, places, plan, rows, spacing } = context;
  const footprint = quotaFootprint(quota);
  const last = lastRowTaken(plan, spacing, cell, footprint, quota.blocksLane);
  const covered = laneMask(cell.lane, footprint.lanes);
  for (let row = cell.row; row <= last; row++) {
    cells.standOn(row, covered, !quota.blocksLane && quota.moversPassOver === true);
  }
  if (quota.blocksLane) {
    if (footprint.lanes >= WIDE_LANES) {
      lanes.markWide(1, cell.row, lastHitRow(plan, spacing, cell, footprint));
    }
    if (context.retainBlocks === true) {
      lanes.retainBlock(cell, footprint);
    } else {
      lanes.tryBlock({ keep: true }, cell, footprint);
    }
    places.add(blockingPlace(plan, rows, quota, cell, footprint));
  }
}
interface MaskedRoad {
  readonly from: number;
  readonly lanes: number;
  readonly to: number;
}
export function sharesRoad(a: MaskedRoad, b: MaskedRoad): boolean {
  return (a.lanes & b.lanes) !== 0 && a.from < b.to && b.from < a.to;
}

export function holdMoverRests(
  plan: SpawnPlan<string>,
  rows: readonly number[],
  cells: Pick<SpawnCells, "holdRest">,
  spec: Pick<MoverSpec, "footprint" | "hitLength">,
  event: SpawnEvent<string>,
): void {
  if (event.mover === undefined) {
    return;
  }
  const oneRowHit = hitLength(plan, 1);
  const roadLanes = laneMask(0, plan.laneCount);
  for (const rest of moverRestSpans(plan, spec, event)) {
    const covered = laneMask(rest.lane, rest.lanes) & roadLanes;
    rows.forEach((rowDistance, row) => {
      if (rowDistance > rest.distance - oneRowHit && rowDistance < rest.distance + rest.length) {
        cells.holdRest(row, covered);
      }
    });
  }
}
