// The settings card's own rules in the HTML interface's stylesheet (uiStyle.ts): its rows, each
// a control whose press fills cyan, as a Pet shop row's does (Highlight in forced colours), from
// Game Kit's theme state slots set once on .adw-row and once in forced colours; and every content
// separator's colour (tan, CanvasText in forced colours). Settings' and Cheats' rows are Game Kit
// form rows (kit buttons) in kit lists that place them: switch rows, and Settings' volume rows,
// kit sliders. Keyboard focus is Game Kit's focus ring outside a whole row, in a clip grown to
// hold it (placeRingRoom). The kit's icon slot, value stack and lane paint over the row's face.
export const SETTINGS_STYLE = `
.adw-row{position:relative;box-sizing:border-box;pointer-events:auto;cursor:pointer;
  touch-action:pan-y;-webkit-tap-highlight-color:transparent}
.adw-form-rows>.adw-row.ui-standard-button{position:relative}
.adw-row>:is(.ui-form-row-icon,.ui-form-row-value){position:relative}
.adw-row>.adw-row-face{width:100%;height:100%}
.adw-form-rows>.adw-row>.adw-standard-button-face{position:relative;inset:auto}
.adw-settings-rows,.adw-scroll-viewport{overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;
  pointer-events:auto;
  touch-action:pan-y;scrollbar-width:thin}
.adw-settings-graphics{overflow:visible;overscroll-behavior:contain;
  pointer-events:auto;touch-action:pan-y;text-align:center;color:var(--adw-darkBrown);
  line-height:1.2;overflow-wrap:anywhere}
.adw-settings-graphics .game-kit-graphics-row{position:relative;display:block!important}
.adw-settings-graphics .game-kit-graphics-copy{display:flex;align-items:flex-start;
  box-sizing:border-box;max-width:100%;white-space:pre;pointer-events:auto}
.adw-settings-graphics .game-kit-graphics-status{position:relative;height:100%}
/* Copy diagnostics rings its ink and underline, not its taller press area (setFocusRingBox). */
.adw-settings-graphics .game-kit-graphics-status .game-kit-graphics-copy.adw-focus-ring-box:focus-visible::after{
  inset:var(--adw-focus-ring-top) var(--adw-focus-ring-right) var(--adw-focus-ring-bottom)
    var(--adw-focus-ring-left)}
.adw-settings-graphics .game-kit-graphics-status:has(textarea:not([hidden])) .game-kit-graphics-row{visibility:hidden}
.adw-settings-graphics .game-kit-graphics-status>[role=status]:not(:empty){
  display:block;position:absolute;left:0;top:0;width:100%}
.adw-settings-graphics textarea{position:absolute;bottom:0;left:0;box-sizing:border-box;
  width:100%;resize:none;pointer-events:auto}
.adw-row:focus-visible{z-index:1}
/* A row the focus scrolls to comes fully into view with its focus ring outside it. */
:is(.adw-settings-rows,.adw-scroll-viewport) :is(button,[role=slider]){
  scroll-margin:calc(var(--ui-focus-ring-1-width,2) * 1px)}
.adw-row.ui-form-row{background-color:transparent!important}
.adw-row{--ui-colour-button-pressed-face:var(--adw-cyan);--ui-colour-button-pressed-text:var(--adw-ink)}
@media (forced-colors:active){
  .adw-row{--ui-colour-button-pressed-face:Highlight;--ui-colour-button-pressed-text:HighlightText}
  .adw-row:not(.adw-standard-button)[data-ui-pressed]:not([role=slider]),
  .adw-row:not(.adw-standard-button)[data-ui-pressed]:not([role=slider]) *{forced-color-adjust:none}
}
.adw-row:not([role=slider],[aria-disabled="true"],.adw-standard-button)[data-ui-pressed]>.adw-row-face{
  background-color:var(--ui-colour-button-pressed-face)!important}
.adw-row:not([role=slider],[aria-disabled="true"],.adw-standard-button)[data-ui-pressed] .adw-text{
  color:var(--ui-colour-button-pressed-text)!important}
@media (forced-colors:active){
  .adw-separator{forced-color-adjust:none;background-color:CanvasText!important}
}
`;
