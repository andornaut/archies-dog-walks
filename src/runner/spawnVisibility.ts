import type { MoverDraws } from "./moverModel.ts";
import type { MoverVisibilityProof } from "./moverSpots.ts";
import type { FeasibilityWitness } from "./spawnFeasibilityDiagnostics.ts";

// Distances are cumulative road scroll. A reservation covers one logical obstacle,
// including its cue and any scenery left after contact.
export interface SpawnVisibility {
  readonly entry: number;
  readonly until: number;
  readonly kind: string;
  readonly lane: number;
  readonly row: number;
}

export interface SpawnVisibilityTrace extends SpawnVisibility {
  readonly hazard: boolean;
  readonly index: number;
  readonly memberIndex?: number;
  readonly nativeUntil: number;
  readonly placement?: MoverVisibilityProof;
  readonly quotaIndex?: number;
  readonly requestedDraws?: MoverDraws;
  readonly source: "events" | "herrings";
}

// A spawn's refusal for sharing the screen with others of its kind: in the same row or lane,
// entering together, or on screen while two others are. Undefined admits it.
export function kindRefusal(
  entrySpacing: number,
  planned: readonly SpawnVisibility[],
  incoming: SpawnVisibility,
): FeasibilityWitness | undefined {
  const same = planned.filter((other) => other.kind === incoming.kind);
  const overlapping = same.filter(
    (other) => other.entry < incoming.until && incoming.entry < other.until,
  );
  const sameRow = overlapping.filter((other) => other.row === incoming.row);
  if (sameRow.length > 0) {
    return { contributors: sameRow, rule: "kind-row" };
  }
  const sameLane = overlapping.filter((other) => other.lane === incoming.lane);
  if (sameLane.length > 0) {
    return { contributors: sameLane, rule: "kind-lane" };
  }
  const together = overlapping.filter(
    (other) => Math.abs(Math.max(0, other.entry) - Math.max(0, incoming.entry)) < entrySpacing,
  );
  if (together.length > 0) {
    return { contributors: together, rule: "kind-entry" };
  }
  const moments = [incoming.entry, ...overlapping.map((other) => other.entry)];
  const onScreenAt = (moment: number) =>
    overlapping.filter((other) => other.entry <= moment && moment < other.until);
  const moment = moments.find(
    (moment) =>
      moment >= incoming.entry && moment < incoming.until && onScreenAt(moment).length >= 2,
  );
  return moment === undefined
    ? undefined
    : { contributors: onScreenAt(moment), moment, rule: "kind-cap" };
}
