import { EventEmitter } from "node:events";

import { createRequiredLoading } from "@andornaut/game-kit/runtime/load/loadingAttempts";
import { PAGE_BACK_EVENT } from "@andornaut/game-kit/runtime/web/pwa/backNavigation";
import {
  ObsoleteUpdateOfferError,
  type UpdateOffer,
} from "@andornaut/game-kit/runtime/web/pwa/buildContract";
import {
  createUpdateOfferState,
  type UpdateOfferState,
} from "@andornaut/game-kit/runtime/web/pwa/dom/launch";
import { routePageBack } from "@andornaut/game-kit/runtime/web/pwa/dom/pageBackNavigation";
import type { Game } from "phaser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { gameData } from "../data/index.ts";
import { FakeDocument } from "../testing/fakeDom.ts";
import type { CardEntry } from "./questionPanel.ts";
import { SCENE_KEYS, TAP_BURST_SCENE_KEY } from "./sceneKeys.ts";

const state = vi.hoisted(() => ({
  booted: false,
  offers: undefined as UpdateOfferState | undefined,
}));
const native = vi.hoisted(() => ({
  destroy: vi.fn(),
  entries: [] as readonly CardEntry[],
  mount: vi.fn(),
  reload: vi.fn(),
}));

vi.mock("phaser", async () => ({
  Core: { Events: { POST_RENDER: "postrender", POST_STEP: "poststep" } },
  Scene: class {},
  Scenes: (await import("@andornaut/game-kit/test/phaser/loaderStub")).PHASER_EVENTS.Scenes,
}));
// The launch's offer, as a fresh kit offer state per test.
vi.mock("../pwa/index.ts", async (original) => {
  const offers = (): UpdateOfferState => {
    if (state.offers === undefined) {
      throw new Error("No offer state");
    }
    return state.offers;
  };
  return {
    ...(await original<typeof import("../pwa/index.ts")>()),
    updateOffers: {
      accept: (save: () => Promise<void>) => offers().accept(save),
      current: () => offers().current(),
      dismiss: () => offers().dismiss(),
      dispose: () => offers().dispose(),
      offer: (offer: UpdateOffer) => offers().offer(offer),
      subscribe: (listener: Parameters<UpdateOfferState["subscribe"]>[0]) =>
        offers().subscribe(listener),
    },
  };
});
vi.mock("./rampDim.ts", () => ({ addRampDim: vi.fn() }));
vi.mock("./nativeOverlayReady.ts", () => ({
  mountNativeOverlay: (_scene: unknown, mount: () => boolean) => mount(),
}));
vi.mock("./modalMeasure.ts", () => ({
  measureModalTitle: () => ({ extraHeight: 0 }),
  modalTextWidth: () => 80,
}));
vi.mock("./overlay.ts", async (original) => ({
  ...(await original<typeof import("./overlay.ts")>()),
  listenOutsideTap: vi.fn(),
}));
vi.mock("./profileStore.ts", () => ({ profileWritesSettled: () => Promise.resolve() }));
vi.mock("./questionPanel.ts", () => ({
  addHtmlModalCard: (
    _scene: unknown,
    _family: unknown,
    _rect: unknown,
    title: string,
    entries: readonly CardEntry[],
  ) => {
    native.entries = entries;
    native.mount(title);
    return { accepts: () => true, destroy: native.destroy };
  },
}));
beforeEach(() => {
  vi.clearAllMocks();
  state.booted = false;
  state.offers = createUpdateOfferState({ failure: "retry" });
});
afterEach(() => vi.unstubAllGlobals());

const { UpdateScene, followUpdates, holdPlay } = await import("./UpdateScene.ts");

// Offers a staged update, returning how its switch is settled.
function offer(version = "next") {
  let fail!: (error: Error) => void;
  const updateNow = vi.fn(
    () =>
      new Promise<void>((_resolve, reject) => {
        fail = reject;
      }),
  );
  state.offers?.offer({ dismiss: vi.fn(), updateNow, version });
  return { fail: (error: Error) => fail(error), updateNow };
}

