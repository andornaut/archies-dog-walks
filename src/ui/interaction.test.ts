import { describe, expect, it } from "vitest";

import { cents } from "../units.ts";
import {
  type ArtLook,
  type ItemTile,
  itemTile,
  type ItemTileInput,
  itemTileLook,
  type TileState,
} from "./interaction.ts";
import { GREYED, type PictureBox, pictureBox } from "./selection.ts";

describe("itemTile", () => {
  const owned: ItemTileInput = {
    affordable: false,
    capacity: 2,
    goal: null,
    picked: false,
    pickedCount: 0,
    price: null,
  };
  const locked = (price: number, affordable: boolean): ItemTile => ({
    affordable,
    kind: "locked",
    price: cents(price),
  });

  // A tile not owned stays disabled, its art in colour only while the player can buy it. Art in
  // colour sits on the tan box (cyan while picked, light grey while for sale), grey art on
  // the grey box.
  it("shows each dog or item tile as available, picked, full, locked or goal-locked", () => {
    for (const [, input, tile, state, art, box] of [
      ["an owned dog with room", {}, { kind: "available" }, "normal", "colour", "tan"],
      [
        "a picked dog",
        { picked: true, pickedCount: 1 },
        { kind: "picked" },
        "selected",
        "colour",
        "cyan",
      ],
      [
        "a picked dog in a full pack",
        { picked: true, pickedCount: 2 },
        { kind: "picked" },
        "selected",
        "colour",
        "cyan",
      ],
      [
        "an unpicked dog in a full pack",
        { pickedCount: 2 },
        { kind: "packFull" },
        "disabled",
        "grey",
        GREYED.box,
      ],
      [
        "an unpicked dog in a full one-slot pack",
        { capacity: 1, pickedCount: 1 },
        { kind: "available" },
        "normal",
        "colour",
        "tan",
      ],
      [
        "a locked item the player can buy",
        { affordable: true, price: cents(800) },
        locked(800, true),
        "disabled",
        "colour",
        GREYED.affordBox,
      ],
      [
        "a locked item the player cannot buy",
        { price: cents(800) },
        locked(800, false),
        "disabled",
        "grey",
        GREYED.box,
      ],
      [
        "a locked item the player can buy in a full pack",
        { affordable: true, pickedCount: 2, price: cents(800) },
        locked(800, true),
        "disabled",
        "colour",
        GREYED.affordBox,
      ],
      [
        "an item locked by a goal",
        { affordable: true, goal: "10 walks" },
        { goal: "10 walks", kind: "goal" },
        "disabled",
        "grey",
        GREYED.box,
      ],
    ] satisfies readonly [
      string,
      Partial<ItemTileInput>,
      ItemTile,
      TileState,
      ArtLook,
      PictureBox,
    ][]) {
      const shown = itemTile({ ...owned, ...input });
      expect(shown).toEqual(tile);
      const look = itemTileLook(shown);
      expect({ art: look.art, box: pictureBox(look), state: look.state }).toEqual({
        art,
        box,
        state,
      });
    }
  });
});
