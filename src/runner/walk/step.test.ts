import { newlyEarned } from "@andornaut/game-kit/runtime/achievements";
import { itemAt } from "@andornaut/game-kit/runtime/arrays";
import { STEP_SECONDS } from "@andornaut/game-kit/runtime/clock/fixedStep";
import { seededRandom } from "@andornaut/game-kit/runtime/random";
import { keysOf } from "@andornaut/game-kit/runtime/records";
import { pixels } from "@andornaut/game-kit/runtime/units";
import { describe, expect, it } from "vitest";

import {
  type CardChoice,
  recordInput,
  replayInputs,
  startInputLog,
  type StepInput,
  takeDueInputs,
} from "../../cheats/inputLog.ts";
import { zoneSkins } from "../../content/obstacleLooks.ts";
import { ACHIEVEMENTS } from "../../data/achievements.ts";
import { DEBUFFS } from "../../data/debuffs.ts";
import { DOGS } from "../../data/dogs.ts";
import { DOG_SLOTS } from "../../data/dogSlots.ts";
import { ENCOUNTERS } from "../../data/encounters.ts";
import { LANE_COUNT } from "../../data/screen.ts";
import { SHOP_GEAR } from "../../data/shop.ts";
import { TUNING } from "../../data/tuning.ts";
import type {
  Effect,
  EncounterId,
  GearId,
  MinorObstacle,
  Size,
  SpawnSlotRole,
  TallyId,
  WalkerId,
  World,
  Zone,
  ZoneId,
} from "../../data/types.ts";
import { UPGRADES } from "../../data/upgrades.ts";
import { DEFAULT_WALKER, WALKER_PERKS, WALKERS } from "../../data/walkers.ts";
import { WORLD } from "../../data/world.ts";
import type { LaneDirection } from "../../layout/lanes.ts";
import { runCountersOf } from "../../rules/achievements.ts";
import { cardFor, type CardView, chooseOption, openCard } from "../../rules/choices.ts";
import { modifiersOf, modifierValue } from "../../rules/modifiers.ts";
import { newRun } from "../../rules/newRun.ts";
import { currentZone, defaultRoute, firstZoneId, walkLength } from "../../rules/route.ts";
import { tipValue } from "../../rules/run.ts";
import { read } from "../../rules/units.ts";
import { zoneStats } from "../../rules/zones.ts";
import { achievementJudge } from "../../save/achievementJudge.ts";
import { mapPack } from "../../state/pack.ts";
import type { ModifierSource, PackDogs } from "../../state/runState.ts";
import { packOf, runFactsFor } from "../../testing/achievements.ts";
import { lanesReachedAtEnd, pathShortfalls } from "../../testing/avoidable.ts";
import { defined } from "../../testing/defined.ts";
import {
  blockingSpans,
  FASTEST_WALKER,
  GAME_ROAD,
  gcdOf,
  inZone,
  LUCKY_IDS,
  MINOR_OBSTACLE_IDS,
  type MoverEvent,
  muddyLaneMove,
  OBSTACLE_IDS,
  packHitLength,
  raised,
  REAL,
  realRun,
  reweighed,
  ROAD_LENGTH,
  slowestLaneMove,
  walkwayOf,
  ZONE_IDS,
} from "../../testing/planner.ts";
import { activeModifier, heartsByDog } from "../../testing/runState.ts";
import {
  atPack,
  data,
  geometry,
  graced,
  inLane,
  RAINCOATS,
  step,
  tuning,
  walkWith,
  withHearts,
} from "../../testing/walk.ts";
import { mapZones, TEST_WORLD, zoneGuarantees } from "../../testing/world.ts";
import { captureZoneInput, planZoneForSeed } from "../../testing/zonePlan.ts";
import { cents, clampHearts } from "../../units.ts";
import { approachOutcomes } from "../approach.ts";
import { laneAt, moverPlace } from "../movers.ts";
import { itemHeight } from "../obstacleGeometry.ts";
import { shyOutcomes } from "../shy.ts";
import { auditSlotPartialPlan, auditSlotPlan } from "../slotAudit.ts";
import { SLOT_ROLES } from "../slotConfig.ts";
import { quietCoverage } from "../slotCoverage.ts";
import { WIDE_LANES } from "../spawning.ts";
import { blocksLane, footprintOf, itemCategory, opensACard, type WalkItem } from "../walkItems.ts";
import { laneMoveSeconds, walkScrollSpeed, zoneLength } from "../walkMotion.ts";
import {
  auxiliarySpawnQuotas,
  obstacleWeights,
  planZoneWithContext,
  type ZonePlanObservation,
} from "../zonePlan.ts";
import { compileZoneSlotInput } from "../zoneSlotInput.ts";
import { stillInLane } from "./laneMotion.ts";
import {
  collectTip,
  finishZone,
  headHome,
  startRoad,
  steerWalk,
  stepWalk,
  type Walk,
} from "./step.ts";

// Fixed weight-query fixtures retain coherent slot roles and minimum guarantees.
function fixedEncounterZone(zone: Zone, obstacles: Zone["weights"]["obstacles"]): Zone {
  const remade = { ...zone, moverShare: 0, weights: { ...zone.weights, obstacles } };
  const guarantees = zoneGuarantees(remade);
  const count = (role: SpawnSlotRole) =>
    guarantees.filter((guarantee) => guarantee.role === role).length;
  const counts = {
    encounterFixed: count("encounterFixed"),
    encounterMoving: count("encounterMoving"),
    minorFixed: count("minorFixed"),
    minorMoving: count("minorMoving"),
  };
  return {
    ...remade,
    spawnSlots: {
      capacity: counts,
      counts: zone.spawnSlots.counts.map(() => counts) as unknown as Zone["spawnSlots"]["counts"],
    },
  };
}

const FRAME = 1 / 60;

// Retain a second delivery witness in the historically difficult neighbourhoods.
const deliverySeeds = (zone: ZoneId): readonly number[] =>
  zone === "distilleryDistrict" || zone === "yongeStreet" ? [1, 2] : [1];

function observedPlan(
  tuned: Parameters<typeof planZoneWithContext>[0],
  roadGeometry: Parameters<typeof planZoneWithContext>[1],
  seed: number,
  walk: Walk,
) {
  let observation: ZonePlanObservation | undefined;
  const outcome = planZoneWithContext(
    tuned,
    roadGeometry,
    {
      observePlan: (value) => {
        observation = value;
      },
      seed,
      zoneIndex: walk.run.zoneIndex,
    },
    walk,
  );
  if (outcome.status === "failed") {
    throw new Error(outcome.failure.reason);
  }
  return { road: outcome.walk.road, slots: defined(defined(observation).slots) };
}

function expectCertifiedDelivery({ road, slots }: ReturnType<typeof observedPlan>): void {
  const { assignments, delivery, input } = slots;
  const original =
    Object.values(input.config.active).reduce((sum, count) => sum + count, 0) +
    input.auxiliary.reduce((sum, quota) => sum + quota.count, 0);
  expect(delivery.configured).toBe(original);
  expect(delivery.delivered).toBe(road.pending.length + road.herrings.length);
  expect(delivery.delivered + delivery.omissions.length).toBe(original);
  expect(10 * delivery.delivered).toBeGreaterThanOrEqual(9 * original);
  expect(slots.status === "complete" ? slots.active.status : slots.partialAudit.status).toBe(
    "valid",
  );
  expect(road.admission?.substitutions).toEqual([]);
  for (const role of SLOT_ROLES) {
    expect(delivery.configuredByRole[role]).toBe(input.config.active[role]);
    expect(assignments.filter((item) => item.role === role).length).toBe(
      delivery.deliveredByRole[role],
    );
  }
  for (const source of input.catalogue.filter(({ weight }) => weight > 0)) {
    expect(
      assignments.some(({ binding, role }) => role === source.role && binding.kind === source.kind),
    ).toBe(true);
  }
  for (const guarantee of input.config.guarantees) {
    expect(
      assignments.filter(
        ({ binding, role }) => role === guarantee.role && binding.kind === guarantee.kind,
      ).length,
    ).toBeGreaterThanOrEqual(guarantee.count);
  }
}

