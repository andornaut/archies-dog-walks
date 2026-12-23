import { describe, expect, it } from "vitest";

import { UsageError } from "../index.ts";
import { acceptanceArgs } from "./args.ts";

const COMMIT = "a".repeat(40);

describe("acceptanceArgs", () => {
  it.each([
    { args: ["attempt", "--commit", COMMIT, "--owner", "tech"], name: "the documented order" },
    {
      args: ["--owner", "tech", "attempt", "--commit", COMMIT],
      name: "flags around the directory",
    },
    { args: ["--commit", COMMIT, "--owner", "tech", "attempt"], name: "the directory last" },
  ])("reads the same options from $name", ({ args }) => {
    expect(acceptanceArgs(args)).toEqual({ commit: COMMIT, out: "attempt", owner: "tech" });
  });

  it("reads the diagnostic consumer wherever it is given", () => {
    expect(
      acceptanceArgs([
        "--diagnostics-for",
        "gameplay",
        "attempt",
        "--owner",
        "tech",
        "--commit",
        COMMIT,
      ]),
    ).toEqual({ commit: COMMIT, diagnosticsFor: "gameplay", out: "attempt", owner: "tech" });
  });

  it.each([
    { args: ["--commit", COMMIT, "--owner", "tech"], name: "no attempt directory" },
    { args: ["attempt", "other", "--commit", COMMIT, "--owner", "tech"], name: "two directories" },
    { args: ["attempt", "--owner", "tech"], name: "no commit" },
    { args: ["attempt", "--commit", COMMIT], name: "no owner" },
    {
      args: ["attempt", "--commit", COMMIT, "--owner", "tech", "--bogus"],
      name: "an unknown flag",
    },
    { args: ["attempt", "--commit", "--owner", "tech"], name: "a flag with no value" },
  ])("refuses $name as a usage error", ({ args }) => {
    expect(() => acceptanceArgs(args)).toThrow(UsageError);
  });
});
