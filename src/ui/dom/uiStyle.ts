import { SLICES } from "../../data/index.ts";
import { REFUSAL_STYLE } from "./refusal.ts";
import { SETTINGS_STYLE } from "./settingsStyle.ts";

// The HTML interface's stylesheet. A screen's root is sized in device pixels and scaled onto the
// page's device grid (gridTransform), so its CSS px are device pixels. Lengths are the layer's
// custom properties, which uiLayer.ts sets in whole art pixels (--adw-slice-<n> for n art pixels,
// each artPixel device pixels), colours the palette's (--adw-<name>) and art the hashed files'
// URLs (--adw-<key>); parts are placed inline in device pixels. A frame's colour shows only while
// its art has not loaded.

const px = (n: 1 | 2 | 3 | 4 | 5 | 8) => `var(--adw-slice-${n})`;

type NineSliceKey = "ui-detail-card" | "ui-panel" | "ui-quip";

function sliceWidths(key: NineSliceKey): string {
  const { bottom, left, right, top } = SLICES[key];
  return [top, right, bottom, left].map(px).join(" ");
}

// A nine-slice frame: the art cut by its SLICES, its edges drawn as wide as the layer's
// whole-device-pixel lengths for them.
export function nineSlice(key: NineSliceKey, art: string): string {
  const { bottom, left, right, top } = SLICES[key];
  const widths = sliceWidths(key);
  return `border-style:solid;border-color:transparent;border-width:${widths};
  border-image:var(--adw-${art}) ${top} ${right} ${bottom} ${left} fill / ${widths} stretch;
  background-clip:padding-box;image-rendering:pixelated`;
}

// A scrollbar's part: the art's end caps (its SLICES top and bottom) drawn whole and its middle
// stretched, with no side slices.
function capsSlice(key: "ui-scroll-thumb" | "ui-scroll-track"): string {
  const { bottom, top } = SLICES[key];
  const widths = `${px(top as 3)} 0 ${px(bottom as 3)} 0`;
  return `position:absolute;box-sizing:border-box;border-style:solid;border-color:transparent;
  border-width:${widths};border-image:var(--adw-${key}) ${top} 0 ${bottom} 0 fill / ${widths} stretch;
  image-rendering:pixelated`;
}

// A box's outline less a square cut long at each corner, its edges on whole pixels so none is
// blended.
const cutCorners = (cut: string) =>
  [
    [cut, "0"],
    [`calc(100% - ${cut})`, "0"],
    [`calc(100% - ${cut})`, cut],
    ["100%", cut],
    ["100%", `calc(100% - ${cut})`],
    [`calc(100% - ${cut})`, `calc(100% - ${cut})`],
    [`calc(100% - ${cut})`, "100%"],
    [cut, "100%"],
    [cut, `calc(100% - ${cut})`],
    ["0", `calc(100% - ${cut})`],
    ["0", cut],
    [cut, cut],
  ]
    .map(([x, y]) => `${x} ${y}`)
    .join(",");

// The display letters' ink ring (the fill grown a pixel, 8-neighbour), then their dred shadow (the
// ring moved 1 and 2 pixels down and right, less what the fill and ring cover), each step
// --adw-k, a font pixel; the first listed paints on top, so the ring covers the shadow.
const DISPLAY_RING = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;
const DISPLAY_DROP = [
  [2, 0],
  [0, 2],
  [2, 1],
  [1, 2],
  [2, 2],
  [3, 1],
  [1, 3],
  [3, 2],
  [2, 3],
  [3, 3],
] as const;
const DISPLAY_SHADOW = [
  ...DISPLAY_RING.map(([x, y]) => [x, y, "var(--adw-ink)"] as const),
  ...DISPLAY_DROP.map(([x, y]) => [x, y, "var(--adw-darkRed)"] as const),
]
  .map(([x, y, colour]) => `calc(${x} * var(--adw-k)) calc(${y} * var(--adw-k)) 0 ${colour}`)
  .join(",");