// The spawn planner takes a second or more a zone of the game's road, so a sweep over it takes
// a minute or more, more on a busy machine.
describe("planZone", { timeout: 150_000 }, () => {
  // The game's road planned in zone at walk position on seed, for walker, planned once for every
  // check made of it.
  const realPlans = new Map<string, ReturnType<typeof observedPlan>>();
  const realPlanWithDelivery = (
    seed: number,
    zone: ZoneId,
    position: number,
    walker?: WalkerId,
  ) => {
    const key = `${walker ?? DEFAULT_WALKER} ${zone} ${position} ${seed}`;
    let planned = realPlans.get(key);
    if (planned === undefined) {
      planned = observedPlan(REAL, GAME_ROAD, seed, {
        road: startRoad(LANE_COUNT),
        run: inZone(realRun(REAL, walker), zone, position),
      });
      realPlans.set(key, planned);
    }
    return planned;
  };
  const realPlan = (seed: number, zone: ZoneId, position: number, walker?: WalkerId) =>
    realPlanWithDelivery(seed, zone, position, walker).road;

  it("accounts for the zone's original spawn counts through certified delivery and omissions", () => {
    const { counts } = tuning;
    const slots = data.world.zones[0].spawnSlots.counts[0]!;
    const planned = observedPlan(data, geometry, 3, walkWith(["kilo"]));
    expectCertifiedDelivery(planned);
    expect(planned.slots.input.config.active).toEqual(slots);
    const requested = {
      lucky: Object.values(counts.luckyFindsPerZone).reduce((sum, count) => sum + count, 0),
      minor: slots.minorFixed + slots.minorMoving,
      obstacle: slots.encounterFixed + slots.encounterMoving,
      tip: counts.tipsFirstZone,
      treat: counts.treatsPerZone,
    };
    for (const [category, count] of Object.entries(requested)) {
      const omitted = planned.slots.delivery.omissions.filter(({ auxiliary, role }) =>
        role === "auxiliaryFixed" || role === "auxiliaryMoving"
          ? itemCategory(
              data,
              defined(planned.slots.input.auxiliary[defined(auxiliary).requestIndex]).kind,
            ) === category
          : role === "encounterFixed" || role === "encounterMoving"
            ? category === "obstacle"
            : category === "minor",
      ).length;
      const actual = planned.road.pending.filter(
        (event) => itemCategory(data, event.kind) === category,
      ).length;
      expect(actual + omitted, category).toBe(count);
    }
  });

  // Rush hour's and Keen eye's treatSpawns factors, at the live tuning's values.
  it("plans Rush hour's and Keen eye's treatSpawns factor of treats", () => {
    for (const [, effects, source] of [
      ["Rush hour", UPGRADES.rushHour.effects, { kind: "upgrade", upgrade: "rushHour" }],
      ["Keen eye", WALKER_PERKS.keenEye.effects, { kind: "walker", walker: "mrB" }],
    ] satisfies readonly [string, readonly Effect[], ModifierSource][]) {
      const live = { ...data, tuning: { ...tuning, multipliers: TUNING.multipliers } };
      const factors = modifiersOf(effects).filter(({ stat }) => stat === "treatSpawns");
      expect(factors).toHaveLength(1);
      const walk = walkWith(["kilo"]);
      const run = {
        ...walk.run,
        modifiers: factors.map((factor) => activeModifier(source, factor)),
      };
      const treats = planZoneForSeed(live, geometry, 3, {
        ...walk,
        run,
      }).road.pending.filter(({ kind }) => kind === "treat");
      const factor = factors.reduce(
        (product, modifier) => product * modifierValue(live.tuning, modifier),
        1,
      );
      expect(treats).toHaveLength(Math.round(tuning.counts.treatsPerZone * factor));
    }
  });

  it("passes every positive-weight minor kind unchanged to native planning", () => {
    const walk = walkWith(["kilo"]);
    // Full production roles and motion profiles use the production road and duration.
    const real = REAL;
    const first = firstZoneId(real);
    for (const zone of ZONE_IDS) {
      const route =
        zone === first
          ? defaultRoute(real, 1)
          : zone === real.world.lastZone
            ? defaultRoute(real, walkLength(real))
            : [first, zone];
      const run = { ...walk.run, route, zoneIndex: route.length - 1 };
      const expected = Object.entries(currentZone(real, run).weights.minorObstacles).filter(
        ([, weight]) => weight > 0,
      );
      for (const seed of [1, 2, 3]) {
        const input = captureZoneInput(real, GAME_ROAD, seed, { ...walk, run });
        const actual = input.catalogue
          .filter(({ role }) => role === "minorFixed" || role === "minorMoving")
          .map(({ kind, weight }) => [kind, weight]);
        expect(actual, zone).toEqual(expected);
      }
    }
  });

  // Every zone supplies its own skin pool for a guaranteed static street cart.
  it.each(ZONE_IDS)("dresses every street cart planned in %s in a skin naming it", (zone) => {
    const walk = walkWith(["kilo"]);
    const cartSlots = { encounterFixed: 0, encounterMoving: 0, minorFixed: 1, minorMoving: 0 };
    const real = {
      ...data,
      // This single-kind skin fixture has no quiet-row density requirement.
      tuning: { ...tuning, counts: { ...tuning.counts, maxEmptyRows: Infinity } },
      world: mapZones(
        (each) => ({
          ...each,
          moverShare: 0,
          spawnSlots: {
            capacity: cartSlots,
            counts: each.spawnSlots.counts.map(
              () => cartSlots,
            ) as unknown as Zone["spawnSlots"]["counts"],
          },
          weights: {
            minorObstacles: Object.fromEntries(
              keysOf(each.weights.minorObstacles).map((kind) => [
                kind,
                kind === "streetCart" ? 1 : 0,
              ]),
            ) as Zone["weights"]["minorObstacles"],
            obstacles: Object.fromEntries(
              keysOf(each.weights.obstacles).map((kind) => [kind, 0]),
            ) as Zone["weights"]["obstacles"],
          },
        }),
        WORLD,
      ),
    };
    const run = inZone(walk.run, zone, 0);
    const skins: string[] = zoneSkins(real, zone, "streetCart");
    const carts = [1, 2, 3].flatMap((seed) =>
      planZoneForSeed(real, geometry, seed, { ...walk, run }).road.pending.filter(
        ({ kind }) => kind === "streetCart",
      ),
    );
    expect(carts.length).toBeGreaterThan(0);
    expect(carts.filter(({ skin }) => skin === undefined || !skins.includes(skin))).toEqual([]);
  });

  it("weighs the obstacles by the zone the route is in", () => {
    const { run } = walkWith(["kilo"]);
    const pool = (kind: "puddle" | "thief") =>
      Object.fromEntries(
        keysOf(TEST_WORLD.zones[0].weights.obstacles).map((id) => [id, id === kind ? 2 : 0]),
      ) as Zone["weights"]["obstacles"];
    const zones: [Zone, ...Zone[]] = [
      fixedEncounterZone(TEST_WORLD.zones[0], pool("puddle")),
      fixedEncounterZone(TEST_WORLD.zones[1]!, pool("thief")),
      ...TEST_WORLD.zones.slice(2),
    ];
    const weighed = { ...data, world: { ...TEST_WORLD, zones } };
    const first = inZone(run, zones[0].id as ZoneId, 0);
    expect(obstacleWeights(weighed, first)).toEqual([["puddle", 2]]);
    const other = inZone(run, zones[1]?.id as ZoneId, 0);
    expect(obstacleWeights(weighed, other).map(([id]) => id)).toContain("thief");
  });

  // Every card in the frozen structural plan is materialized alongside plain obstacles.
  // Check each neighbourhood at every walk position it can take.
  const POSITIONS = ZONE_IDS.flatMap((zone): { position: number; zone: ZoneId }[] =>
    zone === WORLD.firstZone
      ? [{ position: 0, zone }]
      : zone === WORLD.lastZone
        ? [{ position: WORLD.walkLength - 1, zone }]
        : Array.from({ length: WORLD.walkLength - 2 }, (_, i) => ({ position: i + 1, zone })),
  );
  // Quiet constraints may select different full-profile layouts from the same original requests.
  it.each(POSITIONS)(
    "certifies full profiles and native safety under capped and unbounded quiet-row limits in $zone at $position",
    ({ position, zone }) => {
      const cap = 1;
      const capping = {
        ...REAL,
        tuning: { ...TUNING, counts: { ...TUNING.counts, maxEmptyRows: cap } },
      };
      const uncapped = {
        ...REAL,
        tuning: { ...TUNING, counts: { ...TUNING.counts, maxEmptyRows: Number.POSITIVE_INFINITY } },
      };
      const walk = { road: startRoad(LANE_COUNT), run: inZone(realRun(REAL), zone, position) };
      const capped = observedPlan(capping, GAME_ROAD, 1, walk);
      const plain = observedPlan(uncapped, GAME_ROAD, 1, walk);
      const label = `${zone} at ${position}`;
      const original = currentZone(REAL, walk.run).spawnSlots;
      expect(capped.slots.input.catalogue, label).toEqual(plain.slots.input.catalogue);
      expect(capped.slots.input.auxiliary, label).toEqual(plain.slots.input.auxiliary);
      expect(capped.slots.input.context, label).toEqual(plain.slots.input.context);
      for (const { observed, quietLimit, tuned } of [
        { observed: capped, quietLimit: cap, tuned: capping },
        { observed: plain, quietLimit: null, tuned: uncapped },
      ]) {
        expectCertifiedDelivery(observed);
        const { road, slots } = observed;
        const { assignments, delivery, input } = slots;
        expect(input.config, label).toEqual({
          active: defined(original.counts[position]),
          capacity: original.capacity,
          guarantees: zoneGuarantees(currentZone(REAL, walk.run)),
        });
        expect(input.tuning, label).toEqual(tuned.tuning);
        expect(input.geometry.maxEmptyRows, label).toBe(quietLimit);
        const { catalogue, geometry } = compileZoneSlotInput(input);
        const fresh =
          slots.status === "complete"
            ? auditSlotPlan(
                input.context,
                geometry,
                [...road.path],
                catalogue,
                input.auxiliary,
                input.config,
                "active",
                assignments,
              )
            : auditSlotPartialPlan(
                input.context,
                geometry,
                [...road.path],
                catalogue,
                input.auxiliary,
                input.config,
                delivery.omissions,
                assignments,
              );
        expect(fresh, label).toEqual(
          slots.status === "complete" ? slots.active : slots.partialAudit,
        );
        expect(fresh.status, label).toBe("valid");
        expect(fresh.violations, label).toEqual([]);
        expect(fresh.geometry.status, label).toBe("valid");
        expect(fresh.geometry.missingCoverage, label).toEqual([]);
        expect(fresh.geometry.requested, label).toBe(delivery.delivered);
        expect(fresh.geometry.placed, label).toBe(delivery.delivered);
        expect(fresh.geometry.validPlaced, label).toBe(delivery.delivered);
        expect(fresh.geometry.findings, label).toHaveLength(delivery.delivered);
        expect(
          fresh.geometry.findings.every(
            ({ coverage, reasons }) => coverage.length === 0 && reasons.length === 0,
          ),
          label,
        ).toBe(true);
        if (slots.status === "complete") {
          expect(delivery.delivered, label).toBe(delivery.configured);
        } else {
          expect(delivery.delivered, label).toBeLessThan(delivery.configured);
        }
        if (quietLimit !== null) {
          expect(quietCoverage(geometry, assignments).over, label).toBe(0);
        }
      }
    },
  );

  // A walker's perk tipSpawns factors scale the zone's tips, rounded as Rush hour's are; a
  // walker without one plans the zone's own count.
  it.each(keysOf(WALKERS))(
    "plans %s's tips in every zone at every walk position, scaled by its perk",
    (walker) => {
      const factor = modifiersOf(WALKER_PERKS[WALKERS[walker].perk].effects)
        .filter(({ operation, stat }) => operation === "multiply" && stat === "tipSpawns")
        .reduce((product, modifier) => product * modifierValue(TUNING, modifier), 1);
      for (const { position, zone } of POSITIONS) {
        const zoned = inZone(realRun(REAL, walker), zone, position);
        const base = zoneStats(TUNING, currentZone(REAL, zoned), position).tips;
        const tips = auxiliarySpawnQuotas(
          REAL,
          { seed: 1, zoneIndex: zoned.zoneIndex },
          zoned,
        ).find(({ kind }) => kind === "tip");
        expect(tips?.count, `${zone} at ${position}`).toBe(Math.round(base * factor));
      }
    },
  );

  it.each(POSITIONS)(
    "keeps every selected card and guaranteed kind without substitution in $zone at walk position $position",
    ({ position, zone }) => {
      const zoned = inZone(realRun(REAL), zone, position);
      for (const seed of deliverySeeds(zone)) {
        const planned = realPlanWithDelivery(seed, zone, position);
        expectCertifiedDelivery(planned);
        const { pending, planned: quotas } = planned.road;
        const asked = quotas
          .filter(({ kind }) => opensACard(REAL, kind))
          .reduce((sum, { count }) => sum + count, 0);
        const authored = currentZone(REAL, zoned).spawnSlots.counts[position]!;
        expect(planned.slots.input.config.active).toEqual(authored);
        expect(
          pending.filter(({ kind }) => itemCategory(REAL, kind) === "obstacle"),
          `seed ${seed}: encounter slots`,
        ).toHaveLength(
          planned.slots.delivery.deliveredByRole.encounterFixed +
            planned.slots.delivery.deliveredByRole.encounterMoving,
        );
        const cards = pending.filter(({ kind }) => opensACard(REAL, kind)).length;
        const plain = pending.filter(
          ({ kind }) => blocksLane(REAL, kind) && !opensACard(REAL, kind),
        );
        expect(plain.length, `seed ${seed}`).toBeGreaterThan(0);
        expect(cards, `seed ${seed}`).toBe(asked);
      }
    },
  );

  // Where a mover stands once it has made its last move, as the walk moves it: a dart that stops
  // short, and a stepper, hopper or stalker whichever way it chooses its moves. Each is the
  // distance a spawn level with it has, and the lanes it covers.
  const SETTLED = 10 * ROAD_LENGTH;
  const restsOf = ({ distance, kind, mover }: MoverEvent) => {
    const ways =
      mover.motion === "approach"
        ? approachOutcomes(mover)
        : mover.motion === "shy"
          ? shyOutcomes(mover)
          : mover.motion === "steps" || (mover.motion === "cross" && mover.stopAfter !== null)
            ? [mover]
            : [];
    return ways.map((way) => {
      const place = moverPlace(LANE_COUNT, way, SETTLED);
      const lane = laneAt(place.lanePosition);
      return {
        distance: distance + SETTLED - place.travel,
        lanes: Array.from({ length: footprintOf(REAL, kind).lanes }, (_, i) => lane + i),
      };
    });
  };
  it.each(POSITIONS)(
    "places every tip, treat and lucky find planned, no treat where a mover stops, in $zone at walk position $position",
    ({ position, zone }) => {
      const zoned = inZone(realRun(REAL), zone, position);
      for (const seed of deliverySeeds(zone)) {
        const quotas = auxiliarySpawnQuotas(REAL, { seed, zoneIndex: zoned.zoneIndex }, zoned);
        const { road, slots } = realPlanWithDelivery(seed, zone, position);
        const { pending } = road;
        // One quota of each pickup kind, and one native request of each lucky find admitted.
        const counted = (kind: string) => pending.filter((event) => event.kind === kind).length;
        for (const kind of ["tip", "treat"] as const) {
          expect(counted(kind), `seed ${seed}: ${kind}s`).toBe(
            quotas.find((quota) => quota.kind === kind)?.count,
          );
        }
        for (const kind of LUCKY_IDS) {
          expect(counted(kind), `seed ${seed}: ${kind}s`).toBe(
            slots.input.auxiliary.filter((quota) => quota.kind === kind).length,
          );
        }
        const pickups = pending.filter(({ kind }) => kind === "tip" || kind === "treat");
        const stops = pending.flatMap((event) =>
          event.mover === undefined
            ? []
            : restsOf({ ...event, mover: event.mover }).map((rest) => ({
                ...rest,
                kind: event.kind,
                length: itemHeight(REAL, GAME_ROAD, event.kind, true),
              })),
        );
        // A tip may lie where a mover stops (moversRestOn); a treat may not.
        const kept = pickups.filter(
          (pickup) => quotas.find((quota) => quota.kind === pickup.kind)?.moversRestOn !== true,
        );
        for (const pickup of kept) {
          const length = itemHeight(REAL, GAME_ROAD, pickup.kind, false);
          const under = stops.filter(
            (stop) =>
              stop.lanes.includes(pickup.lane) &&
              pickup.distance > stop.distance - length &&
              pickup.distance < stop.distance + stop.length,
          );
          expect(
            under.map(({ kind }) => kind),
            `seed ${seed}: ${pickup.kind} at ${pickup.distance}`,
          ).toEqual([]);
        }
      }
    },
  );

  // No obstacle meets the pack sooner than firstZoneContact into the walk's first zone, though
  // its rows may reach back onto the road in view; a later zone starts with the road clear of
  // its own.
  it.each([
    { clearRoad: false, zoneIndex: 0 },
    { clearRoad: true, zoneIndex: WORLD.walkLength - 1 },
  ])(
    "starts the zone at walk position $zoneIndex no sooner than firstZoneContact, with a clear road: $clearRoad",
    ({ clearRoad, zoneIndex }) => {
      const zoned = inZone(realRun(REAL), WORLD.firstZone as ZoneId, zoneIndex);
      const soonest = read(TUNING, "seconds", "firstZoneContact") * walkScrollSpeed(REAL, zoned);
      const firsts = [1, 2].map((seed) =>
        Math.min(
          ...realPlan(seed, WORLD.firstZone as ZoneId, zoneIndex)
            .pending.filter((event) => event.mover === undefined && blocksLane(REAL, event.kind))
            .map(({ distance }) => distance),
        ),
      );
      if (clearRoad) {
        expect(firsts.every((first) => first >= 0)).toBe(true);
      }
      for (const first of firsts) {
        expect(first + GAME_ROAD.sightLength).toBeGreaterThanOrEqual(soonest - 1e-6);
      }
    },
  );

  // Each zone at the latest place the route can put it, where the road is fastest: the first
  // zone only starts a walk, the last zone only ends one, and the rest come between.
  const latestIndex = (zone: ZoneId) =>
    zone === WORLD.firstZone
      ? 0
      : zone === WORLD.lastZone
        ? WORLD.walkLength - 1
        : WORLD.walkLength - 2;

  it("shows each row of the game's road in time to cross the whole road for it, in every zone, at every pace", () => {
    const acrossRoad = (LANE_COUNT - 1) * slowestLaneMove;
    for (const walker of keysOf(WALKERS)) {
      for (const zone of ZONE_IDS) {
        const zoned = inZone(realRun(REAL, walker), zone, latestIndex(zone));
        const lookAhead = GAME_ROAD.sightLength / walkScrollSpeed(REAL, zoned);
        expect(lookAhead, `${walker} in ${zone}`).toBeGreaterThan(acrossRoad + 1);
      }
    }
  });

  // Raise every enabled obstacle's weight without enabling kinds outside its neighbourhood pool.
  // Use the fastest pace in the last zone, where the road is fastest.
  it("plans a way past every row from the path's start with every obstacle or minor obstacle weighed higher", () => {
    for (const { world } of [
      {
        name: "every obstacle",
        world: reweighed((weights) => ({
          ...weights,
          obstacles: raised(
            weights.obstacles,
            OBSTACLE_IDS.filter((kind) => weights.obstacles[kind] > 0),
          ),
        })),
      },
      {
        name: "every minor obstacle",
        world: reweighed((weights) => ({
          ...weights,
          minorObstacles: raised(
            weights.minorObstacles,
            MINOR_OBSTACLE_IDS.filter((kind) => weights.minorObstacles[kind] > 0),
          ),
        })),
      },
    ] satisfies readonly { name: string; world: World }[]) {
      const tuned = { ...REAL, world };
      for (const zone of ZONE_IDS) {
        const zoned = inZone(realRun(tuned, FASTEST_WALKER), zone, WORLD.walkLength - 1);
        const walk = planZoneForSeed(tuned, GAME_ROAD, 1, {
          road: startRoad(LANE_COUNT),
          run: zoned,
        });
        const spans = blockingSpans(tuned, GAME_ROAD, walk.road.pending);
        const start = walk.road.path[0]?.lane ?? -1;
        const reached = lanesReachedAtEnd(walkwayOf(tuned, GAME_ROAD, zoned), spans, start);
        expect(reached, `${zone}, from lane ${start}`).not.toEqual([]);
      }
    }
  });

  // Standing obstacles along the path: at each change of lane, the road between the drawn hit
  // boxes of obstacles met before and after it is at least the tallest pack's hit boxes, the lane
  // moves made between them in whole walk steps and the reaction margin. Two obstacles WIDE_LANES
  // or more lanes wide have a row between them. At the road's speed in the last neighbourhood. The
  // planner and this check both take the slowest debuffed pack's lane move, whoever walks, and
  // every walker walks the road at the same speed, so one walker stands for all.
  it("spaces obstacles for the path's lane changes between them, at the slowest lane move", () => {
    for (const zone of ZONE_IDS) {
      const walker = DEFAULT_WALKER;
      const zoned = inZone(realRun(REAL, walker), zone, WORLD.walkLength - 1);
      const speed = walkScrollSpeed(REAL, zoned);
      const steps = Math.ceil(muddyLaneMove / STEP_SECONDS - 1e-9);
      const laneMove = steps * STEP_SECONDS * speed;
      const margin = read(TUNING, "seconds", "pathReactionMargin") * speed;
      const lanesOf = (kind: WalkItem["kind"], lane: number) =>
        new Set(Array.from({ length: footprintOf(REAL, kind).lanes }, (_, i) => lane + i));
      const road = realPlan(1, zone, WORLD.walkLength - 1, walker);
      const standing = road.pending.filter(
        (event) => event.mover === undefined && blocksLane(REAL, event.kind),
      );
      const contacts = standing.map(({ distance, kind, lane }) => ({
        end: distance + itemHeight(REAL, GAME_ROAD, kind, false),
        label: `${walker} in ${zone}: ${kind} at ${distance}`,
        lanes: lanesOf(kind, lane),
        start: distance,
      }));
      const fit = (moves: number) => packHitLength(GAME_ROAD) + moves * laneMove + margin - 1e-6;
      expect(pathShortfalls(packHitLength(GAME_ROAD), fit, road.path, contacts)).toEqual([]);
      const spacing = gcdOf(road.pending.flatMap((e) => (e.mover ? [] : [e.distance])));
      const wide = standing.filter(({ kind }) => footprintOf(REAL, kind).lanes >= WIDE_LANES);
      wide.forEach((near, i) => {
        for (const far of wide.slice(i + 1)) {
          const rowsApart = Math.abs(far.distance - near.distance) / spacing;
          const label = `${walker} in ${zone}: ${near.kind} and ${far.kind}`;
          expect(rowsApart, label).toBeGreaterThanOrEqual(2);
        }
      });
    }
  });
});

