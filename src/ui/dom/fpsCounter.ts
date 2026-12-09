// The kit's ui.css sets the --ui-edge-offset-* the counter keeps clear of.
import "@andornaut/game-kit/runtime/web/ui/dom/ui.css";
import "./fpsCounter.css";

import { bindFpsReadout } from "@andornaut/game-kit/runtime/web/ui/dom/fpsReadout";

// How often the readout refreshes while shown.
export const FPS_COUNTER_INTERVAL_MS = 250;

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
// applies at once. Returns a function that removes the counter.
export function mountFpsCounter(context: FpsCounterContext, parent: HTMLElement): () => void {
  const { rate, settings } = context;
  const view = parent.ownerDocument.createElement("div");
  view.className = "adw-fps-counter";
  view.setAttribute("aria-hidden", "true");
  const readout = bindFpsReadout(
    {
      format: (fps) => `${fps} FPS`,
      intervalMs: FPS_COUNTER_INTERVAL_MS,
      sample: rate,
    },
    view,
  );
  const show = () => readout.setVisible(settings.current.fpsCounter);
  const stopListening = settings.onChange(show);
  parent.append(view);
  show();
  return () => {
    stopListening();
    readout.dispose();
    view.remove();
  };
}
