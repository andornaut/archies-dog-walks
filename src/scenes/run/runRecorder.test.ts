import { failingLocalStorage } from "@andornaut/game-kit/test/dom/failingLocalStorage";
import { afterEach, expect, it, vi } from "vitest";

import { DEV_REPLAY_KEY } from "../../cheats/cheats.ts";
import { encodeInputLog, startInputLog } from "../../cheats/inputLog.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

// A browser tab at search, its session holding stored.
function stubTab(search: string, stored: Record<string, string> = {}): void {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), navigator: {} });
  vi.stubGlobal("location", { search });
  vi.stubGlobal("sessionStorage", failingLocalStorage({}, new Map(Object.entries(stored))));
}

it.each([
  ["a run URL", "?invincible=1&seed=3", {}],
  [
    "a replayed log",
    "",
    {
      [DEV_REPLAY_KEY]: encodeInputLog(
        startInputLog({ dev: false, invincible: true, seed: 3, speed: 1, zone: 1 }),
      ),
    },
  ],
])("plays the walk %s sets up with Invincible owners", async (_, search, stored) => {
  stubTab(search, stored);
  const { nextRunStart } = await import("./runRecorder.ts");
  const start = nextRunStart();
  expect(start.setup).toMatchObject({ invincible: true, seed: 3 });
  expect(start.cheats).toEqual({ invincible: true, speed: "normal" });
});