describe("stepWalk", () => {
  const stinkyRun = (walk: Walk): Walk => ({
    ...walk,
    run: { ...walk.run, debuffs: [{ debuff: "stinky", secondsLeft: 20, untilZone: 0 }] },
  });

  it("brings every tip due into view, clean or Stinky", () => {
    for (const [, debuffed] of [
      ["clean", (walk: Walk) => walk],
      ["Stinky", stinkyRun],
    ] as const) {
      const walk = walkWith(["kilo"]);
      const pending = [0, 1, 3, 4].map((lane) => ({ distance: 0.5, kind: "tip", lane }) as const);
      const due = debuffed({ ...walk, road: { ...walk.road, pending } });
      const tips = step(due, 0.05).walk.road.items.filter(({ kind }) => kind === "tip");
      expect(tips).toHaveLength(pending.length);
    }
  });

  it("pays a tip grabbed its value, clean or Stinky", () => {
    for (const [, debuffed, amount] of [
      ["clean", (walk: Walk) => walk, read(tuning, "money", "tip")],
      ["Stinky", stinkyRun, 0],
    ] as const) {
      const { run } = debuffed(walkWith(["kilo"]));
      const { tip } = collectTip(data, run);
      expect(tip.amount).toBe(amount);
    }
  });

  it("brings a due spawn into view at the top of the road", () => {
    const walk = walkWith(["kilo"]);
    const due: Walk = {
      ...walk,
      road: { ...walk.road, pending: [{ distance: 0.5, kind: "tip", lane: 1 }] },
    };
    const { walk: after } = step(due, 0.05);
    expect(after.road.items).toEqual([
      { height: 12, id: 0, kind: "tip", lane: 1, laneSpan: 1, y: 40 - 12 + (4 - 0.5) },
    ]);
    expect(after.road.pending).toEqual([]);
    expect(after.run.zoneDistance).toBeCloseTo(4);
  });

  it("brings a street cart into view in the skin its spawn picked", () => {
    const walk = walkWith(["kilo"]);
    const pending = [{ distance: 0.5, kind: "streetCart", lane: 1, skin: "fruitCart" }] as const;
    const { walk: after } = step({ ...walk, road: { ...walk.road, pending } }, 0.05);
    expect(after.road.items.map(({ kind, skin }) => ({ kind, skin }))).toEqual([
      { kind: "streetCart", skin: "fruitCart" },
    ]);
  });

  it("collects a tip the pack walks into, worth what tips pay now, with its item", () => {
    const walk = walkWith(["kilo"], [atPack("tip")]);
    const { collected, tips, walk: after } = step(walk);
    expect(collected.map(({ kind }) => kind)).toEqual(["tip"]);
    expect(after.run.money).toBe(walk.run.money + tipValue(data, walk.run).amount);
    expect(tips).toEqual([{ change: tipValue(data, walk.run), item: collected[0] }]);
    expect(after.road.items).toEqual([]);
  });

  it("gives a treat the pack walks into to its dog's owner, up to their max", () => {
    const walk = withHearts(1, walkWith(["kilo"], [atPack("treat")]));
    const { collected, treats, walk: after } = step(walk);
    expect(collected.map(({ kind }) => kind)).toEqual(["treat"]);
    expect(treats.map(({ dog }) => dog)).toEqual(["kilo"]);
    expect(heartsByDog(after.run).kilo).toBe(1 + read(tuning, "hearts", "treat"));
    const full = walkWith(["kilo"], [atPack("treat")]);
    expect(step(full).treats.map(({ change }) => change)).toEqual([null]);
  });

  // Long reach grabs a tip or a treat its lanes reach past the pack's own, and no further.
  const longReach = keysOf(WALKERS).find((walker) => WALKERS[walker].perk === "longReach");
  it.each([
    [0, 3, false],
    [1, 3, true],
    [1, 4, false],
  ] as const)(
    "with %i lanes of reach, the pack in lane 2 takes a pickup in lane %i: %s",
    (lanes, lane, reached) => {
      const reaching = {
        ...data,
        tuning: { ...tuning, counts: { ...tuning.counts, longReachLanes: lanes } },
      };
      for (const kind of ["tip", "treat"] as const) {
        const walk: Walk = {
          road: { ...startRoad(5), items: [atPack(kind, 0, lane)], nextItemId: 1 },
          run: newRun(reaching, 3, { dogs: ["kilo"], gear: null, walker: longReach ?? "casey" }),
        };
        const { collected } = stepWalk(reaching, geometry, seededRandom(1), 0.01, walk);
        expect(
          collected.map((item) => item.kind),
          kind,
        ).toEqual(reached ? [kind] : []);
      }
    },
  );

  it("counts a treat grabbed in the treats tally whatever the owners' hearts", () => {
    for (const [, hearts] of [
      ["below their max", (walk) => withHearts(1, walk)],
      ["at their max, as every walk starts", (walk) => walk],
    ] satisfies readonly [string, (walk: Walk) => Walk][]) {
      const walk = hearts(walkWith(["kilo", "lady"], [atPack("treat")]));
      const before = walk.run.tallies.treats ?? 0;
      expect(step(walk).walk.run.tallies.treats).toBe(before + 1);
    }
  });

  // A tip counts toward the tips tally, and each lucky find toward the tally its data names.
  const tallied: [WalkItem["kind"], TallyId][] = [
    ["tip", "tips"],
    ...keysOf(ENCOUNTERS).flatMap((id): [EncounterId, TallyId][] => {
      const { resolution } = ENCOUNTERS[id];
      return resolution.kind === "instant" ? [[id, resolution.tally]] : [];
    }),
  ];

  it.each(tallied)("counts a %s grabbed or found toward the %s tally", (kind, tally) => {
    expect(step(walkWith(["kilo"], [atPack(kind)])).walk.run.tallies).toEqual({ [tally]: 1 });
  });

  it("gives a treat the front dog grabs at its owner's max to the hurt owner behind", () => {
    const walk = walkWith(["kilo", "lady"], [atPack("treat")]);
    const hurt: Walk = {
      ...walk,
      run: {
        ...walk.run,
        pack: mapPack(
          (slot) =>
            slot.dog === "lady" && slot.status === "walking"
              ? { ...slot, hearts: clampHearts(slot.hearts, 1) }
              : slot,
          walk.run.pack,
        ),
      },
    };
    const { treats, walk: after } = step(hurt);
    expect(treats.map(({ dog }) => dog)).toEqual(["lady"]);
    expect(heartsByDog(after.run).lady).toBe(1 + read(tuning, "hearts", "treat"));
  });

  // Every treat that reaches the pack's band before the zone ends: one planned less than the
  // road from the far edge to the band before the end comes into view too late to reach it.
  it("grabs every treat of a planned zone that reaches the pack", () => {
    // The pack stands in the lane of the lowest treat in view, ignoring obstacles.
    let walk = planZoneForSeed(data, geometry, 4, walkWith(["kilo"]));
    const toBand = geometry.packBand.top - geometry.roadTop;
    const reaching = walk.road.pending.filter(
      ({ distance, kind }) => kind === "treat" && distance + toBand < zoneLength(data),
    );
    let carried = 0;
    for (let i = 0; i < 2000; i++) {
      const treat = walk.road.items
        .filter((item) => item.kind === "treat")
        .sort((a, b) => b.y - a.y)[0];
      const moved = inLane(treat?.lane ?? 2, walk);
      walk = { ...moved, road: { ...moved.road, invulnerableSeconds: 99 } };
      const stepped = step(walk, FRAME);
      carried += stepped.treats.length;
      walk = stepped.walk;
    }
    expect(reaching.length).toBeGreaterThan(0);
    expect(carried).toBe(reaching.length);
  });

  it("hits an obstacle, holding its card for the dogs it affects, and starts the grace window", () => {
    const item = atPack("otherDog", 37);
    const { cards, encounterHits, encounterItems, walk } = step(
      walkWith(["kilo", "ginger"], [item]),
    );
    const card = { affected: ["kilo", "ginger"], encounter: "otherDog", kind: "encounter" };
    expect(encounterHits).toEqual([card]);
    expect(encounterItems?.map(({ id }) => id)).toEqual([item.id]);
    expect(step(walk).encounterItems).toEqual([]);
    expect(cards).toEqual([]);
    expect(walk.road.hitStop?.cards).toEqual([card]);
    expect(walk.road.items).toEqual([]);
    expect(walk.road.invulnerableSeconds).toBe(1);
  });

  it("retains distinct item identities for same-kind encounter hits", () => {
    const items = [atPack("otherDog", 19), atPack("otherDog", 83)];
    const hits = items.map((item) => step(walkWith(["kilo"], [item])));
    expect(hits.map(({ encounterItems }) => encounterItems?.map(({ id }) => id))).toEqual(
      items.map(({ id }) => [id]),
    );
    expect(
      hits.map(({ encounterHits }) => encounterHits.map(({ encounter }) => encounter)),
    ).toEqual(items.map(({ kind }) => [kind]));
  });

  it("hits an obstacle across several lanes from any of them, and misses it from the others", () => {
    const hedge = walkWith(["kilo"], [atPack("hedge", 0, 1, 3)]);
    const bumps = [0, 1, 2, 3, 4].map((lane) => step(inLane(lane, hedge)).bumps.length);
    expect(bumps).toEqual([0, 1, 1, 1, 0]);
  });

  it("costs a plain hit's dog's owner a heart, with no money, and starts the grace window", () => {
    const walk = walkWith(["kilo", "ginger"], [atPack("newspaperBox"), atPack("otherDog", 1)]);
    const { bumps, cards, walk: after } = step(walk);
    const bump = read(tuning, "hearts", "bump");
    expect(bumps.map(({ change, dodged, dog }) => [dog, dodged, change?.causes])).toEqual([
      ["kilo", false, [{ amount: -bump, kind: "bump" }]],
    ]);
    expect(after.run.money).toBe(walk.run.money);
    expect(heartsByDog(after.run).kilo).toBe((heartsByDog(walk.run).kilo ?? 0) - bump);
    expect(cards).toEqual([]);
    expect(after.road.invulnerableSeconds).toBe(1);
    expect(after.road.items.map(({ kind }) => kind)).toEqual(["otherDog"]);
  });

  // Muddy only slows lane changes: a bump costs what it always does.
  it("costs a plain bump's hearts while Muddy", () => {
    const walk = walkWith(["kilo"], [atPack("newspaperBox")]);
    const muddy = {
      ...walk,
      run: { ...walk.run, debuffs: [{ debuff: "muddy", secondsLeft: 20, untilZone: 0 }] },
    } as const;
    const bump = read(tuning, "hearts", "bump");
    expect(heartsByDog(step(muddy).walk.run).kilo).toBe((heartsByDog(walk.run).kilo ?? 0) - bump);
  });

  // A Muddy pack's lane move lasts 1 / muddyLaneSlow times as long, whatever walks it: the
  // slowing multiplies the pack's own pace, so a small dog's pack and one slowed by a large dog.
  it.each(
    keysOf(WALKERS)
      .slice(0, 1)
      .flatMap((walker) =>
        ([["lady"], ["kilo", "penny"]] as const).map((dogs) => ({ dogs, walker })),
      ),
  )("slows $walker's lane moves with $dogs while Muddy", ({ dogs, walker }) => {
    const run = newRun(data, dogs.length, { dogs, gear: null, walker });
    const muddy = {
      ...run,
      debuffs: [{ debuff: "muddy", secondsLeft: 20, untilZone: 0 }] as const,
    };
    const slow = read(tuning, "multipliers", "muddyLaneSlow");
    expect(laneMoveSeconds(data, muddy)).toBeCloseTo(laneMoveSeconds(data, run) / slow, 9);
  });

  // With no grace window, a newspaper box, a card obstacle and a treat all meet the pack on one step.
  it("fires an owner a hit empties before the step's treat, and leaves their dog off its card", () => {
    const ungraced = {
      ...data,
      tuning: { ...tuning, seconds: { ...tuning.seconds, collisionGrace: 0 } },
    };
    const items = [
      atPack("newspaperBox"),
      { ...atPack("otherDog", 1), y: 556 },
      atPack("treat", 2),
    ];
    const walk = withHearts(read(tuning, "hearts", "bump"), walkWith(["kilo", "lady"], items));
    const stepped = stepWalk(ungraced, geometry, seededRandom(1), 0.01, walk);
    const card = { affected: ["lady"], encounter: "otherDog", kind: "encounter" };
    expect(stepped.fired).toEqual(["kilo"]);
    expect(stepped.treats.map(({ dog }) => dog)).toEqual(["lady"]);
    expect(stepped.encounterHits).toEqual([card]);
    expect(stepped.walk.road.hitStop?.cards).toEqual([card]);
  });

  // The game sets the pack's formation: the biggest dog leads, ties in roster order, whatever
  // order the dogs were picked in, and a head-on hit lands on the lead.
  it("lands a plain hit head-on on the biggest dog, ties in roster order", () => {
    for (const [, dogs, dog] of [
      ["on the front dog", ["kilo", "lady"], "kilo"],
      ["on the bigger dog, picked second", ["lady", "kilo"], "kilo"],
      ["on the first in roster order of two of a size", ["pepe", "archie"], "archie"],
    ] satisfies readonly [string, PackDogs, string][]) {
      const { bumps } = step(walkWith(dogs, [atPack("newspaperBox")]));
      expect(bumps.map((bump) => bump.dog)).toEqual([dog]);
    }
  });

  // Two quick taps carry the pack from lane 2 to lane 0 within one long step: it ends the step
  // clear of lane 1, and starts it clear too, so only its sweep across lane 1 meets what is there.
  it("meets a tip or a newspaper box in a lane it crosses within one step", () => {
    for (const [, kind, met] of [
      ["collects a tip", "tip", (step) => step.tips.length],
      ["bumps into a newspaper box", "newspaperBox", (step) => step.bumps.length],
    ] satisfies readonly [
      string,
      WalkItem["kind"],
      (step: ReturnType<typeof stepWalk>) => number,
    ][]) {
      const walk = walkWith(["kilo", "lady"], [atPack(kind, 0, 1)]);
      const steered = steerWalk(data, 5, -1, steerWalk(data, 5, -1, walk));
      const step = stepWalk(
        data,
        geometry,
        () => 0.99,
        2.5 * laneMoveSeconds(data, walk.run),
        steered,
      );
      expect(step.walk.road.control.motion).toEqual(stillInLane(0));
      expect(met(step)).toBe(1);
    }
  });

  // Each size's chance to dodge a plain hit, without and with the Whistle in the Pocket, at
  // the game's chances, which the test tuning pins to 0: a small dog's own chance, plus the
  // whistle's for the sizes it names.
  const { probability } = TUNING;
  const [whistle] = SHOP_GEAR.whistle.effects;
  const whistleSizes: readonly Size[] = whistle.sizes;
  const dodgeCases = (["large", "medium", "small"] as const).flatMap((size) =>
    ([null, "whistle"] as const).map((gear: GearId | null) => ({
      chance:
        (size === "small" ? probability.smallDodgeChance : 0) +
        (gear !== null && whistleSizes.includes(size) ? probability[whistle.chance] : 0),
      gear,
      size,
    })),
  );

  it.each(dodgeCases)(
    "dodges a hit on a $size dog with gear $gear at $chance",
    ({ chance, gear, size }) => {
      const dodging = { ...data, tuning: { ...tuning, probability } };
      const dog = keysOf(DOGS).find((id) => DOGS[id].size === size) ?? "kilo";
      const walk: Walk = {
        road: { ...startRoad(5), items: [atPack("newspaperBox")], nextItemId: 1 },
        run: newRun(dodging, 3, { dogs: [dog], gear, walker: "casey" }),
      };
      // Each draw just under the chance, and at it; a dog with no chance draws nothing.
      const stepAt = (draw: number) => {
        let draws = 0;
        const random = () => {
          draws += 1;
          return draw;
        };
        const stepped = stepWalk(dodging, geometry, random, 0.01, walk);
        return { draws, stepped };
      };
      const under = stepAt(Math.max(0, chance - 1e-9));
      const at = stepAt(chance);
      const dodged = chance > 0;
      expect(under.draws).toBe(dodged ? 1 : 0);
      expect(under.stepped.bumps.map((bump) => [bump.dodged, bump.change === null])).toEqual([
        [dodged, dodged],
      ]);
      expect(under.stepped.walk.run.bumpsByZone).toEqual(dodged ? [] : [1]);
      expect(under.stepped.walk.run.bumpsByKind).toEqual(dodged ? {} : { newspaperBox: 1 });
      expect(under.stepped.walk.road.hitStop === null).toBe(dodged);
      // Every dog's dodge counts toward the dodges tally, the Whistle's included.
      expect(under.stepped.walk.run.tallies.dodges ?? 0).toBe(dodged ? 1 : 0);
      expect(at.stepped.bumps.map((bump) => bump.dodged)).toEqual([false]);
    },
  );

  it("counts only a plain hit as a bump in the zone, not a card obstacle or a lucky find", () => {
    const walk = walkWith(["kilo"], [atPack("newspaperBox")]);
    const zoned = { ...walk, run: { ...walk.run, zoneIndex: 1 } };
    expect(step(zoned).walk.run.bumpsByZone).toEqual([0, 1]);
    expect(step(walkWith(["kilo"], [atPack("otherDog")])).walk.run.bumpsByZone).toEqual([]);
    expect(step(walkWith(["kilo"], [atPack("lostWallet")])).walk.run.bumpsByZone).toEqual([]);
  });

  it.each(["escapedCapybara"] as const)(
    "resolves %s as a regular heart bump without a card or contact effect",
    (obstacle) => {
      const dogs: PackDogs = ["kilo", "ginger"];
      const after = step(walkWith(dogs, [atPack(obstacle)]));
      const ordinary = step(walkWith(dogs, [atPack("newspaperBox")]));
      expect(after.cards).toEqual([]);
      expect(after.encounterHits).toEqual([]);
      expect(after.contacts).toEqual([]);
      expect(after.bumps.map(({ change, dodged, dog }) => ({ change, dodged, dog }))).toEqual(
        ordinary.bumps.map(({ change, dodged, dog }) => ({ change, dodged, dog })),
      );
      expect(heartsByDog(after.walk.run)).toEqual(heartsByDog(ordinary.walk.run));
      expect(after.walk.run.bumpsByKind).toEqual({ [obstacle]: 1 });
      expect(after.walk.run.debuffs).toEqual([]);
    },
  );

  // Every contact obstacle, such as a puddle, and the immunities Raincoats give.
  const CONTACTS = keysOf(ENCOUNTERS).filter((id) => ENCOUNTERS[id].resolution.kind === "contact");
  const COATED = UPGRADES.raincoats.effects.map(({ encounter }) => ({
    encounter,
    source: RAINCOATS,
  }));

  // Raincoats keep every contact obstacle's Muddy off; the Green bin spill's Wade through muddies the
  // pack anyway (chooseOption). Without them, the next test muddies the pack.
  it.each(CONTACTS)("keeps a %s's Muddy off with Raincoats", (encounter) => {
    const walk = walkWith(["kilo"], [atPack(encounter)]);
    const coated = { ...walk, run: { ...walk.run, immunities: COATED } };
    expect(step(coated).walk.run.debuffs).toEqual([]);
  });

  it.each(CONTACTS)(
    "muddies the whole pack on a %s, with no card or heart and a plain obstacle's stop",
    (encounter) => {
      const dogs: PackDogs = ["kilo", "ginger"];
      const walk = walkWith(dogs, [atPack(encounter)]);
      const after = step(walk);
      const { resolution } = ENCOUNTERS[encounter];
      const debuffs =
        resolution.kind === "contact"
          ? resolution.effects.flatMap((effect) =>
              effect.kind === "debuff" ? [effect.debuff] : [],
            )
          : [];
      expect(after.cards).toEqual([]);
      expect(after.encounterHits).toEqual([]);
      expect(after.contacts.map(({ source }) => source)).toEqual([
        { encounter, kind: "encounter" },
      ]);
      // The touching dog, as a plain obstacle in its place would land on.
      const newspaperBox = step(walkWith(dogs, [atPack("newspaperBox")]));
      expect(after.contacts.map(({ dog }) => dog)).toEqual(
        newspaperBox.bumps.map(({ dog }) => dog),
      );
      expect(after.walk.run.debuffs.map(({ debuff }) => debuff)).toEqual(debuffs);
      expect(heartsByDog(after.walk.run)).toEqual(heartsByDog(walk.run));
      expect(after.walk.road.hitStop?.seconds).toBe(read(tuning, "seconds", "minorHitStopSeconds"));
    },
  );

  // Every minor obstacle with contact, with the debuff it starts. It is met as a puddle is, its
  // debuff in place of Muddy.
  const MINOR_CONTACTS = keysOf(data.minorObstacles).flatMap((obstacle) => {
    const minor: MinorObstacle = data.minorObstacles[obstacle];
    return (minor.contact?.effects ?? []).flatMap((effect) =>
      effect.kind === "debuff" ? [{ debuff: effect.debuff, obstacle }] : [],
    );
  });

  describe.each(MINOR_CONTACTS)("a $obstacle", ({ debuff, obstacle }) => {
    const dogs: PackDogs = ["kilo", "ginger"];

    it(`starts ${debuff} on the touching dog's pack, with no heart and a plain obstacle's stop`, () => {
      const walk = walkWith(dogs, [atPack(obstacle)]);
      const after = step(walk);
      const newspaperBox = step(walkWith(dogs, [atPack("newspaperBox")]));
      expect(after.bumps).toEqual([]);
      expect(after.contacts.map(({ dog, source }) => ({ dog, source }))).toEqual(
        newspaperBox.bumps.map(({ dog }) => ({ dog, source: { kind: "minor", obstacle } })),
      );
      expect(after.walk.run.debuffs.map((active) => active.debuff)).toEqual([debuff]);
      expect(heartsByDog(after.walk.run)).toEqual(heartsByDog(walk.run));
      expect(after.walk.road.hitStop?.seconds).toBe(read(tuning, "seconds", "minorHitStopSeconds"));
      expect(after.walk.road.items).toEqual([]);
    });

    it(`starts ${debuff} through Raincoats`, () => {
      const walk = walkWith(dogs, [atPack(obstacle)]);
      const coated = { ...walk, run: { ...walk.run, immunities: COATED } };
      expect(step(coated).walk.run.debuffs.map((active) => active.debuff)).toEqual([debuff]);
    });

    it("counts toward bumps as a puddle does: none in the zone, and none toward a bump badge", () => {
      const counted = (kind: WalkItem["kind"]) => {
        const walk = walkWith(dogs, [atPack(kind)]);
        const { bumpsByKind, bumpsByZone } = step({ ...walk, run: { ...walk.run, zoneIndex: 1 } })
          .walk.run;
        return { bumpsByKind, bumpsByZone };
      };
      expect(counted(obstacle)).toEqual(counted("puddle"));
      expect(counted(obstacle)).toEqual({ bumpsByKind: {}, bumpsByZone: [] });
    });
  });

  describe("a hit that opens no card", () => {
    const raincoats = (walk: Walk): Walk => ({
      ...walk,
      run: { ...walk.run, immunities: [{ encounter: "puddle", source: RAINCOATS }] },
    });
    const scenery: [string, Walk][] = [
      ["a puddle Raincoats keep off", raincoats(walkWith(["kilo"], [atPack("puddle")]))],
    ];

    it("is harmless for scenery: removed, with no card, heart, grace or hit stop", () => {
      for (const [, walk] of scenery) {
        const after = step(walk);
        expect(after.cards).toEqual([]);
        expect(after.encounterHits).toEqual([]);
        expect(heartsByDog(after.walk.run)).toEqual(heartsByDog(walk.run));
        expect(after.walk.road.items).toEqual([]);
        expect(after.walk.road.hitStop).toBeNull();
        expect(after.walk.road.invulnerableSeconds).toBe(0);
        expect(after.walk.run.bumpsByZone).toEqual([]);
      }
    });

    it("opens no grace window, so an obstacle met with it is still hit", () => {
      const after = step(
        raincoats(walkWith(["kilo"], [atPack("puddle", 0), { ...atPack("otherDog", 2), y: 550 }])),
      );
      expect(after.encounterHits.map(({ encounter }) => encounter)).toEqual(["otherDog"]);
    });

    it("leaves a zone clean for Clean Paws, and a walk for Not a Scratch", () => {
      // Every other fact comes from the badges' goals; the bumps come from the walk.
      const badges = ["cleanPaws", "notAScratch"] as const;
      const awardData = { ...data, achievements: ACHIEVEMENTS, dogSlots: DOG_SLOTS };
      const goal = runFactsFor(awardData, badges);
      let walk = raincoats(walkWith(packOf(data, goal.packSize)));
      for (let zone = 0; zone < data.world.walkLength; zone++) {
        const met = step({ ...walk, road: { ...walk.road, items: [atPack("puddle")] } }).walk;
        walk = { ...met, run: finishZone(data, met.run).run };
      }
      const { bumpsByZone, firstZone } = runCountersOf(walk.run);
      const facts = { ...goal, bumpsByZone, firstZone, zonesFinished: data.world.walkLength };
      const judge = achievementJudge(awardData);
      const earned = newlyEarned(judge, ACHIEVEMENTS, "run", { run: facts }, []);
      expect(earned).toEqual(expect.arrayContaining([...badges]));
    });
  });

  it("in the grace window ignores obstacles and counts no bump, but collects pickups and opens lucky finds", () => {
    const items = [
      atPack("otherDog", 0),
      atPack("newspaperBox", 1),
      atPack("tip", 2),
      atPack("lostWallet", 3),
    ];
    const { bumps, cards, collected, encounterHits, instants, walk } = step(
      graced(walkWith(["kilo"], items)),
    );
    expect(instants.map(({ encounter }) => encounter)).toEqual(["lostWallet"]);
    expect(encounterHits).toEqual([]);
    expect(bumps).toEqual([]);
    expect(walk.run.bumpsByZone).toEqual([]);
    expect(collected.map(({ kind }) => kind)).toEqual(["tip"]);
    expect(cards).toEqual([]);
    expect(walk.road.items.map(({ kind }) => kind)).toEqual(["otherDog", "newspaperBox"]);
  });

  it("applies an instant lucky find at once, with no card", () => {
    const walk = walkWith(["kilo", "sequoia"], [atPack("lostWallet")]);
    const { cards, instants, walk: after } = step(walk);
    expect(cards).toEqual([]);
    expect(instants.map(({ encounter }) => encounter)).toEqual(["lostWallet"]);
    expect(instants[0]?.outcome.quips).toEqual([]);
    expect(after.run.money).toBe(walk.run.money + read(tuning, "money", "lostWalletJackpot"));
    expect(after.run.phase).toEqual({ kind: "walking" });
  });

  // A lucky find touches the pack's outline as a pickup does, so one reaching a pixel into the
  // outline's top is found, though it is above every dog's and the walker's rectangle.
  const LUCKY = keysOf(ENCOUNTERS).filter((kind) => ENCOUNTERS[kind].kind === "lucky");
  const { outline } = geometry.packParts;
  it("finds a pickup or lucky find only once it reaches into the pack's outline", () => {
    for (const { found, into, kind } of LUCKY.flatMap((kind) => [
      { found: true, into: 1, kind },
      { found: false, into: 0, kind },
    ])) {
      const parts = [geometry.packParts.walker, ...geometry.packParts.dogs];
      expect(Math.min(...parts.map(({ top }) => top))).toBeGreaterThan(outline.top + into);
      const height = geometry.itemHeights.lucky;
      const item = { ...atPack(kind), height, y: outline.top + into - height };
      const after = step(inLane(2, walkWith(["kilo", "sequoia"], [item])), 0);
      expect(after.walk.road.items.some(({ id }) => id === item.id)).toBe(!found);
    }
  });

  it("ends the zone at its length and goes no further", () => {
    const walk = walkWith(["kilo"]);
    const length = zoneLength(data);
    const nearEnd = { ...walk, run: { ...walk.run, zoneDistance: pixels(length - 1) } };
    const { walk: after, zoneEnded } = step(nearEnd, 1);
    expect(zoneEnded).toBe(true);
    expect(after.run.zoneDistance).toBe(length);
  });

  it("takes the zone's length over its speed at any speed, in 1/60 s steps", () => {
    for (const [speedFactor, seconds] of [
      [1, 30],
      [2, 15],
    ] as const) {
      const walk = walkWith(["kilo"]);
      let current: Walk = { ...walk, road: { ...walk.road, speedFactor } };
      let steps = 0;
      for (let ended = false; !ended; steps++) {
        const next = step(current, 1 / 60);
        current = next.walk;
        ended = next.zoneEnded;
      }
      expect(Math.abs(steps - seconds * 60)).toBeLessThanOrEqual(1);
    }
  });

  it("stands still while a card is open", () => {
    const walk = walkWith(["kilo"], [atPack("tip")]);
    const carded: Walk = {
      ...walk,
      run: {
        ...walk.run,
        phase: {
          kind: "card",
          source: { affected: ["kilo"], encounter: "thief", kind: "encounter" },
        },
      },
    };
    expect(step(carded).walk).toBe(carded);
  });
});

