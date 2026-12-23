import { STEP_SECONDS } from "@andornaut/game-kit/runtime/clock/fixedStep";
import { keysOf } from "@andornaut/game-kit/runtime/records";
import { describe, expect, it } from "vitest";

import { LANE_COUNT } from "../data/screen.ts";
import { TUNING } from "../data/tuning.ts";
import type { ZoneId } from "../data/types.ts";
import { WORLD } from "../data/world.ts";
import { read } from "../rules/units.ts";
import { lanesReachedAtEnd, pathShortfalls } from "../testing/avoidable.ts";
import {
  type HopMovement,
  hoppingInstead,
  plannerStreams,
  sharedWorld,
} from "../testing/movers.ts";
import {
  blockingSpans,
  contactOfSpans,
  FASTEST_WALKER,
  GAME_ROAD,
  inZone,
  MINOR_OBSTACLE_IDS,
  MOVER_SCROLL,
  moverSpans,
  muddyLaneMove,
  OBSTACLE_IDS,
  packHitLength,
  REAL,
  type Real,
  realRun,
  ROAD_LENGTH,
  standingSpan,
  TALL_PACK_ROAD,
  TALLER,
  walkwayOf,
  widerRows,
  ZONE_IDS,
} from "../testing/planner.ts";
import { mapZones } from "../testing/world.ts";
import { captureZoneInput, planZoneForSeed } from "../testing/zonePlan.ts";
import { standingOverlaps } from "../tools/plannerAcceptance/overlap.ts";
import { assignedMovement } from "./movementAssignments.ts";
import { EVEN_DRAWS } from "./moverDraws.ts";
import { sweptLanes } from "./moverExtents.ts";
import { moverPlacements } from "./moverPlanning.ts";
import { crossSpan, hasLeftRoad, type MoverPath, moverPlace } from "./movers.ts";
import { onScreenOf } from "./moverScreen.ts";
import { moverSpec } from "./moverSpecs.ts";
import { componentHitLength, itemHeight } from "./obstacleGeometry.ts";
import { moverOutcomes } from "./outcomes.ts";
import { signaturePlace } from "./signaturePaths.ts";
import { blockingLength, blockingSpan, rowSpacing, zoneRows } from "./spawning.ts";
import { startRoad, type Walk } from "./walk/step.ts";
import type { RoadGeometry } from "./walkGeometry.ts";
import { blocksLane, footprintOf, movementOf, type WalkItemKind } from "./walkItems.ts";
import { walkScrollSpeed } from "./walkMotion.ts";
import { compileZoneSlotInput } from "./zoneSlotInput.ts";

// The scroll over which a mover is on the game's road: from its cue until it has left the road
// or passed the bottom.
function onScreen(distance: number, mover: MoverPath): readonly [number, number] {
  let since = 0;
  while (since < 10_000) {
    const place = moverPlace(LANE_COUNT, mover, since);
    if (hasLeftRoad(LANE_COUNT, place) || place.travel > ROAD_LENGTH) {
      break;
    }
    since += 1;
  }
  return [distance, distance + since];
}
// No more movers on screen than each cap of the game's allows, of those it counts, at the start
// of any of them, where the counts peak.
function expectCapsOnScreen(movers: readonly { distance: number; mover: MoverPath }[]): void {
  const screens = movers.map(({ distance, mover }) => onScreenOf(mover, onScreen(distance, mover)));
  const caps: [number, (screen: (typeof screens)[number]) => boolean][] = [
    [read(TUNING, "counts", "maxMovers"), () => true],
    [read(TUNING, "counts", "maxDartMovers"), (screen) => screen.dart],
    [read(TUNING, "counts", "maxSlowVehicles"), (screen) => screen.slowVehicle],
  ];
  for (const {
    interval: [start],
  } of screens) {
    for (const [cap, counted] of caps) {
      const atOnce = screens.filter(
        (screen) => counted(screen) && screen.interval[0] <= start && start < screen.interval[1],
      ).length;
      expect(atOnce).toBeLessThanOrEqual(cap);
    }
  }
}

