import { storageFixture } from "@andornaut/game-kit/test/storageFixture";
import { describe, expect, it } from "vitest";

import { newPlayerSave, testContext } from "../testing/saves.ts";
import { gameSaveStore } from "./storage.ts";

describe("gameSaveStore", () => {
  // The stored key names are written out: a renamed key would orphan every player's save.
  it("keeps a save it cannot read under the backup key and starts fresh", async () => {
    const unreadable = '{"version":1,"bankCents":500}';
    const entries = new Map([["archies-dog-walks.save", unreadable]]);
    const load = await gameSaveStore(testContext, storageFixture({}, entries)).load();
    expect(load).toMatchObject({ save: newPlayerSave, status: "corrupt" });
    expect(Object.fromEntries(entries)).toEqual({
      "archies-dog-walks.save": unreadable,
      "archies-dog-walks.save-backup": unreadable,
    });
  });
});