describe("stepWalk's modified values", () => {
  const withTuning = (overrides: (live: typeof tuning) => typeof tuning) => ({
    ...data,
    tuning: overrides(tuning),
  });
  const forgiving = withTuning((live) => ({
    ...live,
    hearts: { ...live.hearts, secondChanceForgiven: TUNING.hearts.secondChanceForgiven },
  }));
  const calming = withTuning((live) => ({
    ...live,
    multipliers: {
      ...live.multipliers,
      quickRecoveryDebuffFactor: TUNING.multipliers.quickRecoveryDebuffFactor,
    },
  }));
  const reaching = withTuning((live) => ({
    ...live,
    counts: { ...live.counts, longReachLanes: TUNING.counts.longReachLanes },
  }));
  const walkerWith = (perk: keyof typeof WALKER_PERKS): WalkerId => {
    const walker = keysOf(WALKERS).find((id) => WALKERS[id].perk === perk);
    if (walker === undefined) {
      throw new Error(`No walker has ${perk}`);
    }
    return walker;
  };
  // A lone kilo walking with walker, meeting item at the pack.
  const meeting = (walker: WalkerId, item: WalkItem, run: Partial<Walk["run"]> = {}): Walk => ({
    road: { ...startRoad(5), items: [item], nextItemId: 1 },
    run: { ...newRun(data, 3, { dogs: ["kilo"], gear: null, walker }), ...run },
  });
  const by = (amount: number, source: ModifierSource) => [
    { amount, kind: "modifier" as const, source },
  ];
  const kilo = { dog: "kilo", kind: "hearts" } as const;
  const stinky = { debuff: "stinky", kind: "debuff" } as const;
  const bump = read(tuning, "hearts", "bump");
  const tip = read(tuning, "money", "tip");
  const bonus = read(tuning, "money", "bigTipperTipBonus");
  const reach = read(reaching.tuning, "counts", "longReachLanes");
  const muddySeconds = read(tuning, "seconds", DEBUFFS.muddy.seconds);
  const calmedSeconds =
    muddySeconds * read(calming.tuning, "multipliers", "quickRecoveryDebuffFactor");
  const bigTipper = { kind: "upgrade", upgrade: "bigTipper" } as const;
  const debuffed = (debuff: "muddy" | "stinky") => ({
    debuffs: [{ debuff, secondsLeft: 20, untilZone: 0 }],
  });

  it.each([
    [
      "Second chance forgives a bump",
      forgiving,
      meeting(walkerWith("secondChance"), atPack("newspaperBox")),
      [
        {
          after: 0,
          before: -bump,
          by: [
            {
              amount: bump,
              forgives: true,
              kind: "modifier",
              source: { kind: "walker", walker: walkerWith("secondChance") },
            },
          ],
          subject: kilo,
        },
      ],
    ],
    [
      "Big tipper raises a tip",
      data,
      meeting("casey", atPack("tip"), {
        modifiers: [
          activeModifier(bigTipper, {
            by: "bigTipperTipBonus",
            operation: "add",
            stat: "tipValue",
          }),
        ],
      }),
      [{ after: tip + bonus, before: tip, by: by(bonus, bigTipper), subject: { kind: "money" } }],
    ],
    [
      "Stinky takes a tip's pay",
      data,
      meeting("casey", atPack("tip"), debuffed("stinky")),
      [{ after: 0, before: tip, by: by(-tip, stinky), subject: { kind: "money" } }],
    ],
    ...(["tip", "treat"] as const).map(
      (pickup) =>
        [
          `Long reach grabs a ${pickup} a lane over`,
          reaching,
          meeting(walkerWith("longReach"), atPack(pickup, 0, 3)),
          [
            {
              after: reach,
              before: 0,
              by: by(reach, { kind: "walker", walker: walkerWith("longReach") }),
              subject: { kind: "reach", pickup },
            },
          ],
        ] as const,
    ),
    [
      "Raincoats keep a puddle off",
      data,
      meeting("casey", atPack("puddle"), {
        immunities: [{ encounter: "puddle", source: RAINCOATS }],
      }),
      [
        {
          after: 0,
          before: 1,
          by: by(-1, RAINCOATS),
          subject: { encounter: "puddle", kind: "immune" },
        },
      ],
    ],
    [
      "Quick recovery shortens a puddle's Muddy",
      calming,
      meeting(walkerWith("quickRecovery"), atPack("puddle")),
      [
        {
          after: calmedSeconds,
          before: muddySeconds,
          by: by(calmedSeconds - muddySeconds, {
            kind: "walker",
            walker: walkerWith("quickRecovery"),
          }),
          subject: { debuff: "muddy", kind: "debuffSeconds" },
        },
      ],
    ],
    ["nothing changes a plain bump", data, meeting("casey", atPack("newspaperBox")), []],
  ] as const)("%s", (_, walkData, walk, expected) => {
    const { modified } = stepWalk(walkData, geometry, seededRandom(1), 0.01, walk);
    // Each at the step's one item, by its id: the step scrolls it.
    expect(modified.map(({ item, value }) => ({ id: item.id, value }))).toEqual(
      expected.map((value) => ({ id: walk.road.items[0]?.id, value })),
    );
  });

  // While Spotlight lasts, a plain bump costs its cash on top of its hearts: all the cash there is
  // when that is less, and none at $0. Second chance may forgive the heart, never the cash. Each
  // bump counts toward the bump badges, forgiven or not.
  const spotlightCash = read(tuning, "money", DEBUFFS.spotlight.bumpMoney);
  const plenty = cents(spotlightCash * 2);
  const short = cents(spotlightCash - 100);
  const lit = (money: number) => ({
    debuffs: [{ debuff: "spotlight", secondsLeft: 20, untilZone: 0 }] as const,
    money: cents(money),
  });
  const secondChance = walkerWith("secondChance");
  it.each([
    { cash: spotlightCash, forgiven: 0, hearts: bump, money: plenty, name: "its cash and a heart" },
    {
      cash: short,
      forgiven: 0,
      hearts: bump,
      money: short,
      name: "what cash there is and a heart",
    },
    { cash: 0, forgiven: 0, hearts: bump, money: 0, name: "a heart and no cash at $0" },
    {
      cash: spotlightCash,
      forgiven: bump,
      hearts: 0,
      money: plenty,
      name: "its cash, Second chance forgiving the heart",
      walker: secondChance,
    },
    {
      cash: 0,
      forgiven: bump,
      hearts: 0,
      money: 0,
      name: "nothing at $0, Second chance forgiving the heart",
      walker: secondChance,
    },
  ])("costs a Spotlight bump $name", ({ cash, forgiven, hearts, money, walker }) => {
    const walk = meeting(walker ?? "casey", atPack("newspaperBox"), lit(money));
    const walkData = walker === undefined ? data : forgiving;
    const after = stepWalk(walkData, geometry, seededRandom(1), 0.01, walk);
    const { run: next } = after.walk;
    expect(next.money).toBe(walk.run.money - cash);
    expect(heartsByDog(next).kilo).toBe((heartsByDog(walk.run).kilo ?? 0) - hearts);
    expect(next.heartsForgiven).toBe(forgiven);
    expect(next.bumpsByKind).toEqual({ newspaperBox: 1 });
    expect(after.bumps.map((landed) => (landed.cash === null ? 0 : -landed.cash.amount))).toEqual([
      cash,
    ]);
  });
});