// A scene manager with the given scenes running, and the walk's hold if a walk is one of them.
function fakeGame(running: readonly string[], menu = "closed") {
  const paused = new Set<string>();
  const releaseWalk = vi.fn();
  const holdForUpdate = vi.fn(() => ({ opened: menu === "closed", release: releaseWalk }));
  const prompt = { accepts: () => true, setTitle: vi.fn() };
  const scene = {
    getScene: (key: string) =>
      key === SCENE_KEYS.update ? prompt : { holdForUpdate, runPause: () => ({ menu }) },
    getScenes: () =>
      running.filter((key) => !paused.has(key)).map((key) => ({ sys: { settings: { key } } })),
    isActive: (key: string) =>
      key === SCENE_KEYS.update || (running.includes(key) && !paused.has(key)),
    isPaused: (key: string) => paused.has(key),
    pause: vi.fn((key: string) => paused.add(key)),
    resume: vi.fn((key: string) => paused.delete(key)),
    run: vi.fn(),
    stop: vi.fn(),
  };
  const events = new EventEmitter();
  const game = { events, scene } as unknown as Game;
  return { game, holdForUpdate, paused, releaseWalk, scene, step: () => events.emit("poststep") };
}

describe("holdPlay", () => {
  it("waits to mount over Pause when the resumed walk has queued it", () => {
    const f = fakeGame([SCENE_KEYS.run, SCENE_KEYS.hud], "open");
    expect(holdPlay(f.game).pauseOpening).toBe(true);
    expect(f.scene.pause).not.toHaveBeenCalledWith(SCENE_KEYS.pause);
  });

  it.each([
    {
      held: [SCENE_KEYS.start],
      name: "the home screen",
      running: [SCENE_KEYS.boot, SCENE_KEYS.start, TAP_BURST_SCENE_KEY],
      walk: false,
    },
    {
      held: [SCENE_KEYS.hud, SCENE_KEYS.pause],
      name: "a walk",
      running: [SCENE_KEYS.run, SCENE_KEYS.hud, SCENE_KEYS.pause, TAP_BURST_SCENE_KEY],
      walk: true,
    },
  ])("holds $name still and lets it go again", ({ held, running, walk }) => {
    const f = fakeGame(running);
    const hold = holdPlay(f.game);
    expect([...f.paused]).toEqual(held);
    expect(f.holdForUpdate).toHaveBeenCalledTimes(walk ? 1 : 0);
    expect(hold.pauseOpening).toBe(walk);
    hold.release();
    expect(f.paused.size).toBe(0);
    expect(f.releaseWalk).toHaveBeenCalledTimes(walk ? 1 : 0);
  });
});

function offerLoading() {
  return createRequiredLoading([
    { retry() {}, status: () => (state.booted ? "ready" : "loading") },
  ]);
}

describe("followUpdates", () => {
  it("opens once per offer, never over the loading screen, holds play while it shows and takes back", () => {
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("document", new FakeDocument());
    const f = fakeGame([SCENE_KEYS.start]);
    offer();
    const loading = offerLoading();
    followUpdates(f.game, loading);
    f.step();
    expect(f.scene.run).not.toHaveBeenCalled();
    expect(f.paused.size).toBe(0);
    state.booted = true;
    loading.invalidate();
    expect(f.scene.run).toHaveBeenCalledExactlyOnceWith(SCENE_KEYS.update, {
      follower: expect.anything(),
      pauseOpening: false,
      title: gameData.homeText.update.title,
    });
    expect([...f.paused]).toEqual([SCENE_KEYS.start]);
    const gameBack = vi.fn();
    window.addEventListener(PAGE_BACK_EVENT, gameBack);
    routePageBack(window);
    expect(gameBack).not.toHaveBeenCalled();
    expect(f.scene.stop).toHaveBeenCalledExactlyOnceWith(SCENE_KEYS.update);
    expect(f.paused.size).toBe(0);
    offer("later");
    expect(f.scene.run).toHaveBeenCalledTimes(2);
  });

  it("leaves Back available while boot loads and then opens the staged offer", () => {
    const back = new EventTarget();
    vi.stubGlobal("window", back);
    vi.stubGlobal("document", new FakeDocument());
    const f = fakeGame([SCENE_KEYS.start]);
    const game = vi.fn();
    back.addEventListener(PAGE_BACK_EVENT, game, { capture: true });
    const loading = offerLoading();
    followUpdates(f.game, loading);
    offer();
    f.step();
    routePageBack(back);
    expect(state.offers?.current().visible).toBe(true);
    expect(game).toHaveBeenCalledOnce();
    state.booted = true;
    loading.invalidate();
    expect(f.scene.run).toHaveBeenCalledOnce();
    expect([...f.paused]).toEqual([SCENE_KEYS.start]);
    state.booted = false;
    loading.invalidate();
    expect(f.paused.size).toBe(0);
    state.booted = true;
    loading.invalidate();
    expect(f.scene.run).toHaveBeenCalledTimes(2);
  });
});

