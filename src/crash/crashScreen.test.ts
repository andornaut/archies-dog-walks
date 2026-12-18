import { installCrashScreen } from "@andornaut/game-kit/runtime/web/crash/dom/crashScreen";
import { afterEach, expect, it, vi } from "vitest";

import palette from "../../shared/palette.json" with { type: "json" };

vi.mock("@andornaut/game-kit/runtime/web/crash/dom/crashScreen", () => ({
  installCrashScreen: vi.fn(),
}));
vi.mock("virtual:adw-crash-art", () => ({
  default: { pose: "data:pose", sound: "data:sound" },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("installs the kit crash screen in its own words with the game palette and portrait", async () => {
  const setProperty = vi.fn();
  vi.stubGlobal("document", {
    documentElement: { style: { getPropertyValue: () => "", setProperty } },
  });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), navigator: {} });
  vi.stubGlobal("location", { search: "" });
  const screen = { stopGameOnCrash: vi.fn() };
  vi.mocked(installCrashScreen).mockReturnValueOnce(screen);
  const { CRASH_SCREEN } = await import("./crashScreen.ts");
  const { bindGameHoldAction } = await import("../ui/dom/actionBinding.ts");
  expect(CRASH_SCREEN).toBe(screen);
  expect(installCrashScreen).toHaveBeenCalledWith(
    {
      bindHoldAction: bindGameHoldAction,
      buildLabel: expect.any(String),
      colours: {
        background: `#${palette.ink.hex}`,
        buttonFace: `#${palette.green.hex}`,
        buttonLip: `#${palette.forest.hex}`,
        ink: `#${palette.ink.hex}`,
        text: `#${palette.cream.hex}`,
      },
      dev: false,
      foregroundInput: { dispose: expect.any(Function), register: expect.any(Function) },
    },
    window,
  );
  expect(setProperty.mock.calls).toEqual(
    expect.arrayContaining([
      ["--crash-pose-image", 'url("data:pose")'],
      ["--ui-focus-ring-1-colour", `#${palette.cyan.hex.toLowerCase()}`],
      ["--ui-focus-ring-1-width", "2"],
    ]),
  );
});

it("keeps crash recovery independent when the optional sound endpoint cannot mount", async () => {
  vi.stubGlobal("document", {
    documentElement: { style: { getPropertyValue: () => "", setProperty: vi.fn() } },
  });
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), navigator: {} });
  vi.stubGlobal("location", { search: "" });
  const { observeCrashMute } = await import("./crashScreen.ts");
  const observe = vi.fn();
  const disconnect = vi.fn();
  let changed: (() => void) | undefined;
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(callback: () => void) {
        changed = callback;
      }
      observe = observe;
      disconnect = disconnect;
    },
  );
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const doc = { body: { querySelector: () => ({}) } } as unknown as Document;
  const stop = observeCrashMute(doc);
  expect(observe).toHaveBeenCalledWith(doc.body, { childList: true });
  expect(() => changed?.()).not.toThrow();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(warn).toHaveBeenCalledOnce();
  stop();
  expect(disconnect).toHaveBeenCalledTimes(2);
  warn.mockRestore();
});

it("gives the crash screen's Enter press face to the router main binds after it installs", async () => {
  const { FakeDocument } = await import("../testing/fakeDom.ts");
  const { fakeKeyboard } = await import("../testing/fakeKeyboard.ts");
  const { gameForegroundInput } = await import("../ui/dom/actionBinding.ts");
  const doc = new FakeDocument();
  const input = gameForegroundInput(doc as unknown as Document);
  const screen = doc.createElement("div");
  const reload = doc.createElement("button");
  screen.append(reload);
  doc.body.append(screen);
  const surface = {
    layer: "crash" as const,
    resolve: () => ({
      activate: vi.fn(),
      available: () => true,
      beginPressFeedback,
      element: reload as unknown as HTMLElement,
      native: true as const,
    }),
    root: screen as unknown as HTMLElement,
  };
  const beginPressFeedback = vi.fn(() => () => undefined);
  // Before main binds the router, the screen keeps its native keys.
  expect(() => input.register(surface)).not.toThrow();
  const keyboard = fakeKeyboard(doc);
  input.register(surface);
  reload.focus();
  keyboard.key(screen, "Enter");
  expect(beginPressFeedback).toHaveBeenCalledOnce();
  keyboard.stop();
});