// Between these runtime motion boundaries each component is monotone on both axes.
function motionCuts(path: MoverPath): number[] {
  const cuts = [0, path.warning];
  if (path.motion === "signature") {
    return [
      ...cuts,
      path.route.entryEnd,
      path.route.complete,
      ...path.route.componentDelays.flatMap((delay) =>
        path.route.legs.flatMap((leg) => [leg.at + delay, leg.at + leg.length + delay]),
      ),
    ];
  }
  if (path.motion === "ride") {
    return path.merge === undefined
      ? cuts
      : [...cuts, path.merge.at, path.merge.at + path.merge.length];
  }
  if (path.motion !== "cross") {
    return [...cuts, ...path.steps.flatMap((step) => [step.at, step.at + step.length])];
  }
  const pause = path.pause;
  if (pause !== undefined) {
    const at = path.warning + pause.after / path.lanesPerPixel;
    cuts.push(at, at + pause.length);
  }
  const after = (lanes: number) =>
    path.warning +
    lanes / path.lanesPerPixel +
    (pause !== undefined && lanes > pause.after ? pause.length : 0);
  if (path.turnAfter !== null) {
    cuts.push(after(path.turnAfter));
  }
  if (path.stopAfter !== null) {
    const landing = path.slide === undefined ? path.stopAfter : Math.max(0, path.stopAfter - 1);
    cuts.push(
      after(landing),
      path.warning +
        (landing + (path.stopAfter - landing) / (path.slide ?? 1)) / path.lanesPerPixel,
    );
  }
  return cuts;
}

