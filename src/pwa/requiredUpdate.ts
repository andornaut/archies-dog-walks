import {
  createProgressState,
  type ProgressHandle,
} from "@andornaut/game-kit/runtime/progressState";
import type {
  RequiredUpdateState,
  UpdateProgress,
} from "@andornaut/game-kit/runtime/web/pwa/dom/launch";

// A newer-save requirement shows the shared loading line: the newer build's transfer fills it, and
// finding the build travels. "unavailable" shows no line; home shows the required-update notice.
export const requiredUpdateProgress = createProgressState();
let pending: ProgressHandle | undefined;

export function reportRequiredUpdate(state: RequiredUpdateState): void {
  if (state === "updating") {
    pending ??= requiredUpdateProgress.begin();
  } else {
    pending?.finish();
    pending = undefined;
  }
}

// Background staging reports nothing to the player; only a required update shows its bytes. An
// update that reuses every stored group transfers none and leaves the line travelling.
export function reportRequiredTransfer(progress: UpdateProgress): void {
  if (pending !== undefined && progress.phase === "transferring" && progress.totalBytes > 0) {
    pending.progress(progress.receivedBytes / progress.totalBytes);
  }
}
