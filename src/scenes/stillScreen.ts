import type { GameObjects, Scene, Time, Tweens } from "phaser";

import { TAP_BURST_SCENE_KEY } from "./sceneKeys.ts";

// Emitted on game.events when the game loop goes to sleep on a still screen.
export const LOOP_SLEPT_EVENT = "loop-slept";
// Emitted on game.events for a change to show that no input, load or resize announces, so a
// sleeping loop draws it.
export const FRAME_WANTED_EVENT = "frame-wanted";

// A scene the loop may sleep under. isStill says that nothing it shows moves on its own and
// nothing in its update waits on a clock, tweens, timers and loads aside (screenStill reads those).
export interface StillScene {
  isStill(): boolean;
}

// The parts of a scene that screenStill reads.
type RunningScene = Pick<Scene, "children" | "load" | "sys" | "time" | "tweens">;

// Whether the loop may sleep: every running scene declares itself still, and none has a tween or
// timer under way or a file loading. The tap burst layer always runs, so it counts as still with
// nothing in it. A scene that declares nothing keeps the loop running, as does no running scene.
export function screenStill(scenes: readonly RunningScene[]): boolean {
  if (scenes.some(({ load }) => load.isLoading())) {
    return false;
  }
  const running = scenes.filter(({ sys }) => sys.isActive());
  const screens = running.filter(({ sys }) => sys.settings.key !== TAP_BURST_SCENE_KEY);
  return (
    screens.length > 0 &&
    screens.every((scene) => declaresStill(scene) && scene.isStill()) &&
    running.every((scene) => !tweening(scene.tweens) && !timing(scene.time)) &&
    running.every((scene) => screens.includes(scene) || scene.children.length === 0)
  );
}

function declaresStill(scene: object): scene is StillScene {
  return "isStill" in scene;
}

function tweening(tweens: Tweens.TweenManager): boolean {
  return !tweens.paused && tweens.getTweens().some((tween) => !tween.isPaused());
}

// Phaser lists a clock's timers only in these fields, which its types leave out.
interface ClockTimers {
  readonly _active: readonly Time.TimerEvent[];
  readonly _pendingInsertion: readonly Time.TimerEvent[];
}

function timing(clock: Time.Clock): boolean {
  const { _active, _pendingInsertion } = clock as unknown as ClockTimers;
  return !clock.paused && [..._active, ..._pendingInsertion].some((timer) => !timer.paused);
}

// Whether any shown sprite among objects plays an animation of more than one frame.
export function anyAnimating(objects: readonly GameObjects.GameObject[]): boolean {
  return objects.some((object) => {
    if ("visible" in object && object.visible === false) {
      return false;
    }
    if ("list" in object) {
      return anyAnimating((object as GameObjects.Container).list);
    }
    if (!("anims" in object)) {
      return false;
    }
    const { anims } = object as GameObjects.Sprite;
    return anims.isPlaying && !anims.isPaused && (anims.currentAnim?.frames.length ?? 0) > 1;
  });
}