// Evaluate actual bodies independently of planner masks. All lane/contact crossings split the
// time axis, so endpoints and interval interiors cover every simultaneous occupancy state.
function maximumContactLanes(
  tuned: Real,
  road: RoadGeometry,
  pending: Walk["road"]["pending"],
): number {
  const inset = road.cell.inset / road.cell.length;
  const end = Math.max(0, ...pending.map(({ distance }) => distance)) + MOVER_SCROLL;
  const cuts = new Set([0, end]);
  const actors = pending
    .filter(({ kind }) => blocksLane(tuned, kind))
    .map((event) => {
      const { distance, kind, mover } = event;
      const offset = distance - road.sightLength;
      const width = footprintOf(tuned, kind).lanes;
      const height =
        mover?.motion === "signature" && mover.route.profile.kind === "delayedTrail"
          ? componentHitLength(road, mover.route.profile)
          : itemHeight(tuned, road, kind, mover !== undefined);
      const paths = (mover === undefined ? [undefined] : moverOutcomes(mover)).map((path) => ({
        at(scroll: number): ReturnType<typeof moverPlace>[] {
          const since = scroll - offset;
          const points =
            path === undefined
              ? [{ lanePosition: event.lane, solid: true, travel: since }]
              : path.motion === "signature"
                ? path.route.componentDelays.map((_, component) => {
                    const point = signaturePlace(path.route, since, component);
                    return { lanePosition: point.x, solid: true, travel: point.y };
                  })
                : [moverPlace(LANE_COUNT, path, since)];
          return points.map((point) => ({ ...point, solid: since >= 0 && point.solid }));
        },
        cuts: path === undefined ? [offset] : motionCuts(path).map((at) => at + offset),
      }));
      for (const path of paths) {
        const breaks = [...new Set([0, end, ...path.cuts.filter((at) => at > 0 && at < end)])].sort(
          (a, b) => a - b,
        );
        breaks.forEach((at) => cuts.add(at));
        for (let index = 1; index < breaks.length; index++) {
          const from = breaks[index - 1]!,
            to = breaks[index]!;
          for (let component = 0; component < path.at(from).length; component++) {
            const coordinates = [
              {
                axis: "travel",
                levels: [road.sightLength, road.sightLength + height + packHitLength(road)],
              },
              {
                axis: "lanePosition",
                levels: Array.from({ length: LANE_COUNT }, (_, lane) => [
                  lane + 1 - inset,
                  lane - width + inset,
                ]).flat(),
              },
            ] as const;
            for (const { axis, levels } of coordinates) {
              const value = (at: number) => path.at(at)[component]![axis];
              const a = value(from),
                b = value(to);
              for (const level of levels) {
                if (!(level > Math.min(a, b) && level < Math.max(a, b))) {
                  continue;
                }
                let low = from,
                  high = to;
                for (let iteration = 0; iteration < 60; iteration++) {
                  const middle = (low + high) / 2;
                  if (value(middle) < level === a < b) {
                    low = middle;
                  } else {
                    high = middle;
                  }
                }
                cuts.add((low + high) / 2);
              }
            }
          }
        }
      }
      return { height, paths, width };
    });
  const ordered = [...cuts].sort((a, b) => a - b);
  const samples = [...ordered, ...ordered.slice(1).map((at, index) => (ordered[index]! + at) / 2)];
  let maximum = 0;
  for (const at of samples) {
    let states = [new Set<number>()];
    for (const { height, paths, width } of actors) {
      const options = paths.map((path) => {
        const lanes = new Set<number>();
        for (const point of path.at(at)) {
          if (
            !point.solid ||
            point.travel < road.sightLength - 1e-9 ||
            point.travel >= road.sightLength + height + packHitLength(road) - 1e-9
          ) {
            continue;
          }
          for (let lane = 0; lane < LANE_COUNT; lane++) {
            if (
              lane + 0.5 > point.lanePosition - 0.5 + inset + 1e-9 &&
              lane - 0.5 < point.lanePosition + width - 0.5 - inset - 1e-9
            ) {
              lanes.add(lane);
            }
          }
        }
        return lanes;
      });
      const combined = states.flatMap((prior) =>
        options.map((lanes) => new Set([...prior, ...lanes])),
      );
      states = [...new Map(combined.map((lanes) => [[...lanes].sort().join(","), lanes])).values()];
    }
    maximum = Math.max(maximum, ...states.map((lanes) => lanes.size));
  }
  return maximum;
}

it("bounds the full contact of unsorted spans without changing them", () => {
  const spans = Object.freeze([
    Object.freeze({ distance: 80, lane: 1, laneSpan: 1, length: 5 }),
    Object.freeze({ distance: 12, lane: 2, laneSpan: 1, length: 60 }),
    Object.freeze({ distance: 40, lane: 0, laneSpan: 1, length: 90 }),
  ]);
  expect(contactOfSpans(spans)).toEqual({ end: 130, start: 12 });
});

it("distinguishes a changing swept union from concurrent multi-actor contact", () => {
  const path: MoverPath = {
    direction: 1,
    enterTravel: GAME_ROAD.sightLength,
    idle: 0,
    lanesPerPixel: 0.04,
    motion: "cross",
    movement: "dart",
    span: 2,
    stopAfter: null,
    tilt: 0,
    turnAfter: null,
    warning: 0,
  };
  const event = { distance: 1000, kind: "ferrets", lane: 0, mover: path } as const;
  const contactEnd =
    GAME_ROAD.sightLength +
    itemHeight(REAL, GAME_ROAD, event.kind, true) +
    packHitLength(GAME_ROAD);
  expect(sweptLanes(LANE_COUNT, path, GAME_ROAD.sightLength, contactEnd).count).toBe(LANE_COUNT);
  expect(maximumContactLanes(REAL, GAME_ROAD, [event])).toBeLessThanOrEqual(LANE_COUNT - 2);
  expect(
    maximumContactLanes(REAL, GAME_ROAD, [
      event,
      {
        ...event,
        mover: { ...path, direction: -1 },
      },
    ]),
  ).toBeGreaterThan(LANE_COUNT - 2);
});

