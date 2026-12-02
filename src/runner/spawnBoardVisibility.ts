import type { SpawnPlacement } from "./spawnBoard.ts";
import type { FeasibilityWitness } from "./spawnFeasibilityDiagnostics.ts";
import { type Cell, quotaFootprint, type SpawnPlan, type SpawnQuota } from "./spawning.ts";
import { kindRefusal, type SpawnVisibilityTrace } from "./spawnVisibility.ts";

export function createSpawnBoardVisibility<Kind extends string>(
  plan: SpawnPlan<Kind>,
  rows: readonly number[],
  spacing: number,
  entries: readonly SpawnPlacement<Kind>[],
) {
  // A hazard's refusal for sharing the screen with others of its kind (kindRefusal).
  function visibilityRefusal(trace: SpawnVisibilityTrace): FeasibilityWitness | undefined {
    return trace.hazard
      ? kindRefusal(
          plan.scrollSpeed * plan.stepSeconds,
          entries.filter((entry) => entry.trace.hazard).map((entry) => entry.trace),
          trace,
        )
      : undefined;
  }
  function standingTrace(quota: SpawnQuota<string>, cell: Cell): SpawnVisibilityTrace {
    const entry = rows[cell.row]!,
      until =
        entry + plan.roadLength + (quota.hitLength ?? quotaFootprint(quota).rows * plan.cellLength);
    return {
      entry,
      hazard: quota.hazard ?? quota.blocksLane,
      index: 0,
      kind: quota.kind,
      lane: cell.lane,
      nativeUntil: until,
      row: Math.floor(entry / spacing),
      source: "events",
      until,
    };
  }
  return { standingTrace, visibilityRefusal };
}
