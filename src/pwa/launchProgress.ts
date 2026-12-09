import { createProgressState } from "@andornaut/game-kit/runtime/progressState";
import { launchProgressSink } from "@andornaut/game-kit/runtime/web/pwa/dom/launch";

// The one loading run from a first install's download through boot's reads (the kit's
// LaunchProgress), a determinate value that the loading bar shows over every other load until
// boot hands over to the first screen.
export const launchProgress = createProgressState();

// The launch's reports as operations on launchProgress (the kit's launchProgressSink): the first
// report begins one, "ready" finishes it at 1, and a report after "ready" begins a new one. Boot's
// reads fill 95% of boot's part, and the run holds there, determinate, until boot.ready() at the
// first screen completes it.
export const launchSink = launchProgressSink(launchProgress, {
  afterReady: "reset",
  bootReadShare: 0.95,
});