// Every zone at the fastest pace, with every obstacle that can move moving: a way past every
// lane-blocking spawn from every lane, at most the caps of movers on screen, the pack-fit gap
// wherever the path changes lanes between two obstacles, and each mover moving as its kind does.
describe("the planned road", { timeout: 200_000 }, () => {
  const everyMover: Real = { ...REAL, world: sharedWorld(WORLD, 1) };
  // Every stepper and hopper hopping 1 or 2 times, each hop up to 2 spots any way.
  const HOP: HopMovement = { kind: "hop", most: 2, times: { max: 2, min: 1 } };
  const hopping = hoppingInstead(everyMover, HOP);
  // The game's pack, and a taller one on rows spaced wider by as much.
  const packs = [
    { pack: "the game's pack", road: GAME_ROAD, taller: 0 },
    { pack: "a taller pack", road: TALL_PACK_ROAD, taller: TALLER },
  ];
  // The zones' shares with both packs, a share of 1 only where some zone's share is under 1, since
  // it plans the same zones otherwise, and every hopper hopping.
  const everyZoneMoves = WORLD.zones.every(({ moverShare }) => moverShare === 1);
  const worlds = [
    { packs, tuned: REAL },
    ...(everyZoneMoves ? [] : [{ packs: packs.slice(0, 1), tuned: everyMover }]),
    { packs: packs.slice(0, 1), tuned: hopping },
  ];
  // Every zone as the walk's last, and the walk's first zone as its first, whose rows reach back
  // onto the road in view as it starts.
  const zonePlaces = [
    ...ZONE_IDS.map((zone) => ({ zone, zoneIndex: WORLD.walkLength - 1 })),
    { zone: WORLD.firstZone as ZoneId, zoneIndex: 0 },
  ];
  type PassableCase = {
    road: RoadGeometry;
    seed?: number;
    tuned: Real;
    zone: ZoneId;
    zoneIndex: number;
  };
  // Every world, pack and zone place.
  const PASSABLE: readonly PassableCase[] = worlds.flatMap(({ packs: sized, tuned }) =>
    sized.flatMap(({ road, taller }) =>
      zonePlaces.map(({ zone, zoneIndex }) => ({
        road,
        tuned: taller === 0 ? tuned : widerRows(tuned, taller),
        zone,
        zoneIndex,
      })),
    ),
  );
  // Each case's plan on its seed, 1 unless given, planned once for every check made of it, by its
  // data and road objects, zone, walk position and seed.
  const ids = new Map<object, number>();
  const idOf = (value: object): number => {
    let id = ids.get(value);
    if (id === undefined) {
      id = ids.size;
      ids.set(value, id);
    }
    return id;
  };
  const plans = new Map<string, Walk>();
  const planOf = (passable: PassableCase): Walk => {
    const { road, seed = 1, tuned, zone, zoneIndex } = passable;
    const key = `${idOf(tuned)} ${idOf(road)} ${zone} ${zoneIndex} ${seed}`;
    let walk = plans.get(key);
    if (walk === undefined) {
      walk = planZoneForSeed(tuned, road, seed, {
        road: startRoad(LANE_COUNT),
        run: inZone(realRun(tuned, FASTEST_WALKER), zone, zoneIndex),
      });
      plans.set(key, walk);
    }
    return walk;
  };

  it.each(zonePlaces)(
    "keeps every move passable in $zone at walk position $zoneIndex, at the shares, with a taller pack and hopping",
    ({ zone, zoneIndex }) => {
      const cases = PASSABLE.filter(
        (passable) => passable.zone === zone && passable.zoneIndex === zoneIndex,
      );
      expect(cases.length).toBeGreaterThan(0);
      expectPassable(cases);
    },
  );
  // Each dart more than a lane wide, in each zone it comes in, weighed there as heavily as the
  // zone's other minor obstacles together, so every plan has several, planned on four seeds with
  // the zone first in the walk and last: each one crosses as wide as its footprint, some turn
  // back and some cross, and the road stays passable around them (expectPassable). The lanes the
  // planner reserves for one in the pack's window contain its complete sweep. Actual bodies
  // across all actors retain openLanesPerRowMin lanes at each instant.
  const WIDE_DARTS = keysOf(REAL.minorObstacles).flatMap((kind) =>
    movementOf(REAL, kind)?.kind === "dart" && footprintOf(REAL, kind).lanes > 1
      ? WORLD.zones
          .filter(({ weights }) => weights.minorObstacles[kind] > 0)
          .map(({ id }) => ({ kind, zone: id }))
      : [],
  );
  const WIDE_DART_SEEDS = [1, 2, 3, 4];
  const WIDE_DART_CASES = WIDE_DARTS.flatMap(({ kind, zone }) => {
    const tuned: Real = {
      ...REAL,
      world: mapZones((each) => {
        if (each.id !== zone) {
          return each;
        }
        const weights = each.weights.minorObstacles;
        const others = keysOf(weights)
          .filter((other) => other !== kind)
          .reduce((sum, other) => sum + weights[other], 0);
        return {
          ...each,
          weights: { ...each.weights, minorObstacles: { ...weights, [kind]: others } },
        };
      }, WORLD),
    };
    return [0, WORLD.walkLength - 1].flatMap((zoneIndex) =>
      WIDE_DART_SEEDS.map((seed) => ({
        kind,
        passable: { road: GAME_ROAD, seed, tuned, zone, zoneIndex },
        seed,
        zone,
        zoneIndex,
      })),
    );
  });
  it.each(WIDE_DART_CASES)(
    "places $kind in $zone (zone $zoneIndex, seed $seed) by every placement rule",
    ({ kind, passable }) => {
      const { tuned } = passable;
      expectPassable([passable]);
      const blocking = planOf(passable).road.pending.filter((event) =>
        blocksLane(tuned, event.kind),
      );
      const wide = blocking.flatMap(({ distance, kind: other, mover }) =>
        other === kind && mover?.motion === "cross" ? [{ distance, kind, mover }] : [],
      );
      expect(wide.length).toBeGreaterThan(0);
      const minOpen = read(tuned.tuning, "counts", "openLanesPerRowMin");
      expect(maximumContactLanes(tuned, GAME_ROAD, blocking)).toBeLessThanOrEqual(
        LANE_COUNT - minOpen,
      );
      for (const dart of wide) {
        expect(crossSpan(dart.mover)).toBe(footprintOf(tuned, kind).lanes);
        const touched = new Set(
          moverSpans("planned", tuned, GAME_ROAD, dart).map(({ lane }) => lane),
        );
        const sight = GAME_ROAD.sightLength;
        const window = standingSpan(tuned, GAME_ROAD, { ...dart, lane: 0 }).length;
        const { count, first } = sweptLanes(LANE_COUNT, dart.mover, sight, sight + window);
        const swept = Array.from({ length: count }, (_, i) => first + i);
        expect(swept).toEqual(expect.arrayContaining([...touched]));
      }
    },
  );
  it.each(WIDE_DARTS)("plans $kind in $zone both crossing and turning back", ({ kind, zone }) => {
    const outcomes = WIDE_DART_CASES.filter((wide) => wide.kind === kind && wide.zone === zone)
      .flatMap(({ passable }) => planOf(passable).road.pending)
      .flatMap(({ kind: other, mover }) =>
        other === kind && mover?.motion === "cross" ? [mover.turnAfter === null] : [],
      );
    expect([...new Set(outcomes)].sort()).toEqual([false, true]);
  });
  // A pack following the zone's path passes every obstacle with full margins (pathShortfalls),
  // measured as drawn: each obstacle at its kind's drawn hit length, the pack at the tallest pack's
  // hit boxes, the lane moves in whole walk steps and the reaction margin, less a pixel for a
  // mover's contact sampled a pixel of scroll at a time. The pack also has a way through the zone
  // from the path's first lane.
  function expectPassable(cases: readonly PassableCase[]): void {
    for (const passable of cases) {
      const { road, tuned, zone, zoneIndex } = passable;
      const walk = planOf(passable);
      const zoned = inZone(realRun(tuned, FASTEST_WALKER), zone, zoneIndex);
      const speed = walkScrollSpeed(tuned, zoned);
      const laneMove = Math.ceil(muddyLaneMove / STEP_SECONDS - 1e-9) * STEP_SECONDS * speed;
      const margin = read(tuned.tuning, "seconds", "pathReactionMargin") * speed;
      const fit = (moves: number) => packHitLength(road) + moves * laneMove + margin - 1;
      const blocking = walk.road.pending.filter((event) => blocksLane(tuned, event.kind));
      const spans = blockingSpans(tuned, road, blocking);
      const start = walk.road.path[0]?.lane ?? -1;
      const label = `${zone} ${zoneIndex}`;
      expect(lanesReachedAtEnd(walkwayOf(tuned, road, zoned), spans, start), label).not.toEqual([]);
      const movers = blocking.flatMap(({ distance, kind, mover }) =>
        mover === undefined ? [] : [{ distance, kind, mover }],
      );
      for (const { kind, mover } of movers) {
        expect(mover.movement).toBe(assignedMovement(tuned, zone, kind)?.kind);
      }
      expectCapsOnScreen(movers);
      // Each obstacle's contact with the pack: its drawn hit box's extent and its lanes.
      const contacts = blocking.map((event) => {
        const named = `${event.kind} at ${event.distance}`;
        if (event.mover === undefined) {
          const { lanes } = footprintOf(tuned, event.kind);
          return {
            end: event.distance + itemHeight(tuned, road, event.kind, false),
            label: named,
            lanes: new Set(Array.from({ length: lanes }, (_, i) => event.lane + i)),
            start: event.distance,
          };
        }
        const moving = { ...event, mover: event.mover };
        const touched = moverSpans("drawn", tuned, road, moving);
        const { end, start: meets } = contactOfSpans(touched);
        return {
          end: end - packHitLength(road),
          label: named,
          lanes: new Set(touched.map(({ lane }) => lane)),
          start: meets,
        };
      });
      expect(pathShortfalls(packHitLength(road), fit, walk.road.path, contacts), label).toEqual([]);
    }
  }

  // No mover but a dart overlaps a standing obstacle's hit box (standingOverlaps) in any zone
  // place's plan. The planner acceptance batch makes the same check of every layout it plans.
  it("keeps every standing obstacle's hit box off every mover's but a dart's", () => {
    expect(
      PASSABLE.flatMap((passable) =>
        standingOverlaps(passable.tuned, passable.road, planOf(passable).road.pending),
      ),
    ).toEqual([]);
  });
});

