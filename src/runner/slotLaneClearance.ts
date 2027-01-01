import type { ConstraintEntry } from "./slotConstraintState.ts";
import { blockingSpan, quotaFootprint, rowSpacing, type SpawnPlan, zoneRows } from "./spawning.ts";

// A lane's clear rows, first to last, and how many blocks would bring it under the limit.
export interface ClearStretch {
  readonly breaks: number;
  readonly first: number;
  readonly lane: number;
  readonly last: number;
}

// Orders the lanes a source is tried in, so that no lane stays clear of lane-blocking placements for
// long. It orders choices only, never native admission.
export function createLaneClearance(geometry: Omit<SpawnPlan<string>, "quotas">) {
  const { laneCount } = geometry;
  const plan = { ...geometry, quotas: [] };
  const spacing = rowSpacing(plan);
  const rows = zoneRows(plan, spacing);
  // The lanes blocked in each row by entries' planned blocks.
  const blocked = <Kind extends string>(
    entries: readonly Pick<ConstraintEntry<Kind>, "entry">[],
  ): Uint8Array => {
    const lanes = new Uint8Array(rows.length * laneCount);
    for (const { entry } of entries) {
      if (entry.herring || !entry.request.blocksLane) {
        continue;
      }
      const footprint = quotaFootprint(entry.request);
      const block =
        entry.event.mover === undefined
          ? {
              lanes: { count: footprint.lanes, first: entry.event.lane },
              row: rows.indexOf(entry.event.distance),
              rows: footprint.rows,
            }
          : entry.trace.placement?.block;
      if (block === undefined || block.row < 0) {
        continue;
      }
      const last = blockingSpan(plan, spacing, block.row, block.rows).lastRow;
      for (let row = block.row; row <= last && row < rows.length; row++) {
        const { count, first } = block.lanes;
        for (let lane = Math.max(0, first); lane < first + count && lane < laneCount; lane++) {
          lanes[row * laneCount + lane] = 1;
        }
      }
    }
    return lanes;
  };
  // How much a block at row shortens the clear run there: its length squared less those of the two
  // runs left, so a long run is broken before a short one, and near its middle first.
  const broken = (lanes: Uint8Array, row: number, lane: number): number => {
    const open = (at: number) => at >= 0 && at < rows.length && lanes[at * laneCount + lane] === 0;
    if (!open(row)) {
      return 0;
    }
    let before = 0;
    while (open(row - before - 1)) {
      before++;
    }
    let after = 0;
    while (open(row + after + 1)) {
      after++;
    }
    return (before + 1 + after) ** 2 - before ** 2 - after ** 2;
  };
  // The start lanes in columns whose width lanes break the longest clear run at row first, ties in
  // the order given.
  const clearestFirst = (
    lanes: Uint8Array,
    row: number,
    width: number,
    columns: readonly number[],
  ): number[] => {
    const scores = Array.from({ length: laneCount }, (_, lane) => broken(lanes, row, lane));
    const score = (column: number) => Math.max(0, ...scores.slice(column, column + width));
    return [...columns].sort((a, b) => score(b) - score(a));
  };
  // The stretches of road on which a lane stays clear for at least seconds, longest first.
  const longStretches = (seconds: number, lanes: Uint8Array): ClearStretch[] => {
    const least = Math.ceil((seconds * geometry.scrollSpeed) / spacing);
    const stretches: ClearStretch[] = [];
    for (let lane = 0; lane < laneCount; lane++) {
      let first = 0;
      for (let row = 0; row <= rows.length; row++) {
        if (row < rows.length && lanes[row * laneCount + lane] === 0) {
          continue;
        }
        if (row - first >= least) {
          stretches.push({ breaks: Math.floor((row - first) / least), first, lane, last: row - 1 });
        }
        first = row + 1;
      }
    }
    return stretches.sort((a, b) => b.last - b.first - (a.last - a.first));
  };
  return { blocked, clearestFirst, longStretches };
}
