import { describe, expect, it } from "vitest";

import { DOGS } from "../data/dogs.ts";
import { MENU_TEXT } from "../data/menuText.ts";
import { newPlayerSave, veteranSave } from "../testing/saves.ts";
import { dogRows, dogSummary, walkSummaries } from "./statsView.ts";

const data = { dogs: DOGS, menuText: MENU_TEXT };

describe("dogRows", () => {
  it("lists every owned or walked dog in roster order, zeros for unwalked ones", () => {
    const save = veteranSave();
    const rows = dogRows(data, save.owned, save.stats);
    expect(rows.map((row) => row.dog)).toEqual(
      Object.keys(DOGS).filter((dog) => save.owned.dogs.includes(dog as never)),
    );
    expect(rows.find((row) => row.dog === "kilo")).toMatchObject({
      timesFired: 1,
      walks: 5,
      zonesFinished: 12,
    });
    expect(rows.find((row) => row.dog === "ginger")).toMatchObject({ walks: 0 });
    const unowned = dogRows(data, { dogs: [] }, save.stats);
    expect(unowned.map((row) => row.dog).sort()).toEqual(["kilo", "lady"]);
  });
});

describe("compact summaries", () => {
  it.each([0, 1, 7])("uses singular only for exactly one in dog counts (%i)", (count) => {
    expect(dogSummary(data, { timesFired: count, walks: count, zonesFinished: count })).toEqual([
      count + (count === 1 ? " walk" : " walks"),
      count + (count === 1 ? " neighbourhood" : " neighbourhoods"),
      `${count} fired`,
    ]);
  });

  it("retains all six groups, every best-walk dog, firing attribution, and zero outcomes", () => {
    const groups = walkSummaries(data, veteranSave().stats);
    expect(groups).toHaveLength(6);
    const text = groups.flatMap(({ clauses }) => clauses).join(" ");
    for (const value of [
      "5 walks started",
      "7 dogs walked",
      "$280",
      "$90",
      "4",
      DOGS.kilo.name,
      DOGS.penny.name,
      DOGS.kilo.owner.name,
      "2 finished",
      "2 headed home",
      "1 out of dogs",
    ]) {
      expect(text).toContain(value);
    }
    expect(walkSummaries(data, newPlayerSave.stats).at(-1)?.clauses).toEqual([
      "0 finished",
      "0 headed home",
      "0 out of dogs",
    ]);
  });
});