// Hand-built boards: a lane-blocking dart alone on a row of a zone that draws it, at the fastest
// pace, at each corner of its start, speed and tilt draws, lifted and not, from either side, some
// leaving the road while they meet the pack and some still on it. The path holds the lane beside
// the lanes the planner reserves for it until the first row the reservation lets it change on,
// then steps into them: the pack passes with full margins (pathShortfalls) of the dart's drawn
// contact, measured apart from the planner's reservation.
describe("a dart on a hand-built board", () => {
  const darts = [...OBSTACLE_IDS, ...MINOR_OBSTACLE_IDS].flatMap((kind) => {
    if (movementOf(REAL, kind)?.kind !== "dart" || !blocksLane(REAL, kind)) {
      return [];
    }
    const zone = WORLD.zones.find(({ weights }) =>
      [...Object.entries(weights.minorObstacles), ...Object.entries(weights.obstacles)].some(
        ([weighed, weight]) => weighed === kind && weight > 0,
      ),
    );
    return zone === undefined ? [] : [{ kind: kind as WalkItemKind, zone: zone.id }];
  });
  const ROW = 4;
  const CORNERS = [0, 1 - Number.EPSILON];

  it("holds the path off each dart for the lanes and stretch its hit box meets the pack in", () => {
    const met = { leaving: 0, staying: 0 };
    expect(darts.length).toBeGreaterThan(0);
    for (const { kind, zone } of darts) {
      const run = inZone(realRun(REAL, FASTEST_WALKER), zone, WORLD.walkLength - 1);
      const input = captureZoneInput(REAL, GAME_ROAD, 1, { road: startRoad(LANE_COUNT), run });
      const { geometry: native } = compileZoneSlotInput(input);
      const plan = { ...native, quotas: [] };
      const spacing = rowSpacing(plan);
      const rows = zoneRows(plan, spacing);
      const origin = rows[ROW]!;
      const movement = assignedMovement(REAL, zone, kind);
      if (movement === null) {
        throw new Error(`Expected a movement for ${kind}`);
      }
      const hit = itemHeight(REAL, GAME_ROAD, kind, true);
      const spec = {
        ...moverSpec(REAL, plannerStreams(1), footprintOf(REAL, kind), movement),
        hitLength: hit,
      };
      const grid = { ...native, rowSpacing: spacing, window: blockingLength(native, 1) };
      const speed = walkScrollSpeed(REAL, run);
      const laneMove = Math.ceil(muddyLaneMove / STEP_SECONDS - 1e-9) * STEP_SECONDS * speed;
      const margin = read(REAL.tuning, "seconds", "pathReactionMargin") * speed;
      const pack = packHitLength(GAME_ROAD);
      const fit = (moves: number) => pack + moves * laneMove + margin - 1;
      for (const start of CORNERS) {
        for (const pace of CORNERS) {
          for (const tilt of CORNERS) {
            for (const lift of [0, 1]) {
              const draws = { ...EVEN_DRAWS, speed: pace, start, tilt };
              for (const placement of moverPlacements(grid, spec, draws, lift)) {
                const { lanes: block, path: mover } = placement;
                if (placement.stands.length === 0 || mover.motion !== "cross") {
                  continue;
                }
                const event = { distance: origin + placement.appears, kind, mover };
                const touched = moverSpans("drawn", REAL, GAME_ROAD, event);
                const { end, start: meets } = contactOfSpans(touched);
                const contact = {
                  end: end - pack,
                  label: `${kind} from ${mover.direction} at ${JSON.stringify(draws)}`,
                  lanes: new Set(touched.map(({ lane }) => lane)),
                  start: meets,
                };
                expect(contact.start, contact.label).toBeGreaterThanOrEqual(origin - 1);
                met[end - meets < (hit + pack) / (1 + mover.tilt) - 1 ? "leaving" : "staying"] += 1;
                const { lastGap, lastRow } = blockingSpan(plan, spacing, ROW, placement.rows);
                const turn = Math.max(lastGap, lastRow) + 1;
                const sides = [
                  { beside: block.first - 1, into: block.first },
                  { beside: block.first + block.count, into: block.first + block.count - 1 },
                ].filter(({ beside }) => beside >= 0 && beside < LANE_COUNT);
                for (const { beside, into } of sides) {
                  const held = rows.map((distance, row) => ({
                    distance,
                    lane: row <= turn ? beside : into,
                  }));
                  expect(pathShortfalls(pack, fit, held, [contact]), contact.label).toEqual([]);
                }
                const through = rows.map((distance) => ({ distance, lane: block.first }));
                expect(pathShortfalls(pack, fit, through, [contact])).not.toEqual([]);
              }
            }
          }
        }
      }
    }
    expect(met.leaving).toBeGreaterThan(0);
    expect(met.staying).toBeGreaterThan(0);
  });
});
