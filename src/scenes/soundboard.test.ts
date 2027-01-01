import type { Scene } from "phaser";
import { expect, it, vi } from "vitest";

import { DEFAULT_SETTINGS } from "../save/settings.ts";
import { soundboardOf } from "./soundboard.ts";

vi.mock("phaser", () => ({ Core: { Events: {} }, Sound: { WebAudioSoundManager: class {} } }));
vi.mock("../pwa/index.ts", () => ({
  keepAudioRunning: () => ({ dispose: vi.fn(), resume: vi.fn() }),
}));

it.each([
  [false, 0.35],
  [true, undefined],
])("samples the effects volume over a paused walk, with Sound off %s", (muted, volume) => {
  vi.stubGlobal("document", {});
  vi.stubGlobal("window", {});
  const play = vi.fn();
  const settings = {
    current: { ...DEFAULT_SETTINGS, muted, sfxVolume: 0.35 },
    onChange: () => () => undefined,
  };
  const game = {
    cache: { audio: { exists: () => true } },
    events: { on: vi.fn(), once: vi.fn() },
    loop: { now: 0 },
    sound: { play },
  };
  const sound = soundboardOf({
    game,
    registry: { get: () => settings },
  } as unknown as Scene);
  sound.setPaused(true);
  sound.play("tip");
  expect(play).not.toHaveBeenCalled();
  sound.playSample("tip");
  expect(play.mock.calls).toEqual(volume === undefined ? [] : [["sfx-tip", { volume }]]);
  vi.unstubAllGlobals();
});
