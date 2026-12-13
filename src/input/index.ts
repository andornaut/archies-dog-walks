// The public entry of src/input/: modules outside it import only this file.
export { type GestureAction, swipeDirection } from "./gestures.ts";
export { holdRule, TILE_SLOP_PX } from "./holdRule.ts";
export {
  cardNumberForKey,
  isConfirmKey,
  isExitKey,
  isForegroundConfirmKey,
  isHelpKey,
  isMuteKey,
  isPauseKey,
  laneDirectionForKey,
  menuKeyActs,
  nativeButtonKeyAllowed,
  sceneKeyAllowed,
  walkKeyAction,
} from "./keyBindings.ts";
export { keyNumbersShown, noteKeyPress, withKeyNumber } from "./keyNumbers.ts";
export { openGuard } from "./openGuard.ts";
export { screenArea } from "./outsideTap.ts";
export { walkPagePoint } from "./pageTap.ts";
export {
  idleTrack,
  type PointerPhase,
  type PointerSample,
  type PointerTrack,
  type Press,
  type PressMode,
  tickTrack,
  type TrackContext,
  trackPointer,
} from "./pointerTracking.ts";
export { tapGuardMs } from "./tapGuard.ts";
export { lostTouches } from "./touches.ts";
