import { type RefusalCue, refusalPose } from "@andornaut/game-kit/runtime/ui/refusal";

// A refused control's refusal cue: its labels red on alternate steps of stepMs, from the first,
// for steps steps, and the control shaken shake pixels right and back (yoyo), shakeMs each way,
// for as long.
export const REFUSE = {
  shake: 3,
  shakeMs: 40,
  shakeShape: "yoyo",
  stepMs: 80,
  steps: 4,
} as const satisfies RefusalCue;

// The whole pixels a refused control sits right of its place through one shake right and back,
// a linear move drawn at whole pixels (rounded): each step's start, as a fraction of the shake
// there and back, and its offset.
export function refuseShakeSteps(): { at: number; offset: number }[] {
  const { shake } = REFUSE;
  const out = Array.from({ length: shake }, (_, i) => ({
    at: (i + 0.5) / shake / 2,
    offset: i + 1,
  }));
  const back = Array.from({ length: shake }, (_, i) => ({
    at: 1 - (shake - i - 0.5) / shake / 2,
    offset: shake - i - 1,
  }));
  return [{ at: 0, offset: 0 }, ...out, ...back];
}

// How many times a refused control shakes right and back: as long as its labels flash.
export const REFUSE_SHAKES = (REFUSE.stepMs * REFUSE.steps) / (2 * REFUSE.shakeMs);

// Whether a refused control's labels are red elapsedMs into its refusal (Game Kit refusalPose):
// on its even steps, or throughout under reduced motion, as the scene-clocked controls and the
// DOM cue (refusal.ts) paint them.
export function refusalRed(reducedMotion: boolean, elapsedMs: number): boolean {
  return refusalPose(REFUSE, reducedMotion, elapsedMs)?.tinted ?? false;
}

// The whole pixels a refused control sits right of its place elapsedMs into its refusal, on the
// presenting scene's clock: the cue's shake (Game Kit refusalPose) rounded, or none under reduced
// motion.
export function refuseOffset(reducedMotion: boolean, elapsedMs: number): number {
  return Math.round(refusalPose(REFUSE, reducedMotion, elapsedMs)?.shake ?? 0);
}