export const UI_STYLE = `
.adw-dialog{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;outline:none}
/* A dialog takes the focus only as its fallback target: a key that focuses it shows Game Kit's
   focus ring inside its edge, as the kit's modal card does, Highlight in forced colours. */
.adw-dialog:focus-visible{outline:calc(var(--ui-focus-ring-1-width,2) * 1px) solid
  var(--ui-focus-ring-1-colour,Highlight);outline-offset:calc(var(--ui-focus-ring-1-width,2) * -1px)}
@media (forced-colors:active){.adw-dialog:focus-visible{outline-color:Highlight}}
/* CLEANUP (added 2026-12-09): remove once Game Kit draws the focus ring on a focusable scroll
   region (Kit request: region focus ring). Until then the Help body and the end screen's owner
   rows draw it here, inside their edge, Highlight in forced colours. */
.adw-help-body:focus-visible,.adw-scroll-viewport:focus-visible{
  outline:calc(var(--ui-focus-ring-1-width,2) * 1px) solid var(--ui-focus-ring-1-colour,Highlight);
  outline-offset:calc(var(--ui-focus-ring-1-width,2) * -1px)}
@media (forced-colors:active){
  .adw-help-body:focus-visible,.adw-scroll-viewport:focus-visible{outline-color:Highlight}}
.adw-dialog[hidden]{display:none}
/* A display mirror's screen, sized to the canvas: what changes in it lays out, styles and paints
   inside it alone. */
.adw-mirror{contain:strict}
.adw-rim,.adw-panel,.adw-card,.adw-plate,.adw-button,.adw-close{position:absolute;box-sizing:border-box;
  pointer-events:auto}
/* The rim leaves out its corner pixels, following the panel's cut corners. */
.adw-rim{background:var(--adw-tan);clip-path:polygon(${cutCorners(px(1))})}
/* A ui-panel, and a plate (celebrationStyle.ts) that passes its presses through to the canvas. */
.adw-panel,.adw-plate-frame{${nineSlice("ui-panel", "ui-panel")};background-color:var(--adw-cream)}
.adw-card{background-color:var(--adw-cream)}
.adw-card:not(.ui-frame){${nineSlice("ui-detail-card", "ui-detail-card")}}
.adw-card.ui-frame{--ui-frame-image:var(--adw-ui-detail-card-image);
  --ui-frame-slice:var(--adw-ui-detail-card-slice);--ui-frame-width:${sliceWidths("ui-detail-card")};
  border-color:transparent;background-clip:padding-box}
.adw-plate{background:var(--adw-tan)}
/* A panel that takes no presses: every press goes through to the canvas. */
.adw-dialog.adw-passive *,.adw-dialog.adw-inert *{pointer-events:none}
/* A page's frame (src/home/dom/page.ts) takes presses only on its controls, and leaves touch panning
   to them, as a dialog does. */
.adw-page{pointer-events:none;touch-action:auto}
.adw-page.adw-inert *{pointer-events:none}
/* A detail card's framed boxes, art and name pills; --adw-cut is a pill's snapped corner. */
.adw-framed,.adw-art,.adw-pill{position:absolute;box-sizing:border-box;pointer-events:none}
.adw-framed{left:0;top:0}
.adw-art{background-repeat:no-repeat;background-size:100% 100%;image-rendering:pixelated}
.adw-pill{clip-path:polygon(${cutCorners("var(--adw-cut)")})}
.adw-lines{position:absolute;left:0;top:0;margin:0;font:inherit}
/* A panel's title comes first in its dialog and paints over the parts after it. */
.adw-panel-title{z-index:1}
.adw-text{position:absolute;margin:0;white-space:pre;letter-spacing:0;
  font-kerning:normal;font-synthesis:none;font-variant-ligatures:none;font-weight:400;
  -webkit-font-smoothing:none;pointer-events:none}
.adw-font-body{font-family:"ADW Body"}
.adw-font-title{font-family:"ADW Title"}
.adw-font-display{font-family:"ADW Display";text-shadow:${DISPLAY_SHADOW}}
.adw-face,.adw-close-face,.adw-close-glyph{position:absolute;box-sizing:border-box;pointer-events:none}
/* A list's view: its content clipped to it, over the whole screen unless placed, and moved up by its
   scroll. */
.adw-clip,.adw-scrolled{position:absolute;pointer-events:none}
.adw-clip{left:0;top:0;width:100%;height:100%;overflow:hidden}
.adw-scroll-track{${capsSlice("ui-scroll-track")}}
.adw-scroll-thumb{${capsSlice("ui-scroll-thumb")}}
/* fx-tap's 4 frames side by side, 60ms each; --adw-burst is the burst's snapped side. */
.adw-burst{position:absolute;pointer-events:none;background:var(--adw-fx-tap) 0 0/400% 100%;
  image-rendering:pixelated;animation:adw-burst 240ms steps(4) forwards}
@keyframes adw-burst{to{background-position-x:calc(var(--adw-burst) * -4)}}
${SETTINGS_STYLE}

${REFUSAL_STYLE}`;
