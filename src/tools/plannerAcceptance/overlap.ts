import type { GameData } from "../../data/index.ts";
import {
  blocksLane,
  footprintOf,
  itemHeight,
  moverOutcomes,
  moverPlace,
  type RoadGeometry,
  type SpawnEvent,
  type WalkItemKind,
} from "../../runner/index.ts";

// The scroll since its cue over which a mover's hit box is followed, in road lengths.
const FOLLOWED_ROADS = 4;

// A standing obstacle may stand where a dart passes, crossing over or past it, but never where
// another mover is while it is there, a stop-and-go crossing the road side-on included: at no
// moment with both on the road do their drawn hit boxes overlap in a lane both cover, whichever
// way a stalker or shy hopper chooses its moves. Each overlap among a zone's lane-blocking
// spawns, named, sampled a pixel of scroll at a time.
export function standingOverlaps(
  data: Pick<GameData, "encounters" | "minorObstacles">,
  road: RoadGeometry,
  pending: readonly SpawnEvent<WalkItemKind>[],
): string[] {
  const blocking = pending.filter((event) => blocksLane(data, event.kind));
  const roadLength = road.roadBottom - road.roadTop;
  const inset = road.cell.inset / road.cell.length;
  const standing = blocking.filter(({ mover }) => mover === undefined);
  return blocking.flatMap(({ distance, kind, mover }) => {
    if (mover === undefined || (mover.motion === "cross" && mover.pause === undefined)) {
      return [];
    }
    const height = itemHeight(data, road, kind, true);
    const across = footprintOf(data, kind).lanes;
    // By lane, the nearest and farthest distances along the zone its near edge reaches on the
    // road.
    const reached = new Map<number, { far: number; near: number }>();
    for (const path of moverOutcomes(mover)) {
      for (let since = 0; since < Math.ceil(FOLLOWED_ROADS * roadLength); since++) {
        const place = moverPlace(road.laneCount, path, since);
        if (!place.solid || place.travel <= 0) {
          continue;
        }
        if (place.travel - height >= roadLength) {
          break;
        }
        const at = distance + since - place.travel;
        const first = Math.floor(place.lanePosition - 1 + inset) + 1;
        const last = Math.ceil(place.lanePosition + across - inset) - 1;
        for (let lane = first; lane <= last; lane++) {
          const { far, near } = reached.get(lane) ?? { far: at, near: at };
          reached.set(lane, { far: Math.max(far, at), near: Math.min(near, at) });
        }
      }
    }
    return standing.flatMap((obstacle) => {
      const { lanes } = footprintOf(data, obstacle.kind);
      const length = itemHeight(data, road, obstacle.kind, false);
      const overlaps = Array.from({ length: lanes }, (_, i) => obstacle.lane + i).some((lane) => {
        const span = reached.get(lane);
        return (
          span !== undefined &&
          obstacle.distance < span.far + height &&
          span.near < obstacle.distance + length
        );
      });
      return overlaps ? [`${obstacle.kind} at ${obstacle.distance} on ${kind} at ${distance}`] : [];
    });
  });
}
