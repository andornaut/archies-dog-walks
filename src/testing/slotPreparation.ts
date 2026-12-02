import type { MoverStreams } from "../runner/moverModel.ts";
import { type PreparedSlotKind, prepareSlotKindWithin } from "../runner/slotCandidates.ts";
import type { SlotSource } from "../runner/slotConfig.ts";
import type { Geometry } from "../runner/slotKindPreparation.ts";

// A source's native preparation, as the planner's preparation cache compiles it, with no template
// budget.
export function prepareSlotKind<Kind extends string>(
  streams: MoverStreams,
  geometry: Geometry<Kind>,
  source: SlotSource<Kind>,
): PreparedSlotKind<Kind> {
  const result = prepareSlotKindWithin({ template: () => true }, streams, geometry, source);
  if (result.status !== "complete") {
    throw new Error(`Unbudgeted preparation stopped: ${source.kind}`);
  }
  return result.prepared;
}
