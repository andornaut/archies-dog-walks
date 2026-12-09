import { insetRect, type Rect } from "@andornaut/game-kit/runtime/rect";

import { type DomScale, gridRect, gridX, gridY } from "../index.ts";

// Keyboard focus's ring on every control, Game Kit's one band: cyan, this many art pixels thick
// directly outside the control's visible edge (setFocusRing in uiLayer.ts).
export const FOCUS_RING_ART_PIXELS = 2;

// rect with the focus ring outside it.
export function ringOuter(rect: Rect): Rect {
  return insetRect(-FOCUS_RING_ART_PIXELS, rect);
}

// Places a scrolling list's clip over view grown by the focus ring on every side, and its content
// moved in by as much, with as much room under its rows, so the ring outside a row at the list's
// edge stays inside the clip. contentHeight is the rows' height in device pixels.
export function placeRingRoom(
  scale: DomScale,
  parts: { readonly clip: HTMLElement; readonly content: HTMLElement },
  view: Rect,
  contentHeight: number,
): void {
  const outer = ringOuter(view);
  const box = gridRect(scale, outer);
  Object.assign(parts.clip.style, {
    height: `${box.height}px`,
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
  });
  const left = gridX(scale, view.x) - gridX(scale, outer.x);
  const top = gridY(scale, view.y) - gridY(scale, outer.y);
  Object.assign(parts.content.style, {
    height: `${contentHeight + top}px`,
    left: `${left}px`,
    top: `${top}px`,
    width: `${gridX(scale, view.x + view.width) - gridX(scale, view.x)}px`,
  });
}
