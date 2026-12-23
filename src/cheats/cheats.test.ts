import { keysOf } from "@andornaut/game-kit/runtime/records";
import { describe, expect, it } from "vitest";

import { gameData } from "../data/index.ts";
import type { ZoneId } from "../data/types.ts";
import { firstZoneId } from "../rules/route.ts";
import { MAX_RUN_DOGS } from "../save/schema.ts";
import { testState } from "../testing/runState.ts";
import { newPlayerSave } from "../testing/saves.ts";
import { cents } from "../units.ts";
import {
  addToBank,
  grantOwned,
  NEXT_WALK_OFF,
  nextWalkSetup,
  type OwnGrant,
  startZones,
  WALK_CHEATS_OFF,
  withCheats,
} from "./cheats.ts";
import type { RunSetup } from "./runSetup.ts";

const BASE: RunSetup = { invincible: false, seed: 7, zone: 1 };
const FIRST = firstZoneId(gameData);
const LATER = startZones(gameData)[1] as ZoneId;

describe("nextWalkSetup", () => {
  it.each<[string, Partial<typeof NEXT_WALK_OFF>, RunSetup]>([
    ["starts in the first neighbourhood with nothing chosen", {}, BASE],
    ["starts in the first neighbourhood when it is chosen", { start: FIRST }, BASE],
    [
      "walks the first neighbourhood before a later one",
      { start: LATER },
      { ...BASE, route: [FIRST, LATER], zone: 2 },
    ],
    ["makes owners invincible", { invincible: true }, { ...BASE, invincible: true }],
  ])("%s", (_, next, setup) => {
    expect(nextWalkSetup(gameData, { ...NEXT_WALK_OFF, ...next }, BASE.seed)).toEqual(setup);
  });

  it("offers every neighbourhood as a start", () => {
    expect(startZones(gameData)).toHaveLength(gameData.world.zones.length);
  });
});

describe("the walk's cheats", () => {
  it("make owners invincible", () => {
    const run = testState({ archie: 3 });
    expect(withCheats(WALK_CHEATS_OFF, run)).toBe(run);
    expect(withCheats({ invincible: true }, run).invincible).toBe(true);
  });
});

describe("the Start screen's grants", () => {
  it("add to the bank on every press", () => {
    const twice = addToBank(cents(500), addToBank(cents(500), newPlayerSave));
    expect(twice.bankCents).toBe(newPlayerSave.bankCents + 1000);
  });

  it.each<[OwnGrant, readonly (keyof typeof newPlayerSave.owned)[]]>([
    ["walkers", ["walkers"]],
    ["dogs", ["dogs"]],
    ["dogSlots", ["dogSlots"]],
    ["gear", ["gear"]],
    ["all", ["dogSlots", "dogs", "gear", "walkers"]],
  ])("own every %s and nothing else", (grant, granted) => {
    const { owned } = grantOwned(gameData, grant, newPlayerSave);
    const every = {
      dogSlots: gameData.dogSlots.slice(0, MAX_RUN_DOGS).map((_, i) => i + 1),
      dogs: keysOf(gameData.dogs),
      gear: keysOf(gameData.shopGear),
      walkers: keysOf(gameData.walkers),
    };
    for (const key of keysOf(every)) {
      const expected = granted.includes(key) ? every[key] : newPlayerSave.owned[key];
      expect([...owned[key]].sort()).toEqual([...expected].sort());
    }
  });
});
