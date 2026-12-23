// A walk's starting conditions: what the Start screen and the Cheats page set for it, and what an
// input log records so its replay starts the same walk. The known ids and limits come in as
// parameters, so this module needs no game data.
import * as v from "valibot";

export interface RunSetupLimits<
  DogId extends string,
  GearId extends string,
  WalkerId extends string = string,
> {
  readonly dogIds: readonly DogId[];
  readonly gearIds: readonly GearId[];
  readonly maxPackSize: number;
  readonly walkerIds: readonly WalkerId[];
  // The zones a walk visits.
  readonly zoneCount: number;
  readonly zoneIds: readonly string[];
}

// Optional fields replace the Start screen's pick: absent means the walk uses it. gear null means
// the walk has no gear.
export interface RunSetup<
  DogId extends string = string,
  GearId extends string = string,
  WalkerId extends string = string,
> {
  readonly gear?: GearId | null;
  // Invincible owners: bumps and cards cost no hearts.
  readonly invincible: boolean;
  readonly pack?: readonly DogId[];
  // The zones walked from the first up to the starting zone, by id; at least zone of them.
  // Without it, a later start walked the pre-fork route.
  readonly route?: readonly string[];
  readonly seed: number;
  readonly walker?: WalkerId;
  // 1-based.
  readonly zone: number;
}

// seededRandom reads its seed as an unsigned 32-bit integer, so any other number would be
// silently changed and the reported seed would not be the one used.
export const MAX_SEED = 0xffffffff;

function different(ids: string[]): boolean {
  return new Set(ids).size === ids.length;
}

// A stored setup, held to the limits: unknown keys and ids, a repeated dog or zone, an oversize
// pack, a seed or zone out of range and a route shorter than its zone all fail.
export function runSetupSchema<DogId extends string, GearId extends string>(
  limits: RunSetupLimits<DogId, GearId>,
): v.GenericSchema<unknown, RunSetup<DogId, GearId>> {
  const known: RunSetupLimits<string, string> = limits;
  const schema: v.GenericSchema<unknown, RunSetup> = v.pipe(
    v.strictObject({
      gear: v.exactOptional(v.nullable(v.picklist(known.gearIds))),
      invincible: v.boolean(),
      pack: v.exactOptional(
        v.pipe(
          v.array(v.picklist(known.dogIds)),
          v.minLength(1),
          v.maxLength(known.maxPackSize),
          v.check(different, "Expected different dog ids"),
        ),
      ),
      route: v.exactOptional(
        v.pipe(
          v.array(v.picklist(known.zoneIds)),
          v.maxLength(known.zoneCount),
          v.check(different, "Expected different zone ids"),
        ),
      ),
      seed: v.pipe(v.number(), v.safeInteger(), v.minValue(0), v.maxValue(MAX_SEED)),
      walker: v.exactOptional(v.picklist(known.walkerIds)),
      zone: v.pipe(v.number(), v.safeInteger(), v.minValue(1), v.maxValue(known.zoneCount)),
    }),
    v.check(
      ({ route, zone }) => route === undefined || route.length >= zone,
      "Expected a route at least as long as its zone",
    ),
  );
  // The schema holds every id to the limits' own.
  return schema as v.GenericSchema<unknown, RunSetup<DogId, GearId>>;
}
