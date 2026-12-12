import type { ProgressSnapshot } from "@andornaut/game-kit/runtime/progressState";
import type { UpdateOffer } from "@andornaut/game-kit/runtime/web/pwa/buildContract";
import type { LaunchOptions } from "@andornaut/game-kit/runtime/web/pwa/dom/launch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PHONE_EVENTS } from "./events.ts";

type KitContract = typeof import("@andornaut/game-kit/runtime/web/pwa/buildContract");
type KitLaunch = typeof import("@andornaut/game-kit/runtime/web/pwa/dom/launch");

const kit = vi.hoisted(() => ({
  bootProgress: vi.fn(),
  // The build contract the kit's update offer state checks errors against, loaded beside it.
  contract: (): KitContract => {
    throw new Error("The launch module was not loaded");
  },
  options: undefined as LaunchOptions | undefined,
  prepare: vi.fn(),
  requestUpdateCheck: vi.fn(),
  requireNewer: vi.fn(),
  run: vi.fn(),
}));

// The launch is faked; its failure, notice, update offer and progress states are the kit's own.
vi.mock("@andornaut/game-kit/runtime/web/pwa/dom/launch", async (importOriginal) => {
  const original = await importOriginal<KitLaunch>();
  const contract = await import("@andornaut/game-kit/runtime/web/pwa/buildContract");
  kit.contract = () => contract;
  return {
    ...original,
    createLaunch: (_context: unknown, options: LaunchOptions) => {
      kit.options = options;
      return {
        bootProgress: kit.bootProgress,
        requestUpdateCheck: kit.requestUpdateCheck,
        requireNewer: kit.requireNewer,
        run: kit.run,
      };
    },
    prepareBrowserLaunch: kit.prepare,
  };
});

let launch: typeof import("./launch.ts");
const dispatched: string[] = [];
const onUnsupported = () => undefined;

function snapshot(source: {
  subscribe(listener: (next: ProgressSnapshot) => void): () => void;
}): ProgressSnapshot {
  let shown: ProgressSnapshot = { active: false, value: undefined };
  source.subscribe((next) => {
    shown = next;
  })();
  return shown;
}

