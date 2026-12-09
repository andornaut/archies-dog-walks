import type { EdgeBox, Rect } from "@andornaut/game-kit/runtime/rect";
import {
  logicalView,
  type PlayArea,
  playView,
  safeInsets,
  viewScale,
} from "@andornaut/game-kit/runtime/view/playView";
import {
  type CameraFitScale,
  readCameraFit,
  type RenderFit,
  topCentredViewport,
} from "@andornaut/game-kit/runtime/view/renderScale";

import { SCREEN_CONFIG } from "../data/index.ts";

// The screen sits at the safe top: its top on the top safe-area inset rounded up to a whole game
// pixel, so a band of the page's ink sits above it under the cutout and the rest below; centred
// across.
const PLAY_AREA: PlayArea = { align: "safeTop", base: SCREEN_CONFIG };

// The screen in the logical view of a css box (CSS px) with the page frame's safe-area insets
// (CSS px), in game pixels: playView's game area.
function screenArea(insets: EdgeBox, css: Readonly<Pick<Rect, "height" | "width">>): Rect {
  const view = logicalView(SCREEN_CONFIG, css);
  return playView(PLAY_AREA, safeInsets(viewScale(SCREEN_CONFIG, css), insets), view);
}

// The screen's viewport in the canvas's device pixels: screenArea's top on the nearest device
// row, across as topCentredViewport places it. Without insets the screen sits at the backing's
// top.
export function worldViewport(insets: EdgeBox, fit: RenderFit): Rect {
  const { backing, r } = fit;
  const area = screenArea(insets, { height: backing.height / r, width: backing.width / r });
  return { ...topCentredViewport(fit), y: Math.round(area.y * fit.zoom) };
}

// The HTML layer uses the camera's actual logical view, excluding the canvas's bands. box is the
// unturned canvas layout rect relative to the page body, supplied by the UI layer.
export function worldViewBox(insets: EdgeBox, scale: CameraFitScale, box: Rect): Rect {
  const fit = readCameraFit(SCREEN_CONFIG, scale);
  const view = worldViewport(insets, fit);
  return {
    height: (view.height * box.height) / fit.backing.height,
    width: (view.width * box.width) / fit.backing.width,
    x: box.x + (view.x * box.width) / fit.backing.width,
    y: box.y + (view.y * box.height) / fit.backing.height,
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
