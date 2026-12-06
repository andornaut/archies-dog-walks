// The settings card's own rules in the HTML interface's stylesheet (uiStyle.ts): its rows, each
// a control that shows cyan focus and press, as a Pet shop row does (Highlight in forced colours),
// from Game Kit's theme state slots set
// once on .adw-row and once in forced colours; and every content separator's colour
// (tan, CanvasText in forced colours). Settings' and Cheats' rows are Game Kit form rows (kit
// buttons, whose own focus fill the face replaces) in kit lists that place them: switch rows,
// and Settings' volume rows, kit sliders, which fill only on focus. The kit's icon slot, value stack and lane
// paint over the row's face.
export const SETTINGS_STYLE = `
.adw-row{position:relative;box-sizing:border-box;pointer-events:auto;outline:none;cursor:pointer;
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
.adw-settings-graphics .adw-settings-copy{position:relative;display:inline-grid;place-items:center;
  box-sizing:border-box;max-width:100%;pointer-events:auto}
.adw-settings-copy .ui-control-label::after{content:"";position:absolute;
  --adw-copy-underline-extra:calc(var(--adw-copy-underline-height) * var(--adw-copy-underline-focus,0));
  left:var(--adw-copy-underline-left);
  top:calc(var(--adw-copy-underline-top) - var(--adw-copy-underline-extra));
  width:var(--adw-copy-underline-width);
  height:calc(var(--adw-copy-underline-height) + var(--adw-copy-underline-extra,0px));background:currentColor}
.adw-settings-graphics .adw-settings-copy:is(:focus-visible,[data-ui-pressed]){
  color:var(--adw-ink)}
.adw-settings-graphics .adw-settings-copy:focus-visible{
  --adw-copy-underline-focus:1;outline:none}
.adw-settings-graphics .adw-settings-copy:focus-visible>.ui-button-face{
  forced-color-adjust:auto;background:transparent;color:inherit}
.adw-settings-graphics .adw-settings-copy:focus-visible>.ui-button-face>[aria-hidden=true]{opacity:1}
.adw-settings-graphics .game-kit-graphics-status{position:relative;height:100%}
.adw-settings-graphics .game-kit-graphics-status:has(textarea:not([hidden])) .game-kit-graphics-row{visibility:hidden}
.adw-settings-graphics .game-kit-graphics-status>[role=status]:not(:empty){
  display:block;position:absolute;left:0;top:0;width:100%}
.adw-settings-graphics textarea{position:absolute;bottom:0;left:0;box-sizing:border-box;
  width:100%;resize:none;pointer-events:auto}
.adw-row:focus-visible{z-index:1}
.adw-row.ui-form-row{background-color:transparent!important}
.adw-row{--ui-colour-button-focus-face:var(--adw-cyan);--ui-colour-button-pressed-face:var(--adw-cyan);
  --ui-colour-button-pressed-text:var(--adw-ink)}
@media (forced-colors:active){
  .adw-settings-copy .ui-control-label::after{forced-color-adjust:none;background:CanvasText}
  .adw-row{--ui-colour-button-focus-face:Highlight;--ui-colour-button-focus-text:HighlightText;
    --ui-colour-button-pressed-face:Highlight;--ui-colour-button-pressed-text:HighlightText}
  .adw-row:not(.adw-standard-button):is(:focus-visible,[data-ui-pressed]:not([role=slider])),
  .adw-row:not(.adw-standard-button):is(:focus-visible,[data-ui-pressed]:not([role=slider])) *{
    forced-color-adjust:none}
  .adw-row:not(.adw-standard-button):focus-visible .adw-text{color:var(--ui-colour-button-focus-text)!important}
}
.adw-row:focus-visible>.adw-row-face{background-color:var(--ui-colour-button-focus-face)!important}
.adw-row:not([role=slider],[aria-disabled="true"],.adw-standard-button)[data-ui-pressed]>.adw-row-face{
  background-color:var(--ui-colour-button-pressed-face)!important}
.adw-row:not([role=slider],[aria-disabled="true"],.adw-standard-button)[data-ui-pressed] .adw-text{
  color:var(--ui-colour-button-pressed-text)!important}
.adw-row.ui-form-row:is(:focus-visible,[data-ui-pressed])>[aria-hidden="true"]{opacity:1}
.adw-separator{background:var(--adw-tan)}
@media (forced-colors:active){
  .adw-separator{forced-color-adjust:none;background-color:CanvasText!important}
}
`;
