import {
  type FpsReadout,
  mountFpsReadout,
} from "@andornaut/game-kit/runtime/web/ui/dom/fpsReadout";

// How often the readout refreshes while shown.
export const FPS_COUNTER_INTERVAL_MS = 250;

// The readout's look: the palette's cream on ink at 85%, in a 12px monospace line.
const FPS_COUNTER_THEME = {
  fontFamily: "monospace",
  label: { lineHeight: 14.4, size: 12, weight: 400 },
  panel: "#181425d9",
  text: "#ead4aa",
} as const;

// The device setting that shows the counter, read at once and on every change.
export interface FpsCounterSettings {
  readonly current: { readonly fpsCounter: boolean };
  onChange(listener: () => void): () => void;
}

export interface FpsCounterContext {
  // The frames per second the game loop reports, such as game.loop.actualFps.
  readonly rate: () => number;
  readonly settings: FpsCounterSettings;
}

// Shows the frames per second as a whole number while the FPS counter setting is on, refreshed
// about four times a second, and hides it, its timer stopped, while off. A change to the setting
// applies at once. Game Kit places the readout at the window's bottom right over every layer.
// Told that the game loop sleeps, it shows Idle in place of the rate.
export function mountFpsCounter(context: FpsCounterContext): Omit<FpsReadout, "setVisible"> {
  const { rate, settings } = context;
  const readout = mountFpsReadout(
    {
      format: (fps) => `${fps} FPS`,
      intervalMs: FPS_COUNTER_INTERVAL_MS,
      sample: rate,
      theme: FPS_COUNTER_THEME,
    },
    document,
  );
  const show = () => readout.setVisible(settings.current.fpsCounter);
  const stopListening = settings.onChange(show);
  show();
  return {
    dispose: () => {
      stopListening();
      readout.dispose();
    },
    setLoopState: (state) => readout.setLoopState(state),
  };
}
