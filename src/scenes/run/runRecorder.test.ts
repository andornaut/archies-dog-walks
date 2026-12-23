import { failingLocalStorage } from "@andornaut/game-kit/test/dom/failingLocalStorage";
import { afterEach, expect, it, vi } from "vitest";

import { DEV_REPLAY_KEY } from "../../cheats/cheats.ts";
import { encodeInputLog, startInputLog } from "../../cheats/inputLog.ts";
import { MAX_SEED } from "../../cheats/runSetup.ts";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.resetModules();
});

// A browser tab at search, its session holding stored.
function stubTab(search: string, stored: Record<string, string> = {}): void {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), navigator: {} });
  vi.stubGlobal("location", { search });
  vi.stubGlobal("sessionStorage", failingLocalStorage({}, new Map(Object.entries(stored))));
}

it("plays a replayed log from its setup, with its Invincible owners", async () => {
  const log = encodeInputLog(startInputLog({ invincible: true, seed: 3, zone: 1 }));
  stubTab("", { [DEV_REPLAY_KEY]: log });
  const { nextRunStart } = await import("./runRecorder.ts");
  const start = nextRunStart();
  expect(start.setup).toEqual({ invincible: true, seed: 3, zone: 1 });
  expect(start.cheats).toEqual({ invincible: true });
  expect(start.replay).toEqual([]);
});

it("draws each walk a seed and reads no run setup from the address", async () => {
  stubTab("?dev=1&invincible=1&seed=3&zone=2");
  vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValueOnce(0.5);
  const { nextRunStart } = await import("./runRecorder.ts");
  const first = nextRunStart();
  expect(first).toEqual({
    cheats: { invincible: false },
    replay: undefined,
    setup: { invincible: false, seed: 0, zone: 1 },
  });
  expect(nextRunStart({ invincible: true, start: null }).setup).toEqual({
    invincible: true,
    seed: (MAX_SEED + 1) / 2,
    zone: 1,
  });
});
