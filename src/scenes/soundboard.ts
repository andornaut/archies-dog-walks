import { getOrInsertComputed } from "@andornaut/game-kit/runtime/maps";
import { Core, type Game, type Scene, Sound } from "phaser";

import {
  admitContactPlay,
  admitPlay,
  advanceDeck,
  clampVolume,
  effectiveVolumes,
  INITIAL_MIX,
  type Mix,
  type MusicDeck,
  NO_MUSIC,
  playMusic,
  type RecentPlays,
  settingsAllowSound,
  type SoundCue,
  soundKeyFor,
  soundKeysOf,
  stopAllMusic,
  trackVolume,
  type Volumes,
} from "../audio/index.ts";
import { type AudioKeeper, keepAudioRunning } from "../pwa/index.ts";
import type { DeviceSettings, Settings } from "../save/index.ts";
import { deviceSettingsOf } from "./sceneSettings.ts";

// Every concrete sound class (Web Audio, HTML5 audio, no audio) has setVolume; BaseSound does not.
type AdjustableSound = Sound.BaseSound & { setVolume(value: number): unknown };

// The game's one sound player, shared by every scene so the music outlives scene changes.
// A key that did not load is skipped and logged once; no method throws.
class Soundboard {
  private readonly audio: AudioKeeper<AudioContext>;
  private readonly game: Game;
  private mix: Mix = INITIAL_MIX;
  private music: MusicDeck = NO_MUSIC;
  private readonly musicSounds = new Map<string, AdjustableSound>();
  private recentPlays: RecentPlays = {};
  private readonly reportedKeys = new Set<string>();

  constructor(settings: DeviceSettings, game: Game) {
    this.game = game;
    this.audio = this.audioKeeper();
    const apply = ({ musicVolume, muted, sfxVolume }: Settings) => {
      this.setVolumes({ music: musicVolume, sfx: sfxVolume });
      this.setMuted(muted);
    };
    apply(settings.current);
    game.events.once(Core.Events.DESTROY, settings.onChange(apply));
    game.events.once(Core.Events.DESTROY, () => this.audio.dispose());
    game.events.on(Core.Events.STEP, (_time: number, delta: number) => this.step(delta));
    game.events.on(Core.Events.HIDDEN, () => this.setHidden(true));
    game.events.on(Core.Events.VISIBLE, () => this.setHidden(false));
  }

  play(cue: SoundCue): void {
    this.playWithAdmission(admitPlay, cue);
  }

  playContact(cue: SoundCue): void {
    this.playWithAdmission(admitContactPlay, cue);
  }

  // Plays cue at the effects volume as set, in a paused walk too, so the player hears their pick.
  playSample(cue: SoundCue): void {
    this.playWithAdmission(admitPlay, cue, { ...this.mix, paused: false });
  }

  private playWithAdmission(admit: typeof admitPlay, cue: SoundCue, mix = this.mix): void {
    this.guard(`play ${cue}`, () => {
      const volume = effectiveVolumes(mix).sfx;
      if (volume <= 0) {
        return;
      }
      const key = soundKeyFor((candidate) => this.game.cache.audio.exists(candidate), cue);
      if (key === undefined) {
        const keys = soundKeysOf(cue).join(" or ");
        this.reportOnce(cue, `Sound ${keys} did not load; playing nothing in its place.`);
        return;
      }
      const { admitted, recent } = admit(this.recentPlays, cue, this.game.loop.now);
      this.recentPlays = recent;
      if (admitted) {
        this.game.sound.play(key, { volume });
      }
    });
  }

  // Fades in key's loop, fading out any other loop. A key that did not load changes nothing, so
  // the loop playing goes on.
  playMusic(key: string): void {
    this.guard("play music", () => {
      if (!this.game.cache.audio.exists(key)) {
        this.reportOnce(key, `Sound ${key} did not load; the music playing goes on.`);
        return;
      }
      this.music = playMusic(key, this.music);
      const sound = this.musicSoundOf(key);
      if (!sound.isPlaying) {
        sound.play({ loop: true, volume: 0 });
      }
      this.applyMusicVolume();
    });
  }

  stopMusic(): void {
    this.guard("stop music", () => {
      this.music = stopAllMusic(this.music);
      this.applyMusicVolume();
    });
  }

  setVolumes(volumes: Volumes): void {
    const clamped = { music: clampVolume(volumes.music), sfx: clampVolume(volumes.sfx) };
    this.updateMix({ volumes: clamped });
    this.audio.resume();
  }

  private setHidden(hidden: boolean): void {
    this.updateMix({ hidden });
  }

  // Unmuting is a tap in the settings, so its gesture resumes a context left stopped while muted.
  setMuted(muted: boolean): void {
    this.updateMix({ muted });
    this.audio.resume();
  }

  setPaused(paused: boolean): void {
    this.updateMix({ paused });
  }

  private updateMix(change: Partial<Mix>): void {
    this.guard("update the mix", () => {
      this.mix = { ...this.mix, ...change };
      this.applyMusicVolume();
    });
  }

  fading(): boolean {
    return this.music.some(({ state }) => state.kind === "fading");
  }

  private step(deltaMs: number): void {
    if (!this.fading()) {
      return;
    }
    this.guard("fade music", () => {
      const { deck, ended } = advanceDeck(deltaMs, this.music);
      this.music = deck;
      this.applyMusicVolume();
      for (const key of ended) {
        this.musicSounds.get(key)?.stop();
      }
    });
  }

  private applyMusicVolume(): void {
    for (const track of this.music) {
      this.musicSounds.get(track.key)?.setVolume(trackVolume(this.mix, track));
    }
  }

  // Each loop's sound, added on first play and kept for the next.
  private musicSoundOf(key: string): AdjustableSound {
    return getOrInsertComputed(
      key,
      () => this.game.sound.add(key) as AdjustableSound,
      this.musicSounds,
    );
  }

  // Phaser unlocks Web Audio on the first gesture, but a phone can stop the context again (a
  // call, Siri, switching apps), and iOS can leave it interrupted after Phaser's own resume on
  // return. So each return to the foreground and each later gesture resume a suspended or
  // interrupted context (the kit's keepAudioRunning) while the settings allow sound; a game the
  // settings silence leaves its context stopped.
  private audioKeeper(): AudioKeeper<AudioContext> {
    return keepAudioRunning(
      {
        allowed: () => settingsAllowSound(this.mix),
        onResumeError: (error) =>
          this.reportOnce("resume", "The audio context did not resume.", error),
        source: {
          get: () => {
            const { sound } = this.game;
            return sound instanceof Sound.WebAudioSoundManager ? sound.context : undefined;
          },
          kind: "existing",
        },
        visibility: document,
      },
      window,
    );
  }

  private guard(action: string, run: () => void): void {
    try {
      run();
    } catch (error) {
      this.reportOnce(action, `Sound failed to ${action}.`, error);
    }
  }

  private reportOnce(id: string, message: string, error?: unknown): void {
    if (this.reportedKeys.has(id)) {
      return;
    }
    this.reportedKeys.add(id);
    console.warn(message, ...(error === undefined ? [] : [error]));
  }
}

const soundboards = new WeakMap<Game, Soundboard>();

// The game's soundboard, made on first use.
export function soundboardOf(scene: Scene): Soundboard {
  return getOrInsertComputed(
    scene.game,
    () => new Soundboard(deviceSettingsOf(scene), scene.game),
    soundboards,
  );
}

// Whether game's music is fading, which the game loop steps.
export function musicFading(game: Game): boolean {
  return soundboards.get(game)?.fading() ?? false;
}
