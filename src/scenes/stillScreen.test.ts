import { expect, it } from "vitest";

import { TAP_BURST_SCENE_KEY } from "./sceneKeys.ts";
import { anyAnimating, screenStill } from "./stillScreen.ts";

type Running = Parameters<typeof screenStill>[0][number];

interface Fake {
  readonly active?: boolean;
  readonly children?: number;
  readonly clockPaused?: boolean;
  readonly key?: string;
  readonly loading?: boolean;
  // Left out: the scene declares nothing.
  readonly still?: boolean;
  readonly timers?: readonly { paused: boolean }[];
  readonly tweens?: readonly { paused: boolean }[];
  readonly tweensPaused?: boolean;
}

function scene(fake: Fake): Running {
  return {
    children: { length: fake.children ?? 1, list: [] },
    load: { isLoading: () => fake.loading ?? false },
    sys: { isActive: () => fake.active ?? true, settings: { key: fake.key ?? "menu" } },
    time: { _active: [], _pendingInsertion: fake.timers ?? [], paused: fake.clockPaused ?? false },
    tweens: {
      getTweens: () => (fake.tweens ?? []).map(({ paused }) => ({ isPaused: () => paused })),
      paused: fake.tweensPaused ?? false,
    },
    ...(fake.still === undefined ? {} : { isStill: () => fake.still }),
  } as unknown as Running;
}

const going = [{ paused: false }];
const held = [{ paused: true }];
const clocksHeld = { clockPaused: true, tweensPaused: true };
const taps = (fake: Fake) => scene({ children: 0, key: TAP_BURST_SCENE_KEY, ...fake });

it.each<[string, boolean, readonly Running[]]>([
  ["a still screen", true, [scene({ still: true })]],
  [
    "a still screen over a paused one that moves",
    true,
    [scene({ still: true }), scene({ active: false, timers: going })],
  ],
  ["a still screen under no tap burst", true, [scene({ still: true }), taps({})]],
  ["held tweens and timers", true, [scene({ still: true, timers: held, tweens: held })]],
  [
    "tweens and timers on held clocks",
    true,
    [scene({ ...clocksHeld, still: true, timers: going, tweens: going })],
  ],
  ["no running scene", false, [scene({ active: false, still: true }), taps({})]],
  ["a scene that declares nothing", false, [scene({ still: true }), scene({})]],
  ["a scene that moves", false, [scene({ still: true }), scene({ still: false })]],
  ["a tween", false, [scene({ still: true, tweens: going })]],
  ["a timer", false, [scene({ still: true, timers: going })]],
  ["a tap burst", false, [scene({ still: true }), taps({ children: 1 })]],
  ["a timer on the tap burst layer", false, [scene({ still: true }), taps({ timers: going })]],
  [
    "a load under a paused scene",
    false,
    [scene({ still: true }), scene({ active: false, loading: true })],
  ],
])("%s: %s", (_, still, scenes) => {
  expect(screenStill(scenes)).toBe(still);
});

const PLAYING = { isPaused: false, isPlaying: true };
const sprite = (frames: number, anims: object = {}, visible = true) => ({
  anims: {
    currentAnim: { frames: Array.from({ length: frames }) },
    ...PLAYING,
    ...anims,
  },
  visible,
});

it.each<[string, boolean, object]>([
  ["a looping sprite", true, sprite(2)],
  ["a looping sprite in a container", true, { list: [sprite(2)], visible: true }],
  ["a looping sprite in a hidden container", false, { list: [sprite(2)], visible: false }],
  ["a hidden sprite", false, sprite(2, {}, false)],
  ["a one-frame animation", false, sprite(1)],
  ["a paused animation", false, sprite(2, { isPaused: true })],
  ["a finished animation", false, sprite(2, { isPlaying: false })],
  ["an image", false, { visible: true }],
])("animates for %s: %s", (_, animating, object) => {
  expect(anyAnimating([object] as unknown as Parameters<typeof anyAnimating>[0])).toBe(animating);
});
