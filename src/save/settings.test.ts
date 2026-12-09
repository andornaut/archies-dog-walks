import { pageLocalStore } from "@andornaut/game-kit/runtime/web/save/dom/pageLocalStore";
import { failingLocalStorage } from "@andornaut/game-kit/test/dom/failingLocalStorage";
import { describe, expect, it, vi } from "vitest";

import {
  decodeVolume,
  DEFAULT_SETTINGS,
  DeviceSettings,
  encodeSetting,
  readSettings,
  type Settings,
  SETTINGS_KEYS,
} from "./settings.ts";

// A store over entries, as the page's localStorage gives one.
const stored = (entries?: Map<string, string>) =>
  pageLocalStore({ localStorage: failingLocalStorage({}, entries) });
const blocked = pageLocalStore({ localStorage: failingLocalStorage({ unavailable: true }) });

describe("SETTINGS_KEYS", () => {
  it("keeps each setting under its own dotted key, apart from the save", () => {
    expect(SETTINGS_KEYS).toEqual({
      fpsCounter: "archies-dog-walks.fps-counter",
      musicVolume: "archies-dog-walks.music-volume",
      muted: "archies-dog-walks.muted",
      reducedMotion: "archies-dog-walks.reduced-motion",
      sfxVolume: "archies-dog-walks.sfx-volume",
    });
  });
});

describe("coding a stored setting", () => {
  it.each([
    [true, "on"],
    [false, "off"],
    [0.25, "0.25"],
  ])("stores %j as %j", (value, expected) => {
    expect(encodeSetting(value)).toBe(expected);
  });

  it.each([
    ["-0.5", 0],
    ["3", 1],
    ["loud", undefined],
    ["", undefined],
    [null, undefined],
  ])("reads volume %j as %j, clamped from 0 to 1", (value, expected) => {
    expect(decodeVolume(value)).toBe(expected);
  });
});

describe("readSettings", () => {
  it("gives the defaults with nothing stored, reduced motion following the device", () => {
    expect(readSettings(stored(), false)).toEqual(DEFAULT_SETTINGS);
    expect(readSettings(stored(), true)).toEqual({
      ...DEFAULT_SETTINGS,
      reducedMotion: true,
    });
  });

  it("reads each setting from its own key, a stored reduced motion over the device's", () => {
    const entries = new Map([
      [SETTINGS_KEYS.fpsCounter, "on"],
      [SETTINGS_KEYS.musicVolume, "0.25"],
      [SETTINGS_KEYS.muted, "on"],
      [SETTINGS_KEYS.reducedMotion, "off"],
      [SETTINGS_KEYS.sfxVolume, "0.5"],
    ]);
    expect(readSettings(stored(entries), true)).toEqual({
      fpsCounter: true,
      musicVolume: 0.25,
      muted: true,
      reducedMotion: false,
      sfxVolume: 0.5,
    });
  });

  it("gives the defaults where storage is refused", () => {
    expect(readSettings(blocked, false)).toEqual(DEFAULT_SETTINGS);
  });
});

describe("DeviceSettings", () => {
  it("writes only the settings that change and tells every listener until it stops", () => {
    const entries = new Map<string, string>();
    const settings = new DeviceSettings(stored(entries), false);
    const listener = vi.fn();
    const off = settings.onChange(listener);
    const quiet: Settings = { ...DEFAULT_SETTINGS, musicVolume: 0, muted: true };
    settings.set(quiet);
    expect(settings.current).toEqual(quiet);
    expect(listener).toHaveBeenCalledWith(quiet);
    expect(Object.fromEntries(entries)).toEqual({
      [SETTINGS_KEYS.musicVolume]: "0",
      [SETTINGS_KEYS.muted]: "on",
    });
    off();
    settings.set(DEFAULT_SETTINGS);
    expect(listener).toHaveBeenCalledOnce();
    expect(new DeviceSettings(stored(entries), true).current).toEqual({
      ...DEFAULT_SETTINGS,
      reducedMotion: true,
    });
  });

  it("keeps a change in memory where storage is refused", () => {
    const settings = new DeviceSettings(blocked, false);
    settings.set({ ...DEFAULT_SETTINGS, sfxVolume: 0.1 });
    expect(settings.current.sfxVolume).toBe(0.1);
  });
});