function options(): LaunchOptions {
  if (kit.options === undefined) {
    throw new Error("The launch was not created");
  }
  return kit.options;
}

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("PROD", true);
  vi.stubGlobal("window", {
    addEventListener: vi.fn(),
    dispatchEvent: (event: Event) => dispatched.push(event.type),
  });
  vi.stubGlobal("document", {
    createElement: () => ({ canPlayType: (type: string) => (type.includes("ogg") ? "" : "maybe") }),
  });
  kit.options = undefined;
  kit.prepare.mockReset().mockReturnValue({ context: {}, kind: "supported" });
  kit.bootProgress.mockClear();
  kit.requireNewer.mockClear();
  kit.requestUpdateCheck.mockClear();
  kit.run.mockReset().mockResolvedValue("play");
  dispatched.length = 0;
  launch = await import("./launch.ts");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("startLaunch", () => {
  it("stops an unsupported production launch before creating the installer", async () => {
    const unsupported = vi.fn();
    const dispose = vi.fn();
    kit.prepare.mockImplementation(({ onUnsupported }: { onUnsupported: () => void }) => {
      onUnsupported();
      return { failure: { dispose }, kind: "unsupported" };
    });
    const mount = vi.fn(() => ({ dispose() {}, update() {} }));

    await expect(launch.startLaunch(mount, unsupported)).resolves.toBe("unsupported");
    expect(unsupported).toHaveBeenCalledOnce();
    expect(mount).not.toHaveBeenCalled();
    expect(kit.run).not.toHaveBeenCalled();
    expect(kit.options).toBeUndefined();
  });

  it("delegates play and Start checks after boot hands over, without app throttling", async () => {
    launch.requestGameUpdateCheck();
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    launch.requestGameUpdateCheck();
    expect(kit.requestUpdateCheck).not.toHaveBeenCalled();
    launch.bootHandedOver();
    launch.requestGameUpdateCheck();
    launch.requestGameUpdateCheck();
    expect(kit.requestUpdateCheck).toHaveBeenCalledTimes(2);
  });

  it("shows the launch's reports as one run that ready ends, and begins anew after it", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const { launchProgress } = await import("./launchProgress.ts");
    const shown: ProgressSnapshot[] = [];
    for (const [phase, value] of [
      ["installing", 0.4],
      ["ready", 1],
      ["booting", 0.2],
    ] as const) {
      options().onProgress({ phase, receivedBytes: 0, totalBytes: 0, value });
      shown.push(snapshot(launchProgress));
    }
    expect(shown).toEqual([
      { active: true, value: 0.4 },
      { active: false, value: undefined },
      { active: true, value: 0.2 },
    ]);
  });

  it("installs only the sound format this page plays", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    expect(options().soundFormat).toBe("m4a");
  });

  it("shows a first install's Loading failed with its latest Retry until play", async () => {
    let resolveRun!: (result: "play") => void;
    kit.run.mockReturnValue(
      new Promise((resolve) => {
        resolveRun = resolve;
      }),
    );
    const view = { dispose: vi.fn(), update: vi.fn() };
    let pressRetry!: () => void;
    const mount = vi.fn((retry: () => void) => {
      pressRetry = retry;
      return view;
    });
    const started = launch.startLaunch(mount, onUnsupported);
    const first = vi.fn();
    const second = vi.fn();
    options().onFailure({ reason: "network", retry: first });
    expect(view.update).toHaveBeenLastCalledWith({ attempt: 1, error: "network", kind: "failed" });
    pressRetry();
    expect(view.update).toHaveBeenLastCalledWith({ attempt: 1, kind: "loading" });
    options().onFailure({ reason: "verification", retry: second });
    expect(view.update).toHaveBeenLastCalledWith({
      attempt: 2,
      error: "verification",
      kind: "failed",
    });
    pressRetry();
    expect(mount).toHaveBeenCalledOnce();
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
    expect(view.update).toHaveBeenLastCalledWith({ attempt: 2, kind: "loading" });
    resolveRun("play");
    await expect(started).resolves.toBe("play");
    expect(view.dispose).toHaveBeenCalledOnce();
    expect(kit.bootProgress).toHaveBeenCalledExactlyOnceWith(0, 1);
  });

  it.each([
    { held: 0.4, reported: 0.4 },
    { held: 0, reported: undefined },
  ])(
    "holds the launch's run at $held while Loading failed shows, and Retry carries it on",
    async ({ held, reported }) => {
      // The install never succeeds.
      kit.run.mockReturnValue(new Promise(() => {}));
      let pressRetry!: () => void;
      void launch.startLaunch((retry) => {
        pressRetry = retry;
        return { dispose() {}, update() {} };
      }, onUnsupported);
      const { launchProgress } = await import("./launchProgress.ts");
      const retry = vi.fn();
      if (reported !== undefined) {
        options().onProgress({
          phase: "installing",
          receivedBytes: 0,
          totalBytes: 0,
          value: reported,
        });
      }
      options().onFailure({ reason: "network", retry });
      expect(snapshot(launchProgress)).toEqual({ active: true, value: held });
      pressRetry();
      expect(retry).toHaveBeenCalledOnce();
      expect(snapshot(launchProgress)).toEqual({ active: true, value: held });
    },
  );

  it.each(["quota", "unsupported"] as const)(
    "plays from the network when the device cannot install (%s), with no Loading failed",
    async (reason) => {
      const mount = vi.fn(() => ({ dispose() {}, update() {} }));
      kit.run.mockImplementation(() => {
        options().onNetworkPlay({ reason });
        return Promise.resolve("play");
      });
      expect(launch.networkPlayReason()).toBeUndefined();
      await expect(launch.startLaunch(mount, onUnsupported)).resolves.toBe("play");
      expect(launch.networkPlayReason()).toBe(reason);
      expect(mount).not.toHaveBeenCalled();
    },
  );

  it("starts the game at once where no launch runs", async () => {
    vi.stubEnv("PROD", false);
    vi.resetModules();
    launch = await import("./launch.ts");
    await expect(
      launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported),
    ).resolves.toBe("play");
    launch.bootHandedOver();
    launch.requestGameUpdateCheck();
    expect(kit.requestUpdateCheck).not.toHaveBeenCalled();
    launch.requireNewer();
    expect(launch.requiredUpdate()).toBe("unavailable");
    expect(kit.options).toBeUndefined();
  });
});

