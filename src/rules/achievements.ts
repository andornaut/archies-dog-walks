import { resolveThreshold } from "@andornaut/game-kit/runtime/achievements";

import type { DebuffId, EncounterId, MinorObstacleId } from "../data/ids.ts";
import type {
  Achievement,
  AchievementCondition,
  GameData,
  OptionPicks,
  TallyId,
} from "../data/index.ts";
import type { RunState } from "../state/index.ts";
import type { Cents } from "../units.ts";
import { walkLength } from "./route.ts";

export type AchievementData = Pick<
  GameData,
  "achievements" | "debuffs" | "dogs" | "encounters" | "shopGear" | "walkers" | "world"
>;

// The counters a run keeps for its achievements, copied out of the run state for the save.
// A cheat start's zone is the run's first: zones before firstZone were never walked, so they are
// neither finished nor clean.
// startCents is the money the run began with, which a money goal leaves out. bumpsByKind,
// optionPicks and tallies are this run's share of the lifetime ones.
export interface RunCounters {
  bumpsByKind: Partial<Record<MinorObstacleId, number>>;
  bumpsByZone: number[];
  debuffsGot: Partial<Record<DebuffId, number>>;
  firstZone: number;
  optionPicks: OptionPicks;
  startCents: Cents;
  tallies: Partial<Record<TallyId, number>>;
}

// What the run conditions judge: the run's counters, what it banked (starting money
// included), how many dogs set out and got home unfired, how many walking owners ended it on
// their last heart, and how many zones it finished.
export interface RunFacts extends RunCounters {
  readonly dogsHome: number;
  readonly earnedCents: Cents;
  readonly lastHeartOwners: number;
  readonly packSize: number;
  readonly zonesFinished: number;
}

export function runCountersOf(
  run: Pick<
    RunState,
    | "bumpsByKind"
    | "bumpsByZone"
    | "debuffsGot"
    | "firstZone"
    | "optionPicks"
    | "startMoney"
    | "tallies"
  >,
): RunCounters {
  const { bumpsByKind, bumpsByZone, debuffsGot, firstZone, optionPicks, startMoney, tallies } = run;
  return {
    bumpsByKind: { ...bumpsByKind },
    bumpsByZone: [...bumpsByZone],
    debuffsGot: { ...debuffsGot },
    firstZone,
    optionPicks: { ...optionPicks },
    startCents: startMoney,
    tallies: { ...tallies },
  };
}

// How many walking owners are on their last heart.
export function lastHeartOwnersOf(run: Pick<RunState, "pack">): number {
  return run.pack.filter((slot) => slot.status === "walking" && slot.hearts === 1).length;
}

// Whether achievement is a money goal, one walk's or every walk's, which is checked only when
// the walk is banked.
export function isMoneyGoal(achievement: Pick<Achievement, "conditions">): boolean {
  return achievement.conditions.some(isMoneyCondition);
}

// Whether condition counts dollars earned, in one walk or every walk.
export function isMoneyCondition(condition: AchievementCondition): boolean {
  return condition.kind === "earnings" || condition.kind === "lifetimeEarnings";
}

// A plain hit landed in the current zone; a dodge or a card obstacle does not count.
export function countBump(state: RunState): RunState {
  const bumpsByZone = [...state.bumpsByZone];
  while (bumpsByZone.length <= state.zoneIndex) {
    bumpsByZone.push(0);
  }
  bumpsByZone[state.zoneIndex] = (bumpsByZone[state.zoneIndex] ?? 0) + 1;
  return { ...state, bumpsByZone };
}

// A plain hit by an obstacle of kind that landed, forgiven or not, counted in the run until it
// is banked. A dodged hit never lands.
export function countLandedBump(kind: MinorObstacleId, state: RunState): RunState {
  return {
    ...state,
    bumpsByKind: { ...state.bumpsByKind, [kind]: (state.bumpsByKind[kind] ?? 0) + 1 },
  };
}

// One more toward a lifetime tally, counted in the run until it is banked.
export function countTally(tally: TallyId, state: RunState): RunState {
  return { ...state, tallies: { ...state.tallies, [tally]: (state.tallies[tally] ?? 0) + 1 } };
}

// How many times picks counts the option with id option on encounter's card.
export function picksOf(picks: OptionPicks, encounter: EncounterId, option: string): number {
  return picks[encounter]?.[option] ?? 0;
}

// One more pick of the option with id option on encounter's card, counted in the run until it
// is banked.
export function countOptionPick(encounter: EncounterId, option: string, state: RunState): RunState {
  const picks = state.optionPicks[encounter] ?? {};
  return {
    ...state,
    optionPicks: {
      ...state.optionPicks,
      [encounter]: { ...picks, [option]: picksOf(state.optionPicks, encounter, option) + 1 },
    },
  };
}

// The condition kinds whose count may be "all", each of which counts toward a whole.
type ThresholdCondition = AllCount<AchievementCondition>;
type AllCount<C> = C extends { readonly count: infer N } ? ("all" extends N ? C : never) : never;

// The whole an "all" threshold of each kind counts: the zones of a walk, every dog (or its
// owner), gear item, walker or zone of the city.
export function thresholdWholes(data: AchievementData): Record<ThresholdCondition["kind"], number> {
  const zones = walkLength(data);
  const dogs = Object.keys(data.dogs).length;
  const walkers = Object.keys(data.walkers).length;
  return {
    cleanZones: zones,
    dogsFinishedWith: dogs,
    dogsOwned: dogs,
    firedByOwners: dogs,
    gearOwned: Object.keys(data.shopGear).length,
    walkersFinishedWith: walkers,
    walkersUnlocked: walkers,
    zonesEverFinished: data.world.zones.length,
    zonesFinished: zones,
  };
}

// What condition needs: its dollars, pack size or count, "all" resolved to its whole; null for
// a condition with no number.
export function conditionTarget(
  data: AchievementData,
  condition: AchievementCondition,
): number | null {
  switch (condition.kind) {
    case "earnings":
    case "lifetimeEarnings":
      return condition.dollars;
    case "finishOnLastHeart":
      return null;
    case "fullPackBonus":
      return condition.packSize;
    case "cleanZones":
    case "dogsFinishedWith":
    case "dogsOwned":
    case "firedByOwners":
    case "gearOwned":
    case "walkersFinishedWith":
    case "walkersUnlocked":
    case "zonesEverFinished":
    case "zonesFinished":
      return resolveThreshold(thresholdWholes(data)[condition.kind], condition.count);
    default:
      return condition.count;
  }
}

// A badge's name with its tier, as a celebration and the message strip name it.
export function achievementLabel(
  data: Pick<GameData, "menuText">,
  achievement: Pick<Achievement, "name" | "tier">,
): string {
  return `${achievement.name} (${data.menuText.stats.badgeDifficulty[achievement.tier]})`;
}
