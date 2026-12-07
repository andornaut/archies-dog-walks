import "@andornaut/game-kit/runtime/web/ui/dom/controlPresentation.css";

import type { Point, Rect } from "@andornaut/game-kit/runtime/rect";
import {
  createPageDivider,
  setPageDivider,
} from "@andornaut/game-kit/runtime/web/ui/dom/controlPresentation";

import {
  artPixel,
  type DomScale,
  frameRect,
  gridRect,
  gridX,
  gridY,
  PALETTE,
  SEPARATOR,
} from "../index.ts";
import { setBox } from "./pixelLine.ts";

// Measured content already reserves the clearance. Snap the shared stroke to the art pixels.
export function createContentSeparator(doc: Document): HTMLElement {
  const element = createPageDivider(doc);
  element.classList.add("adw-framed", "adw-separator");
  element.setAttribute("aria-hidden", "true");
  setPageDivider({ colour: PALETTE.tan, thickness: SEPARATOR.height }, element);
  return element;
}

export function placeContentSeparator(
  scale: DomScale,
  context: { readonly origin: Point; readonly projection: "art" | "grid" },
  element: HTMLElement,
  rect: Rect,
): void {
  const box = (context.projection === "art" ? frameRect : gridRect)(scale, rect);
  setBox(element, {
    ...box,
    height: artPixel(scale),
    left: box.left - gridX(scale, context.origin.x),
    top: box.top - gridY(scale, context.origin.y),
  });
}

export function contentSeparatorPart(doc: Document, projection: "art" | "grid", rect: Rect) {
  const element = createContentSeparator(doc);
  return {
    element,
    place: (scale: DomScale) =>
      placeContentSeparator(scale, { origin: { x: 0, y: 0 }, projection }, element, rect),
  };
}
