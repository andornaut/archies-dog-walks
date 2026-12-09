import { clamp01 } from "@andornaut/game-kit/runtime/numbers";
import { keysOf } from "@andornaut/game-kit/runtime/records";
import type { SessionStore } from "@andornaut/game-kit/runtime/web/save/dom/pageLocalStore";
import { decodeSwitch, encodeSwitch } from "@andornaut/game-kit/runtime/web/save/switchSetting";

// The device settings: the FPS counter, the two volumes, mute and reduced motion. Each is kept in localStorage
// under its own key, apart from the versioned save, so a save reset leaves them as they are. A
// setting with no stored value, or one that cannot be read, takes its default; until the player
// sets reduced motion, it follows the device's reduced-motion preference.
export interface Settings {
  // Shows the frames per second over the game, a dev readout.
  fpsCounter: boolean;
  musicVolume: number;
  // Silences all sound without changing the volumes.
  muted: boolean;
  reducedMotion: boolean;
  sfxVolume: number;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  fpsCounter: false,
  musicVolume: 0.45,
  muted: false,
  reducedMotion: false,
  sfxVolume: 0.8,
};

export const SETTINGS_KEYS: Readonly<Record<keyof Settings, string>> = {
  fpsCounter: "archies-dog-walks.fps-counter",
  musicVolume: "archies-dog-walks.music-volume",
  muted: "archies-dog-walks.muted",
  reducedMotion: "archies-dog-walks.reduced-motion",
  sfxVolume: "archies-dog-walks.sfx-volume",
};

const SETTING_NAMES = keysOf(SETTINGS_KEYS);

// A volume from its stored value, from 0 to 1, or undefined when there is none or it is not one.
export function decodeVolume(stored: string | null): number | undefined {
  const volume = stored === null || stored.trim() === "" ? Number.NaN : Number(stored);
  return Number.isFinite(volume) ? clamp01(volume) : undefined;
}

// A setting's stored value: a switch as on or off (the kit's switch codec), a volume as its number.
export function encodeSetting(value: boolean | number): string {
  return typeof value === "boolean" ? encodeSwitch(value) : String(value);
}

// The settings as stored, each missing one at its default, reduced motion at the device's
// preference. Where the browser blocks site data, the store reads nothing and writes nothing
// (the kit's never-throwing SessionStore): a setting then takes its default, and a change lasts
// only until the page reloads.
export function readSettings(storage: SessionStore, prefersReducedMotion: boolean): Settings {
  const switchOf = (setting: "fpsCounter" | "muted" | "reducedMotion", fallback: boolean) =>
    decodeSwitch(storage.read(SETTINGS_KEYS[setting])) ?? fallback;
  const volumeOf = (setting: "musicVolume" | "sfxVolume") =>
    decodeVolume(storage.read(SETTINGS_KEYS[setting])) ?? DEFAULT_SETTINGS[setting];
  return {
    fpsCounter: switchOf("fpsCounter", DEFAULT_SETTINGS.fpsCounter),
    musicVolume: volumeOf("musicVolume"),
    muted: switchOf("muted", DEFAULT_SETTINGS.muted),
    reducedMotion: switchOf("reducedMotion", prefersReducedMotion),
    sfxVolume: volumeOf("sfxVolume"),
  };
}

// Writes each setting that differs between before and after under its own key, so a setting the
// player never changed keeps following its default.
export function writeSettings(storage: SessionStore, before: Settings, after: Settings): void {
  for (const setting of SETTING_NAMES) {
    if (before[setting] !== after[setting]) {
      storage.write(SETTINGS_KEYS[setting], encodeSetting(after[setting]));
    }
  }
}

type SettingsListener = (settings: Settings) => void;

// The settings for this page's life: read once, changed in memory at once and written key by
// key, each change told to every listener.
export class DeviceSettings {
  private readonly listeners = new Set<SettingsListener>();
  private readonly storage: SessionStore;
  private settings: Settings;

  constructor(storage: SessionStore, prefersReducedMotion: boolean) {
    this.storage = storage;
    this.settings = readSettings(storage, prefersReducedMotion);
  }

  get current(): Settings {
    return this.settings;
  }

  set(settings: Settings): void {
    writeSettings(this.storage, this.settings, settings);
    this.settings = { ...settings };
    for (const listener of this.listeners) {
      listener(this.settings);
    }
  }

  setMuted(muted: boolean): void {
    this.set({ ...this.current, muted });
  }

  // Returns a function that stops listening.
  onChange(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