describe("Update now", () => {
  function offer(updateNow: UpdateOffer["updateNow"], version = "next") {
    const dismiss = vi.fn();
    options().onUpdateReady({ dismiss, updateNow, version });
    return dismiss;
  }

  it("saves, then switches, showing a wait, and offers a retry when the switch fails", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const { loadingProgress } = await import("../loadingProgress.ts");
    let fail!: (error: Error) => void;
    const updateNow = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          fail = reject;
        }),
    );
    offer(updateNow);
    expect(launch.updateOffers.current().visible).toBe(true);
    expect(dispatched).toContain(PHONE_EVENTS.updateReady);
    const save = vi.fn(() => Promise.resolve());
    launch.updateOffers.accept(save);
    launch.updateOffers.accept(save);
    expect(updateNow).toHaveBeenCalledExactlyOnceWith(save);
    expect(launch.updateAccepting()).toBe(true);
    expect(snapshot(loadingProgress).active).toBe(true);
    launch.updateOffers.dismiss();
    expect(launch.updateOffers.current().visible).toBe(true);
    fail(new Error("no longer staged"));
    await Promise.resolve();
    await Promise.resolve();
    expect(launch.updateAccepting()).toBe(false);
    expect(launch.updateOffers.current().acceptFailed).toBe(true);
    expect(launch.updateOffers.current().visible).toBe(true);
    expect(snapshot(loadingProgress).active).toBe(false);
  });

  it("dismissing continues on this build and leaves the update to the next launch", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const updateNow = vi.fn(() => Promise.resolve());
    const dismiss = offer(updateNow);
    launch.updateOffers.dismiss();
    expect(dismiss).toHaveBeenCalledOnce();
    expect(launch.updateOffers.current().visible).toBe(false);
    launch.updateOffers.accept(() => Promise.resolve());
    expect(updateNow).not.toHaveBeenCalled();
  });

  it("closes its matching obsolete offer with an idle wait and normal change event", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const { ObsoleteUpdateOfferError } = kit.contract();
    const { loadingProgress } = await import("../loadingProgress.ts");
    let reject!: (error: Error) => void;
    const updateNow = vi.fn(
      () =>
        new Promise<void>((_resolve, fail) => {
          reject = fail;
        }),
    );
    const dismiss = offer(updateNow);
    const save = vi.fn(() => Promise.resolve());
    launch.updateOffers.accept(save);
    expect(snapshot(loadingProgress).active).toBe(true);
    const observed: { accepting: boolean; failed: boolean; loading: boolean; offered: boolean }[] =
      [];
    dispatched.length = 0;
    vi.stubGlobal("window", {
      dispatchEvent: (event: Event) => {
        dispatched.push(event.type);
        if (event.type === PHONE_EVENTS.updateReady) {
          observed.push({
            accepting: launch.updateAccepting(),
            failed: launch.updateOffers.current().acceptFailed,
            loading: snapshot(loadingProgress).active,
            offered: launch.updateOffers.current().visible,
          });
        }
      },
    });
    reject(new ObsoleteUpdateOfferError("next"));
    await Promise.resolve();
    await Promise.resolve();
    expect(observed).toEqual([{ accepting: false, failed: false, loading: false, offered: false }]);
    expect(dispatched).toEqual([PHONE_EVENTS.updateReady]);
    expect(dismiss).not.toHaveBeenCalled();
    launch.updateOffers.accept(save);
    expect(updateNow).toHaveBeenCalledExactlyOnceWith(save);
    expect(kit.requestUpdateCheck).not.toHaveBeenCalled();
  });

  it.each([
    { name: "a newer offer", version: "later" },
    { name: "a different object for the same version", version: "next" },
  ])("keeps $name actionable when the accepted object becomes obsolete", async ({ version }) => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const { ObsoleteUpdateOfferError } = kit.contract();
    const { loadingProgress } = await import("../loadingProgress.ts");
    let reject!: (error: Error) => void;
    const oldUpdateNow = vi.fn(
      () =>
        new Promise<void>((_resolve, fail) => {
          reject = fail;
        }),
    );
    const oldDismiss = offer(oldUpdateNow);
    const save = vi.fn(() => Promise.resolve());
    launch.updateOffers.accept(save);
    const replacement = vi.fn(() => Promise.resolve());
    const replacementDismiss = offer(replacement, version);
    dispatched.length = 0;
    reject(new ObsoleteUpdateOfferError("next"));
    await Promise.resolve();
    await Promise.resolve();
    expect(launch.updateOffers.current().visible).toBe(true);
    expect(launch.updateAccepting()).toBe(false);
    expect(launch.updateOffers.current().acceptFailed).toBe(false);
    expect(snapshot(loadingProgress).active).toBe(false);
    expect(dispatched).toEqual([PHONE_EVENTS.updateReady]);
    expect(oldDismiss).not.toHaveBeenCalled();
    expect(replacementDismiss).not.toHaveBeenCalled();
    expect(replacement).not.toHaveBeenCalled();
    launch.updateOffers.accept(save);
    expect(replacement).toHaveBeenCalledExactlyOnceWith(save);
    expect(oldUpdateNow).toHaveBeenCalledExactlyOnceWith(save);
  });

  it("retains the accepted offer when an obsolete error names a different version", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const { ObsoleteUpdateOfferError } = kit.contract();
    const { loadingProgress } = await import("../loadingProgress.ts");
    let reject!: (error: Error) => void;
    const updateNow = vi.fn(
      () =>
        new Promise<void>((_resolve, fail) => {
          reject = fail;
        }),
    );
    const dismiss = offer(updateNow);
    const save = vi.fn(() => Promise.resolve());
    launch.updateOffers.accept(save);
    dispatched.length = 0;
    reject(new ObsoleteUpdateOfferError("other"));
    await Promise.resolve();
    await Promise.resolve();
    expect(launch.updateOffers.current().visible).toBe(true);
    expect(launch.updateAccepting()).toBe(false);
    expect(launch.updateOffers.current().acceptFailed).toBe(false);
    expect(snapshot(loadingProgress).active).toBe(false);
    expect(dispatched).toEqual([PHONE_EVENTS.updateReady]);
    expect(dismiss).not.toHaveBeenCalled();
    expect(updateNow).toHaveBeenCalledExactlyOnceWith(save);
    launch.updateOffers.accept(save);
    expect(updateNow).toHaveBeenCalledTimes(2);
  });

  it("is refused while a newer save requires an update, which alone shows staging", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const { requiredUpdateProgress } = await import("./requiredUpdate.ts");
    const { onUpdateState } = options();
    if (onUpdateState === undefined) {
      throw new Error("Archie must observe required staging");
    }
    onUpdateState({ phase: "staging", value: 0.4, version: "next" });
    expect(snapshot(requiredUpdateProgress).active).toBe(false);
    launch.requireNewer();
    expect(kit.requireNewer).toHaveBeenCalledOnce();
    options().onRequireNewer?.("updating");
    expect(launch.requiredUpdate()).toBe("updating");
    onUpdateState({ phase: "staging", value: 0.4, version: "next" });
    expect(snapshot(requiredUpdateProgress)).toEqual({ active: true, value: 0.4 });
    const updateNow = vi.fn(() => Promise.resolve());
    offer(updateNow);
    launch.updateOffers.accept(() => Promise.resolve());
    expect(updateNow).not.toHaveBeenCalled();
    onUpdateState({ phase: "failed", version: "next" });
    options().onRequireNewer?.("unavailable");
    expect(snapshot(requiredUpdateProgress).active).toBe(false);
  });
});

