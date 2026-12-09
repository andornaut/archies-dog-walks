// The public entry of src/input/: modules outside it import only this file.
export { type GestureAction, swipeDirection } from "./gestures.ts";
export { exceedsSlop, type HoldPress, moveHold, releaseHold, startHold, tickHold } from "./hold.ts";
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
export {
  dragScroll,
  isDragging,
  LIST_FLING,
  type ListScroll,
  listScroll,
  pageKeyScroll,
  pressScroll,
  releaseScroll,
  resizeScroll,
  scrollBy,
  scrollMax,
  type ScrollRule,
  scrollToShow,
  stepScroll,
  wheelScroll,
} from "./listScroll.ts";
export { followOnePress } from "./onePress.ts";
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
export { pressDown, pressUp, type TargetPress } from "./targetPress.ts";
export { lostTouches } from "./touches.ts";
export {
  type FocusDirection,
  foregroundDirection as focusDirectionForKey,
} from "@andornaut/game-kit/runtime/ui/focusKeys";
