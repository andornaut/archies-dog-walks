import { LOADER_CONFIG } from "@andornaut/game-kit/runtime/load/loaderConfig";
import { watchLoader } from "@andornaut/game-kit/runtime/load/phaser/watchLoader";
import type { ProgressSnapshot } from "@andornaut/game-kit/runtime/progressState";
import { loaderStub } from "@andornaut/game-kit/test/phaser/loaderStub";
import { sceneStub } from "@andornaut/game-kit/test/phaser/sceneStub";
import type { Scene } from "phaser";
import { describe, expect, it, vi } from "vitest";

import { loadingProgress, waitedLoad } from "../loadingProgress.ts";

vi.mock(
  "phaser",
  async () => (await import("@andornaut/game-kit/test/phaser/loaderStub")).PHASER_EVENTS,
);

function loaderScene() {
  const loader = loaderStub();
  return { loader, scene: sceneStub(vi.fn, { load: loader }) as unknown as Scene };
}

function shown(): ProgressSnapshot {
  let snapshot: ProgressSnapshot = { active: false, value: undefined };
  loadingProgress.subscribe((next) => {
    snapshot = next;
  })();
  return snapshot;
}

function watch(scene: Scene) {
  const timer = { clearTimeout: vi.fn(), setTimeout: vi.fn(() => 1) };
  const warn = vi.fn();
  return {
    timer,
    warn,
    watch: watchLoader({ console: { warn }, progress: waitedLoad, timer }, scene),
  };
}

describe("the loading bar's loads", () => {
  it("shows a load the player waits for, by settled files, never moving back", () => {
    const { loader, scene } = loaderScene();
    const { watch: loads } = watch(scene);
    const [a, b, c, d] = ["a", "b", "c", "d"].map((key) =>
      loader.file("image", key, `/${key}.png`),
    );
    loader.queue(a!);
    loader.queue(b!);
    loads.waitFor("boot");
    loader.start();
    expect(shown()).toEqual({ active: true, value: 0 });
    loader.settle(a!, true);
    expect(shown().value).toBe(0.5);
    // Two more files join the run: the share keeps what it showed and fills the rest.
    loader.queue(c!);
    loader.queue(d!);
    expect(shown().value).toBe(0.5);
    loader.settle(b!, true);
    const after = shown().value ?? 0;
    expect(after).toBeGreaterThan(0.5);
    loader.settle(c!, false);
    expect(shown().value ?? 0).toBeGreaterThanOrEqual(after);
    loader.settle(d!, true);
    expect(shown().value).toBe(1);
    loader.complete();
    loads.dispose();
  });

  it("gives every queued file the loader's timeout", () => {
    const { loader, scene } = loaderScene();
    const { watch: loads } = watch(scene);
    const queued = loader.add("image", "a", "/a.png");
    expect(queued.xhrSettings.timeout).toBe(LOADER_CONFIG.timeout);
    loads.dispose();
  });

  it("shows no bar for a load nobody waits for", () => {
    const { loader, scene } = loaderScene();
    const { watch: loads } = watch(scene);
    const queued = loader.add("image", "a", "/a.png");
    loader.start();
    expect(shown().active).toBe(false);
    loader.settle(queued, true);
    loader.complete();
    expect(shown().active).toBe(false);
    loads.dispose();
  });
});
