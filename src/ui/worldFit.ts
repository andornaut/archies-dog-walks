import type { Point, Rect } from "@andornaut/game-kit/runtime/rect";
import {
  type CameraFitScale,
  readCameraFit,
  type RenderFit,
  topCentredViewport,
} from "@andornaut/game-kit/runtime/view/renderScale";

import { SCREEN_CONFIG } from "../data/index.ts";

const installed = new WeakSet<object>();

// Native backing coordinates apply only after this game's device-resolution bridge owns scale.
export function ownDeviceFit(scale: object): () => void {
  installed.add(scale);
  return () => installed.delete(scale);
}

export function deviceFitOwned(scale: object): boolean {
  return installed.has(scale);
}

// A backing point in logical screen pixels: the screen stays top-aligned and horizontally
// centred in the native backing (topCentredViewport).
export function logicalWorldPoint(fit: RenderFit, point: Point): Point {
  const view = topCentredViewport(fit);
  return { x: (point.x - view.x) / fit.zoom, y: (point.y - view.y) / fit.zoom };
}

// The HTML layer uses the camera's actual logical view, excluding the native canvas's bars.
// box is the unturned canvas layout rect relative to the page body, supplied by the UI layer.
export function worldViewBox(scale: CameraFitScale, box: Rect): Rect {
  const fit = readCameraFit(SCREEN_CONFIG, scale);
  const view = topCentredViewport(fit);
  return {
    height: (view.height * box.height) / fit.backing.height,
    width: (view.width * box.width) / fit.backing.width,
    x: box.x + (view.x * box.width) / fit.backing.width,
    y: box.y,
  };
}

// A zoomed scene rect clipped to its camera. Readback uses backing pixels; the restored
// texture's placement and size stay in the scene's logical coordinates.
export function shownWorldRect(
  camera: Rect & { readonly scrollX: number; readonly scrollY: number; readonly zoom?: number },
  rect: Rect,
): { readonly canvas: Rect; readonly world: Rect } | undefined {
  const zoom = camera.zoom ?? 1;
  const left = Math.ceil(Math.max(camera.x + (rect.x - camera.scrollX) * zoom, camera.x));
  const top = Math.ceil(Math.max(camera.y + (rect.y - camera.scrollY) * zoom, camera.y));
  const right = Math.floor(
    Math.min(camera.x + (rect.x + rect.width - camera.scrollX) * zoom, camera.x + camera.width),
  );
  const bottom = Math.floor(
    Math.min(camera.y + (rect.y + rect.height - camera.scrollY) * zoom, camera.y + camera.height),
  );
  if (right <= left || bottom <= top) {
    return undefined;
  }
  const canvas = { height: bottom - top, width: right - left, x: left, y: top };
  return {
    canvas,
    world: {
      height: canvas.height / zoom,
      width: canvas.width / zoom,
      x: (left - camera.x) / zoom + camera.scrollX,
      y: (top - camera.y) / zoom + camera.scrollY,
    },
  };
}
