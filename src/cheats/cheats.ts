// The cheats, free of Phaser and the DOM: the next walk's choices and the Start screen's grants, as
// pure changes. What they change is saved like normal play.
import { keysOf } from "@andornaut/game-kit/runtime/records";

import type { ZoneId } from "../data/ids.ts";
import type { GameData } from "../data/index.ts";
import { firstZoneId, type RouteData } from "../rules/index.ts";
import { MAX_RUN_DOGS, type SaveDocument } from "../save/index.ts";
import type { RunState } from "../state/index.ts";
import { addCents, type Cents, cents } from "../units.ts";
import type { RunSetup } from "./runSetup.ts";

// sessionStorage: an input log, as encodeInputLog writes it, for the next run to play back.
// The run that reads it should remove it, so a reload plays normally.
export const DEV_REPLAY_KEY = "archies-dog-walks.dev-replay";
// sessionStorage: the last finished run's input log, as encodeInputLog writes it. RunScene
// writes it at run end.
export const DEV_LAST_LOG_KEY = "archies-dog-walks.dev-last-log";

// What a walk plays by: invincible owners lose no hearts.
export interface WalkCheats {
  readonly invincible: boolean;
}

export const WALK_CHEATS_OFF: WalkCheats = { invincible: false };

// The run as the cheats leave it: invincible owners lose no hearts. A run already set as the
// cheats say is returned as it is.
export function withCheats(cheats: WalkCheats, run: RunState): RunState {
  const { invincible } = cheats;
  return (run.invincible ?? false) === invincible ? run : { ...run, invincible };
}

// The next walk's choices: the cheats it plays by and the neighbourhood it starts in (null for
// the first).
export interface NextWalk extends WalkCheats {
  readonly start: ZoneId | null;
}

export const NEXT_WALK_OFF: NextWalk = { ...WALK_CHEATS_OFF, start: null };

// The neighbourhoods a walk can start in: the first, then the rest in world order.
export function startZones(data: RouteData): ZoneId[] {
  const first = firstZoneId(data);
  return [first, ...data.world.zones.map(({ id }) => id as ZoneId).filter((id) => id !== first)];
}

// The setup the next walk starts from, on seed: Invincible owners and its start. The first
// neighbourhood is walked first; any other second, after the first, as if picked at the first
// fork.
export function nextWalkSetup(data: RouteData, next: NextWalk, seed: number): RunSetup {
  const first = firstZoneId(data);
  return {
    invincible: next.invincible,
    seed,
    ...(next.start === null || next.start === first
      ? { zone: 1 }
      : { route: [first, next.start], zone: 2 }),
  };
}

// What the Start screen's grants add: the bank's amounts, in the modal's order.
export const BANK_GRANTS: readonly Cents[] = [cents(10_000), cents(100_000), cents(1_000_000)];

export type OwnGrant = "all" | "dogSlots" | "dogs" | "gear" | "walkers";

type GrantData = Pick<GameData, "dogSlots" | "dogs" | "shopGear" | "walkers">;

export function addToBank(amount: Cents, save: SaveDocument): SaveDocument {
  return { ...save, bankCents: addCents(save.bankCents, amount) };
}

// What is already owned, in its order, then the rest of ids.
function withAll<Id extends string>(all: readonly Id[], owned: readonly Id[]): Id[] {
  return [...owned, ...all.filter((id) => !owned.includes(id))];
}

// Every walker, dog, dog slot or gear item a walk can use, or all four.
export function grantOwned(data: GrantData, grant: OwnGrant, save: SaveDocument): SaveDocument {
  const { owned } = save;
  const all = grant === "all";
  return {
    ...save,
    owned: {
      dogSlots:
        all || grant === "dogSlots"
          ? data.dogSlots.slice(0, MAX_RUN_DOGS).map((_, i) => i + 1)
          : owned.dogSlots,
      dogs: all || grant === "dogs" ? withAll(keysOf(data.dogs), owned.dogs) : owned.dogs,
      gear: all || grant === "gear" ? withAll(keysOf(data.shopGear), owned.gear) : owned.gear,
      walkers:
        all || grant === "walkers" ? withAll(keysOf(data.walkers), owned.walkers) : owned.walkers,
    },
  };
}
