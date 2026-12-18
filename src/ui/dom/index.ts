// The public entry of src/ui/dom/: modules outside it import only this file.
export {
  bindGameForegroundInput,
  bindGameHoldAction,
  gameForegroundInput,
} from "./actionBinding.ts";
export {
  type DomArtSource,
  imageArt,
  imageNineSlice,
  sheetArt,
  type SheetArtPlace,
  sheetNineSlice,
} from "./artElements.ts";
export { type BodyScroll, bodyScrollbarPart } from "./bodyScrollbar.ts";
export {
  contentSeparatorPart,
  createContentSeparator,
  placeContentSeparator,
} from "./contentSeparator.ts";
export { cutDomArt } from "./domCuts.ts";
export { FOCUS_RING_ART_PIXELS } from "./focusRing.ts";
export {
  cutFrameProperties,
  placeFormRows,
  rowIcon,
  switchFrames,
  switchStatusCanvas,
} from "./formRows.ts";
export { mountFpsCounter } from "./fpsCounter.ts";
export {
  createGameButton,
  createGameCloseButton,
  createGameFormRow,
  setFocusRingBox,
} from "./gameButton.ts";
export { mountLaunchFailure } from "./launchFailure.ts";
export { type LoadingErrorView, mountLoadingError } from "./loadingError.ts";
export {
  guardNativeInput,
  mountModalLifecycle,
  type NativeGesture,
  revealPaint,
} from "./modalLifecycle.ts";
export { mountMuteControl } from "./muteControl.ts";
export {
  type CloseLabel,
  type DomQuestionPanel,
  type DomQuestionPanelInput,
} from "./nativeSurface.ts";
export { addTapBurst, artUrls, bindDialogKeys } from "./nativeSurfaceEffects.ts";
export {
  createNativeTopSection,
  type NativeTopSection,
  type NativeTopSectionConfig,
} from "./nativeTopSection.ts";
export { bindPanelFeedback, createPanelButton, type PanelPress } from "./panelButton.ts";
export {
  colourBox,
  type DomBox,
  type DomPart,
  fillPart,
  framedBoxPart,
  framedPart,
  framelessView,
  gridBoxPart,
  gridFillPart,
  panelFramePart,
  ringPart,
} from "./parts.ts";
export {
  backedTextPlaces,
  bodyLineInk,
  boundsAdvance,
  capRows,
  createTextLine,
  type DomTextBlock,
  type DomTextLine,
  inkEnd,
  namePillBoxes,
  placeBackedText,
  placeBox,
  placeFrame,
  placeListView,
  placeText,
  setBox,
  shownText,
  spokenText,
  textPlace,
  WEB_FONT_EM,
} from "./pixelLine.ts";
export { REFUSAL_RED, refusalPlaying, refuse } from "./refusal.ts";
export type { RequiredAsset } from "./requiredAssets.ts";
export { mountRoadBanner } from "./roadBanner.ts";
export {
  type DomSheetEntry,
  type DomSheetJson,
  loadedSheet,
  loadSheet,
  type SheetFrame,
  sheetFrame,
  sheetTagFrames,
  type TagFrame,
} from "./sheetFrames.ts";
export { type PillColours, textBlock } from "./textBlock.ts";
export { mountUiLayer, setUiLayer, type UiLayer, uiLayer } from "./uiLayer.ts";
export type { TopProgressBar as LoadingBar } from "@andornaut/game-kit/runtime/web/progress/dom/topProgressBar";
export {
  followModalUnderlay,
  refreshModalDim,
  setModalDimmed,
} from "@andornaut/game-kit/runtime/web/ui/dom/modalUnderlay";