describe("bootLoad", () => {
  const after = () => ({ begin: vi.fn(() => ({ finish: vi.fn(), progress: vi.fn() })) });

  it("counts boot's reads as a share of boot's part, which boot's handover completes", async () => {
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    kit.bootProgress.mockClear();
    const later = after();
    const reads = launch.bootLoad(later).begin();
    reads.progress(0.5);
    reads.progress(undefined);
    reads.progress(1);
    reads.finish();
    const share = kit.bootProgress.mock.calls.at(-1)?.[0] ?? 1;
    expect(share).toBeLessThan(1);
    expect(kit.bootProgress.mock.calls).toEqual([
      [share / 2, 1],
      [share, 1],
    ]);
    expect(launch.bootFinished()).toBe(false);
    launch.bootHandedOver();
    launch.bootHandedOver();
    expect(kit.bootProgress.mock.calls.slice(2)).toEqual([[1, 1]]);
    expect(launch.bootFinished()).toBe(true);
    launch.bootLoad(later).begin();
    expect(later.begin).toHaveBeenCalledOnce();
  });

  it("holds the run below full after boot's reads until boot hands over, with no launch", async () => {
    vi.stubEnv("PROD", false);
    vi.resetModules();
    launch = await import("./launch.ts");
    const { launchProgress } = await import("./launchProgress.ts");
    await launch.startLaunch(() => ({ dispose() {}, update() {} }), onUnsupported);
    const reads = launch.bootLoad(after()).begin();
    reads.progress(1);
    reads.finish();
    const held = snapshot(launchProgress);
    expect(held.active).toBe(true);
    expect(held.value).toBeLessThan(1);
    launch.bootHandedOver();
    expect(snapshot(launchProgress)).toEqual({ active: false, value: undefined });
  });
});