describe("hit stop", () => {
  // A walk with a spawn due just ahead, so a moving road would bring it into view.
  const withSpawnAhead = (walk: Walk): Walk => ({
    ...walk,
    road: { ...walk.road, pending: [{ distance: 3, kind: "tip", lane: 0 }] },
  });

  it("holds the walk the hit stop's frames for each kind of hit", () => {
    for (const { bumpsByZone, dogs, frames, item, opens } of [
      {
        bumpsByZone: [],
        dogs: ["kilo"],
        frames: 60,
        item: "otherDog",
        name: "an obstacle encounter, then opens its card",
        opens: true,
      },
      {
        bumpsByZone: [1],
        dogs: ["kilo"],
        frames: 36,
        item: "newspaperBox",
        name: "a minor bump",
        opens: false,
      },
    ] satisfies readonly {
      bumpsByZone: number[];
      dogs: PackDogs;
      frames: number;
      item: WalkItem["kind"];
      name: string;
      opens: boolean;
    }[]) {
      const card = { affected: dogs, encounter: item, kind: "encounter" };
      const met = step(walkWith(dogs, [atPack(item)]), FRAME);
      expect(met.encounterHits).toEqual(opens ? [card] : []);
      expect(met.cards).toEqual([]);
      expect(met.walk.run.bumpsByZone).toEqual(bumpsByZone);
      let walk = met.walk;
      for (let frame = 1; frame < frames; frame++) {
        const held = step(walk, FRAME);
        expect(held.cards).toEqual([]);
        expect(held.walk.road.hitStop).not.toBeNull();
        walk = held.walk;
      }
      const released = step(walk, FRAME);
      expect(released.cards).toEqual(opens ? [card] : []);
      expect(released.walk.road.hitStop).toBeNull();
    }
  });

  it("stops for the longer hit when a minor bump and an encounter meet on one step", () => {
    // With no grace window, both obstacles touching the pack are hit.
    const graceless = {
      ...data,
      tuning: { ...tuning, seconds: { ...tuning.seconds, collisionGrace: 0 } },
    };
    const both = walkWith(["kilo"], [atPack("newspaperBox"), atPack("otherDog", 1)]);
    const hit = stepWalk(graceless, geometry, seededRandom(1), FRAME, both);
    expect(hit.encounterHits).toHaveLength(1);
    expect(hit.bumps).toHaveLength(1);
    expect(hit.walk.road.hitStop?.seconds).toBe(1);
  });

  it("never stops for a lucky find without a hit label", () => {
    expect(step(walkWith(["kilo"], [atPack("lostWallet")])).walk.road.hitStop).toBeNull();
    expect(step(walkWith(["kilo"], [atPack("friendlyNeighbour")])).walk.road.hitStop).toBeNull();
  });

  it("advances neither distance, the spawn plan, the road nor the pack during the stop", () => {
    const hit = step(
      withSpawnAhead(walkWith(["kilo"], [atPack("newspaperBox"), atPack("tip", 1, 0)])),
    );
    let walk = hit.walk;
    while (walk.road.hitStop !== null) {
      const held = step(walk, FRAME).walk;
      expect(held.run).toBe(hit.walk.run);
      expect(held.road).toEqual({ ...hit.walk.road, hitStop: held.road.hitStop });
      walk = held;
    }
    expect(walk.run.zoneDistance).toBe(hit.walk.run.zoneDistance);
    expect(walk.road.pending).toHaveLength(1);
    expect(step(walk, FRAME).walk.run.zoneDistance).toBeGreaterThan(walk.run.zoneDistance);
  });

  it("keeps the grace window and the steering for after the stop", () => {
    const hit = step(walkWith(["kilo"], [atPack("newspaperBox")]), FRAME);
    const { control, invulnerableSeconds } = hit.walk.road;
    const after = step(hit.walk, FRAME).walk.road;
    expect(after.invulnerableSeconds).toBe(invulnerableSeconds);
    expect(after.control).toBe(control);
  });

  it("drops steering during the stop rather than queuing it", () => {
    const hit = step(walkWith(["kilo"], [atPack("newspaperBox")]), FRAME).walk;
    const steered = steerWalk(data, 5, 1, hit);
    expect(steered).toBe(hit);
    let walk = steered;
    while (walk.road.hitStop !== null) {
      walk = step(walk, FRAME).walk;
    }
    expect(walk.road.control.target).toBe(2);
    expect(step(walk, 1).walk.road.control.motion).toEqual(stillInLane(2));
  });

  it("holds a zone end met on the hit's step until the stop ends", () => {
    const walk = walkWith(["kilo"], [atPack("otherDog")]);
    const length = zoneLength(data);
    const nearEnd = { ...walk, run: { ...walk.run, zoneDistance: pixels(length - 1) } };
    const hit = step(nearEnd, FRAME);
    expect(hit.zoneEnded).toBe(false);
    let released = step(hit.walk, FRAME);
    while (released.walk.road.hitStop !== null) {
      expect(released.zoneEnded).toBe(false);
      released = step(released.walk, FRAME);
    }
    expect(released.zoneEnded).toBe(true);
    expect(released.cards).toHaveLength(1);
  });

  it("replays a run with hit stops exactly from its input log", () => {
    const setup = { dev: true, invincible: false, seed: 5, speed: 1, zone: 1 };
    const start = planZoneForSeed(data, geometry, 5, walkWith(["kilo", "ginger"]));
    const steps = 60 * 30;
    // As RunScene steps: the moves due now, each logged at the run time it is applied, then the
    // walk. A move every 13 frames, alternating sides, runs into obstacles.
    const play = (movesAt: (frame: number, timeMs: number) => LaneDirection[]) => {
      const rolls = seededRandom(9);
      let log = startInputLog(setup);
      let walk = start;
      let stops = 0;
      let movesInStops = 0;
      const cards: unknown[] = [];
      for (let frame = 0; frame < steps; frame++) {
        const timeMs = frame * FRAME * 1000;
        for (const direction of movesAt(frame, timeMs)) {
          movesInStops += walk.road.hitStop === null ? 0 : 1;
          walk = steerWalk(data, 5, direction, walk);
          log = recordInput({ direction, kind: "lane", timeMs }, log);
        }
        const stepped = stepWalk(data, geometry, rolls, FRAME, walk);
        stops += walk.road.hitStop === null && stepped.walk.road.hitStop !== null ? 1 : 0;
        cards.push(...stepped.cards);
        walk = stepped.walk;
      }
      return { cards, log, movesInStops, stops, walk };
    };
    const recorded = play((frame) =>
      frame % 13 === 0 ? [Math.floor(frame / 13) % 4 < 2 ? -1 : 1] : [],
    );
    expect(recorded.stops).toBeGreaterThan(0);
    expect(recorded.movesInStops).toBeGreaterThan(0);

    const events = [...replayInputs(recorded.log)];
    let next = 0;
    const replayed = play((_, timeMs) => {
      const due: LaneDirection[] = [];
      for (let event = events[next]; event?.kind === "lane" && event.timeMs <= timeMs;) {
        due.push(event.direction);
        next += 1;
        event = events[next];
      }
      return due;
    });
    expect(replayed.walk).toEqual(recorded.walk);
    expect(replayed.cards).toEqual(recorded.cards);
  });

  it("replays lane moves, card choices and heading home to the same final state", () => {
    const setup = { dev: true, invincible: false, seed: 1, speed: 1, zone: 1 };
    const start = planZoneForSeed(data, geometry, 1, walkWith(["kilo", "ginger"]));
    const homeFrame = 60 * 25;
    // As RunScene steps: the inputs due now, each logged at the run time it is applied, then
    // the walk, then each card it opened, chosen and logged at the run time after the step.
    // Heading home applies before a step, at the run time the pause menu was opened.
    const play = (inputs: {
      choose: (view: CardView) => CardChoice;
      due: (frame: number, timeMs: number) => StepInput[];
    }) => {
      const rolls = seededRandom(9);
      let log = startInputLog(setup);
      let walk: Walk = start;
      let cardsChosen = 0;
      for (let frame = 0; frame <= homeFrame && walk.run.phase.kind === "walking"; frame++) {
        const timeMs = frame * FRAME * 1000;
        for (const input of inputs.due(frame, timeMs)) {
          walk =
            input.kind === "lane"
              ? steerWalk(data, 5, input.direction, walk)
              : { ...walk, run: headHome(walk.run) };
          log = recordInput(input, log);
        }
        if (walk.run.phase.kind !== "walking") {
          break;
        }
        const stepped = stepWalk(data, geometry, rolls, FRAME, walk);
        walk = stepped.walk;
        for (const source of stepped.cards) {
          const run = openCard(source, walk.run);
          const view = cardFor(data, run, source);
          const choice = inputs.choose(view);
          walk = { ...walk, run: chooseOption(data, run, view, choice).state };
          log = recordInput({ choice, kind: "card", timeMs: (frame + 1) * FRAME * 1000 }, log);
          cardsChosen += 1;
        }
      }
      return { cardsChosen, log, walk };
    };
    const recorded = play({
      // The last option the run can pay for.
      choose: (view) => {
        const enabled = view.options.filter((option) => option.availability.enabled);
        return itemAt(enabled, enabled.length - 1).index;
      },
      due: (frame, timeMs) => {
        const inputs: StepInput[] = [];
        if (frame % 13 === 0) {
          inputs.push({ direction: Math.floor(frame / 13) % 4 < 2 ? -1 : 1, kind: "lane", timeMs });
        }
        if (frame === homeFrame) {
          inputs.push({ kind: "home", timeMs });
        }
        return inputs;
      },
    });
    expect(recorded.cardsChosen).toBeGreaterThan(0);
    expect(recorded.walk.run.phase).toEqual({ kind: "ended", reason: "wentHome" });

    const events = [...replayInputs(recorded.log)];
    let next = 0;
    const replayed = play({
      choose: () => {
        const event = events[next];
        next += 1;
        if (event?.kind !== "card") {
          throw new Error(`Expected a card choice at event ${next - 1}`);
        }
        return event.choice;
      },
      due: (_, timeMs) => {
        const taken = takeDueInputs(events, next, timeMs);
        next = taken.next;
        return taken.due;
      },
    });
    expect(replayed.walk).toEqual(recorded.walk);
    expect(replayed.log).toEqual(recorded.log);
  });
});