const { failure, title } = gameData.homeText.update;

it.each([
  { error: new Error("activate"), name: "a failure kept for a retry", reopened: failure },
  { error: new ObsoleteUpdateOfferError("next"), name: "an obsolete offer", reopened: undefined },
  { error: new ObsoleteUpdateOfferError("next"), name: "a successor", reopened: title },
])(
  "closes the card but holds play while Update now switches, then after $name restores focus once no prompt shows",
  async ({ error, name, reopened }) => {
    const doc = new FakeDocument();
    const underlying = doc.createElement("div");
    const invoker = doc.createElement("button");
    const fallback = doc.createElement("div");
    underlying.append(invoker);
    doc.body.append(underlying, fallback);
    invoker.focus();
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("document", doc);
    vi.stubGlobal("location", { reload: native.reload });
    const events = new EventEmitter();
    const render = new EventEmitter();
    const paused = new Set<string>();
    let running = false;
    const isActive = (key: string) =>
      key === SCENE_KEYS.update ? running : key === SCENE_KEYS.start && !paused.has(key);
    const manager = {
      getScene: () => update,
      getScenes: () => [{ sys: { settings: { key: SCENE_KEYS.start } } }],
      isActive,
      isPaused: (key: string) => paused.has(key),
      pause: (key: string) => {
        paused.add(key);
        underlying.inert = true;
        fallback.focus();
      },
      resume: (key: string) => paused.delete(key),
      run: (_key: string, data: Parameters<InstanceType<typeof UpdateScene>["create"]>[0]) => {
        running = true;
        update.create(data);
      },
      stop: vi.fn(() => {
        running = false;
        events.emit("shutdown");
      }),
    };
    const update = Object.assign(new UpdateScene(), {
      events,
      game: { events: render, scene: manager },
      input: { enabled: true, keyboard: new EventEmitter() },
      scene: { isActive },
      sys: { isActive: () => running },
    });
    native.destroy.mockImplementation(() => fallback.focus());
    const settle = () => {
      underlying.inert = paused.size > 0;
      render.emit("postrender");
    };
    const accepted = offer();
    state.booted = true;
    followUpdates(update.game as unknown as Game, offerLoading());
    render.emit("poststep");
    expect(native.mount).toHaveBeenCalledExactlyOnceWith(title);
    native.entries[1]!.press();
    expect(accepted.updateNow).toHaveBeenCalledOnce();
    expect(manager.stop).toHaveBeenCalledOnce();
    const gameBack = vi.fn();
    window.addEventListener(PAGE_BACK_EVENT, gameBack);
    routePageBack(window);
    expect(gameBack).not.toHaveBeenCalled();
    expect(state.offers?.current().accepting).toBe(true);
    expect(native.destroy).toHaveBeenCalledOnce();
    settle();
    expect(paused.has(SCENE_KEYS.start)).toBe(true);
    expect(doc.activeElement).not.toBe(invoker);
    if (name === "a successor") {
      offer("later");
    }
    accepted.fail(error);
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    if (reopened !== undefined) {
      expect(native.mount).toHaveBeenCalledTimes(2);
      expect(native.mount).toHaveBeenLastCalledWith(reopened);
      settle();
      expect(paused.has(SCENE_KEYS.start)).toBe(true);
      expect(doc.activeElement).not.toBe(invoker);
      native.entries[0]!.press();
      expect(manager.stop).toHaveBeenCalledTimes(2);
    } else {
      expect(native.mount).toHaveBeenCalledOnce();
    }
    settle();
    expect(paused.size).toBe(0);
    expect(doc.activeElement).toBe(invoker);
    expect(native.reload).not.toHaveBeenCalled();
  },
);
