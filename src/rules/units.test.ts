import { describe, expect, it } from "vitest";

import { TEST_TUNING } from "../testing/tuning.ts";
import { read, readTable } from "./units.ts";

describe("tuning units", () => {
  it("names a missing value", () => {
    expect(() => read(TEST_TUNING, "seconds", "noSuchKey" as "laneMove")).toThrow(
      "seconds.noSuchKey",
    );
  });

  it("names a missing table row", () => {
    expect(() =>
      readTable(
        TEST_TUNING,
        "hearts",
        "maxBySize",
        "huge" as keyof typeof TEST_TUNING.hearts.maxBySize,
      ),
    ).toThrow("hearts.maxBySize.huge");
  });
});
