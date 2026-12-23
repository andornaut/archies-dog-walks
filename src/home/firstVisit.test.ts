import { describe, expect, it } from "vitest";

import { gameData } from "../data/index.ts";
import type { DogId } from "../data/types.ts";
import { newPlayerSave } from "../testing/saves.ts";
import { homeSections } from "./sections.ts";

describe("a first visit", () => {
  it("completes the walker section from the saved walker, and the dogs section with a dog", () => {
    for (const row of [
      { dogs: [], ready: false },
      { dogs: newPlayerSave.owned.dogs.slice(0, 1), ready: true },
    ] as const) {
      const sections = homeSections(gameData, newPlayerSave.owned, {
        loadout: { dogs: row.dogs as readonly DogId[], gear: null },
        walker: newPlayerSave.walker,
      });
      expect(sections.walker.state).toBe("complete");
      expect(sections.dogs.state === "complete").toBe(row.ready);
    }
  });
});
