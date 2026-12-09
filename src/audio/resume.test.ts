import { describe, expect, it } from "vitest";

import { settingsAllowSound } from "./resume.ts";
import { INITIAL_MIX, type Mix } from "./sound.ts";

describe("settingsAllowSound", () => {
  it.each<[string, Partial<Mix>, boolean]>([
    ["allows sound by default", {}, true],
    ["allows sound with only the music at zero", { volumes: { music: 0, sfx: 0.2 } }, true],
    ["allows sound with only the effects at zero", { volumes: { music: 0.2, sfx: 0 } }, true],
    ["ignores pause and hiding", { hidden: true, paused: true }, true],
    ["leaves the context stopped while muted", { muted: true }, false],
    ["leaves the context stopped at zero volume", { volumes: { music: 0, sfx: 0 } }, false],
  ])("%s", (_, overrides, allowed) => {
    expect(settingsAllowSound({ ...INITIAL_MIX, ...overrides })).toBe(allowed);
  });
});
