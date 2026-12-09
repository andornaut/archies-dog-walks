// Install error handling before importing the game's renderer and other modules.
import "./crash/index.ts";
import "@andornaut/game-kit/runtime/web/view/frameTurnPortraitGame.css";
import "@andornaut/game-kit/runtime/web/progress/dom/progressBar.css";
import "./main.css";
// The kit's DOM stylesheet styles the page's static .ui-visually-hidden text from first paint.
import "@andornaut/game-kit/runtime/web/ui/dom/ui.css";

import {
  createLayeredProgress,
  createProgressState,
} from "@andornaut/game-kit/runtime/progressState";
import { mountTopProgressBar } from "@andornaut/game-kit/runtime/web/progress/dom/topProgressBar";
import { trackInputModality } from "@andornaut/game-kit/runtime/web/ui/dom/focusModality";

import { SCREEN_CONFIG } from "./data/index.ts";
import { loadingProgress } from "./loadingProgress.ts";
import { launchGame, launchProgress, startLaunch } from "./pwa/index.ts";
import { mountLaunchFailure } from "./ui/dom/index.ts";
import { GAME_PROGRESS_STYLE, LOADING_TIMING, startupLoad, startupProgress } from "./ui/index.ts";

// The loading bar's height in CSS px, whatever the device pixel ratio, frame turn or renderer fit.
const LOADING_BAR_HEIGHT = 3;

// A screen's default control takes the focus with its ring only after keyboard input, and not at
// all on a touch device before any key (the kit's focusDefault).
trackInputModality(document);

// Module startup hands the same widget over to the game's real loading stream.
const nativeProgress = createProgressState();
const gameProgress = createLayeredProgress(globalThis, LOADING_TIMING, {
  background: loadingProgress,
  foreground: nativeProgress,
});
const startup = createLayeredProgress(globalThis, LOADING_TIMING, {
  background: gameProgress,
  foreground: startupProgress,
});
// The launch's one determinate run, a first install's download through boot's reads, shows over
// everything else until boot hands over.
const progress = createLayeredProgress(globalThis, LOADING_TIMING, {
  background: startup,
  foreground: launchProgress,
});
// Module startup's operation ends once the launch's run takes over, so the run's fade ends on
// the layers beneath rather than on startup's travelling segment.
launchProgress.subscribe(({ active }) => {
  if (active) {
    startupLoad.finish();
  }
});
// The one page-lifetime loading bar (the kit's mountTopProgressBar), mounted outside the turned
// body so it stays on the physical viewport's top. Only its width scales, to the viewport's.
// Three CSS rows carry the fill colours with no border taking their rows. main.css stacks it.
const loading = mountTopProgressBar(
  {
    className: "adw-loading-bar",
    frame: { height: LOADING_BAR_HEIGHT, width: SCREEN_CONFIG.width, x: 0, y: 0 },
    scale: "width",
    style: { ...GAME_PROGRESS_STYLE, border: 0 },
    timing: LOADING_TIMING,
  },
  progress,
  document.documentElement,
);

// The launch decides first: a first visit installs the complete build, so the game's modules,
// art and sounds then load from the installed build. Module download and renderer setup before
// the launch reports have no measurable denominator.
void launchGame(
  startLaunch(
    (retry) => mountLaunchFailure(retry, document.body),
    () => {
      startupLoad.finish();
      loading.dispose();
    },
  ),
  async () => {
    const { startGame } = await import("./main.ts");
    startGame({ loading, nativeProgress });
  },
).catch((error: unknown) => {
  startupLoad.finish();
  throw error;
});
