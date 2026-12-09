import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { StorageState } from "../save/profile.ts";

const { createPageBackNavigation, currentPageBackNavigation, navigation, requireNewer } =
  vi.hoisted(() => ({
    createPageBackNavigation: vi.fn(),
    currentPageBackNavigation: vi.fn(),
    navigation: {
      canLeave: vi.fn(() => true),
      exitOffered: false,
      leave: vi.fn(async () => false),
      setEnabled: vi.fn(),
    },
    requireNewer: vi.fn(),
  }));

vi.mock("./launch.ts", () => ({ requireNewer }));
vi.mock("@andornaut/game-kit/runtime/web/pwa/dom/installFlow", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@andornaut/game-kit/runtime/web/pwa/dom/installFlow")>()),
  watchInstall: () => ({ onChange: () => () => undefined, state: () => "steps" }),
}));
vi.mock("@andornaut/game-kit/runtime/web/pwa/dom/visibility", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@andornaut/game-kit/runtime/web/pwa/dom/visibility")>()),
  watchVisibility: () => undefined,
}));
vi.mock("@andornaut/game-kit/runtime/web/pwa/dom/wakeLock", () => ({
  createScreenWakeLock: () => ({ start: () => undefined, stop: () => undefined }),
}));
vi.mock("@andornaut/game-kit/runtime/web/pwa/dom/pageBackNavigation", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@andornaut/game-kit/runtime/web/pwa/dom/pageBackNavigation")
  >()),
  createPageBackNavigation,
  currentPageBackNavigation,
}));
vi.mock("@andornaut/game-kit/runtime/web/view/dom/watchFrameTurn", () => ({
  lockGameOrientation: () => undefined,
  watchFrameTurn: () => ({ onChange: () => () => undefined, turn: () => 0 }),
}));
vi.mock("@andornaut/game-kit/runtime/web/save/dom/localSaveStorage", () => ({
  localSaveStorage: () => ({
    read: () => Promise.resolve(undefined),
    write: () => Promise.resolve(),
  }),
}));

let phone: typeof import("./index.ts");

beforeAll(() => {
  vi.stubGlobal("document", { createElement: () => ({ canPlayType: () => "" }) });
  vi.stubGlobal("screen", {});
});

afterAll(() => {
  vi.unstubAllGlobals();
});

beforeEach(async () => {
  vi.resetModules();
  // The kit's registry: the page navigation built last for window, undefined before one is built.
  createPageBackNavigation.mockReset().mockImplementation(() => {
    currentPageBackNavigation.mockReturnValue(navigation);
    return navigation;
  });
  currentPageBackNavigation.mockReset().mockReturnValue(undefined);
  navigation.canLeave.mockReset().mockReturnValue(true);
  navigation.leave.mockReset().mockResolvedValue(false);
  navigation.setEnabled.mockClear();
  vi.stubGlobal("window", new EventTarget());
  requireNewer.mockClear();
  phone = await import("./index.ts");
  phone.setupPhoneApp();
});

describe("setupPhoneApp", () => {
  it.each([false, true])(
    "keeps the page's one Back owner through repeated setup, offering Exit: %s",
    (exitOffered) => {
      navigation.exitOffered = exitOffered;
      phone.setupPhoneApp();
      expect(phone.exitShown()).toBe(exitOffered);
      expect(createPageBackNavigation).toHaveBeenCalledExactlyOnceWith(
        { stateKey: "archiesDogWalksBackGuard" },
        window,
      );
    },
  );
});

it("delegates platform departure to Kit without disabling the scope or adding a fallback", async () => {
  navigation.canLeave.mockReturnValue(false);
  expect(phone.canLeaveFromBack()).toBe(false);
  expect(await phone.leaveFromBack()).toBe(false);
  expect(navigation.leave).toHaveBeenCalledOnce();
  expect(navigation.setEnabled).not.toHaveBeenCalledWith(false);
});

describe("noteSaveStorage", () => {
  it.each<[StorageState, number]>([
    ["available", 0],
    ["newer", 1],
    ["unavailable", 0],
  ])("for %s storage requires the newer version %i times", (storage, calls) => {
    phone.noteSaveStorage(storage);
    expect(requireNewer).toHaveBeenCalledTimes(calls);
  });
});
