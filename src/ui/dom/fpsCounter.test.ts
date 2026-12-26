import { FPS_READOUT_CLASS } from "@andornaut/game-kit/runtime/web/ui/dom/fpsReadout";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { FakeDocument } from "../../testing/fakeDom.ts";
import { FPS_COUNTER_INTERVAL_MS, type FpsCounterSettings, mountFpsCounter } from "./fpsCounter.ts";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// The device settings' FPS counter switch, telling each listener of a change.
function settingsOf(fpsCounter: boolean) {
  const listeners = new Set<() => void>();
  let on = fpsCounter;
  const settings: FpsCounterSettings & { set(next: boolean): void } = {
    get current() {
      return { fpsCounter: on };
    },
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set: (next) => {
      on = next;
      listeners.forEach((listener) => listener());
    },
  };
  return settings;
}

function mounted(fpsCounter: boolean) {
  const doc = new FakeDocument();
  Object.assign(doc.defaultView, {
    clearInterval: globalThis.clearInterval,
    setInterval: globalThis.setInterval,
  });
  vi.stubGlobal("document", doc);
  const settings = settingsOf(fpsCounter);
  let fps = 59.6;
  const { dispose, setLoopState } = mountFpsCounter({ rate: () => fps, settings });
  return {
    dispose,
    doc,
    setLoopState,
    setRate: (rate: number) => {
      fps = rate;
    },
    settings,
    view: doc.documentElement.children.at(-1)!,
  };
}

it("stays hidden with no timer while the setting is off", () => {
  const { view } = mounted(false);
  expect(view.className).toBe(FPS_READOUT_CLASS);
  expect(view.getAttribute("aria-hidden")).toBe("true");
  expect(
    ["font-family", "panel", "text"].map((name) =>
      view.style.getPropertyValue(`--ui-fps-readout-${name}`),
    ),
  ).toEqual(["monospace", "#181425d9", "#ead4aa"]);
  expect(view.hidden).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

it("shows the rate as a whole number while on, refreshed on its interval", () => {
  const { setRate, view } = mounted(true);
  expect(view.hidden).toBe(false);
  expect(view.textContent).toBe("60 FPS");
  setRate(30.2);
  vi.advanceTimersByTime(FPS_COUNTER_INTERVAL_MS);
  expect(view.textContent).toBe("30 FPS");
});

it("shows Idle while the loop sleeps, and the rate once it runs", () => {
  const { setLoopState, view } = mounted(true);
  setLoopState("idle");
  expect(view.textContent).toBe("Idle");
  setLoopState("running");
  vi.advanceTimersByTime(FPS_COUNTER_INTERVAL_MS);
  expect(view.textContent).toBe("60 FPS");
});

it("applies a change to the setting at once", () => {
  const { settings, view } = mounted(false);
  settings.set(true);
  expect(view.hidden).toBe(false);
  expect(view.textContent).toBe("60 FPS");
  settings.set(false);
  expect(view.hidden).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

it("removes the counter, its timer and its listener on dispose", () => {
  const { dispose, doc, settings, view } = mounted(true);
  dispose();
  expect(doc.documentElement.children).not.toContain(view);
  expect(vi.getTimerCount()).toBe(0);
  settings.set(false);
  settings.set(true);
  expect(vi.getTimerCount()).toBe(0);
});

it("keeps one sampling timer across repeated visible settings events", () => {
  const { dispose, setRate, settings, view } = mounted(true);
  setRate(30.2);
  vi.advanceTimersByTime(FPS_COUNTER_INTERVAL_MS / 2);
  settings.set(true);
  settings.set(true);
  expect(vi.getTimerCount()).toBe(1);
  expect(view.textContent).toBe("60 FPS");
  vi.advanceTimersByTime(FPS_COUNTER_INTERVAL_MS / 2);
  expect(view.textContent).toBe("30 FPS");
  dispose();
  expect(vi.getTimerCount()).toBe(0);
});