describe("walkScrollSpeed", () => {
  it("walks every walker on the same road at the same speed", () => {
    const speeds = keysOf(WALKERS).map((walker) => walkScrollSpeed(REAL, realRun(REAL, walker)));
    expect(new Set(speeds).size).toBe(1);
  });
});

describe("finishZone", () => {
  const pay = read(tuning, "money", "payPerDog");

  it("banks every walking dog's pay and moves on to the next zone", () => {
    const { run } = walkWith(["kilo", "ginger"]);
    const { fees, run: next } = finishZone(data, { ...run, zoneDistance: zoneLength(data) });
    expect(next.money).toBe(run.money + 2 * pay);
    expect(fees.map(({ amount, dog }) => ({ amount, dog }))).toEqual([
      { amount: pay, dog: "kilo" },
      { amount: pay, dog: "ginger" },
    ]);
    expect(next.zoneIndex).toBe(1);
    expect(next.zoneDistance).toBe(0);
    expect(next.phase).toEqual({ kind: "walking" });
  });

  it("starts the next zone with Hall pass's Skip and Second chance back and no cards counted", () => {
    const { run } = walkWith(["kilo"]);
    const skipPass = { gear: "hallPass", kind: "gear" } as const;
    const used = { ...run, cardsThisZone: 2, heartsForgiven: 1, skipPass, skipUsed: true };
    expect(finishZone(data, used).run).toMatchObject({
      cardsThisZone: 0,
      heartsForgiven: 0,
      skipPass,
      skipUsed: false,
    });
  });

  it("ends the zone's effects, keeping run-long ones", () => {
    const { run } = walkWith(["kilo"]);
    const withEffects = {
      ...run,
      debuffs: [{ debuff: "stinky" as const, secondsLeft: 20, untilZone: 0 }],
      immunities: [
        { encounter: "puddle" as const, source: RAINCOATS },
        { encounter: "thief" as const, source: RAINCOATS, untilZone: 0 },
      ],
    };
    const { run: next } = finishZone(data, withEffects);
    expect(next.debuffs).toEqual([]);
    expect(next.immunities).toEqual([{ encounter: "puddle", source: RAINCOATS }]);
  });

  it("ends the run, finished, after the last zone, banking its pay and the Walk bonus", () => {
    const { run } = walkWith(["kilo", "ginger"]);
    const end = finishZone(data, { ...run, zoneIndex: WORLD.walkLength - 1 });
    const bonus = read(tuning, "money", "walkBonus");
    expect(end.run.phase).toEqual({ kind: "ended", reason: "finished" });
    expect(end.run.money).toBe(run.money + 2 * pay + bonus);
    expect(end.fees.map(({ causes }) => causes[0]?.kind)).toEqual(["pay", "pay", "bonus"]);
  });

  it("pays no Walk bonus once an owner has fired you", () => {
    const { run } = walkWith(["kilo", "ginger"]);
    const fired = {
      ...run,
      pack: mapPack(
        (slot) =>
          slot.dog === "ginger" ? { dog: slot.dog, status: "fired" as const, zoneIndex: 0 } : slot,
        run.pack,
      ),
      zoneIndex: WORLD.walkLength - 1,
    };
    const end = finishZone(data, fired);
    expect(end.run.money).toBe(run.money + pay);
    expect(end.fees.map(({ causes }) => causes[0]?.kind)).toEqual(["pay"]);
  });
});

describe("headHome", () => {
  it("keeps the money banked and pays nothing for the current zone", () => {
    const { run } = walkWith(["kilo", "ginger"]);
    const banked = finishZone(data, run).run;
    const home = headHome(banked);
    expect(home.money).toBe(banked.money);
    expect(home.phase).toEqual({ kind: "ended", reason: "wentHome" });
  });
});

describe("obstacleWeights", () => {
  it("weighs every obstacle encounter, and no lucky one", () => {
    const weights = Object.fromEntries(
      keysOf(TEST_WORLD.zones[0].weights.obstacles).map((id) => [id, 1]),
    ) as Zone["weights"]["obstacles"];
    const world: World = {
      ...TEST_WORLD,
      zones: [fixedEncounterZone(TEST_WORLD.zones[0], weights), ...TEST_WORLD.zones.slice(1)],
    };
    const ids = obstacleWeights({ ...data, world }, walkWith(["lady"]).run).map(
      ([id]) => id as string,
    );
    const obstacles = Object.entries(ENCOUNTERS)
      .filter(([, encounter]) => encounter.kind === "obstacle")
      .map(([id]) => id);
    expect(ids.sort()).toEqual(obstacles.sort());
  });
});
