import { describe, expect, it } from "vitest";

import { addCents, addCount, cents, clampHearts } from "./units.ts";

const MOST = Number.MAX_SAFE_INTEGER;

describe("units", () => {
  it("holds hearts within 0 and the max", () => {
    expect(clampHearts(6, 7)).toBe(6);
    expect(clampHearts(6, -1)).toBe(0);
    expect(clampHearts(6, 4)).toBe(4);
  });

  // The save's schema accepts safe integers only: a sum past the largest stays there.
  it.each([
    ["an ordinary sum", 12_300, 4_500, 16_800],
    ["a loss", 500, -700, -200],
    ["a sum past the largest amount", MOST - 1, 10_000, MOST],
    ["two of the largest amount", MOST, MOST, MOST],
  ])("adds money within what the save can hold: %s", (_, a, b, sum) => {
    expect(addCents(cents(a), cents(b))).toBe(sum);
  });

  it.each([
    [3, 1, 4],
    [MOST, 1, MOST],
  ])("adds counts within what the save can hold: %i + %i", (count, more, sum) => {
    expect(addCount(count, more)).toBe(sum);
  });
});
