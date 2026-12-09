import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { followGameCameras } from "@andornaut/game-kit/runtime/view/phaser/cameraFit";
import {
  readCameraFit,
  type RenderFit,
  topCentredViewport,
} from "@andornaut/game-kit/runtime/view/renderScale";
import type { Game } from "phaser";

import { SCREEN_CONFIG } from "../data/index.ts";

const SCREEN: Readonly<Rect> = { ...SCREEN_CONFIG, x: 0, y: 0 };

// A camera's logical view, the whole screen unless setCameraView named a strip of it, at the
// fitted zoom in the screen's top-centred viewport. Scroll stays in logical pixels.
function placeWorldView(fit: RenderFit, view: Readonly<Rect> = SCREEN): { viewport: Rect } {
  const screen = topCentredViewport(fit);
  return {
    viewport: {
      height: view.height * fit.zoom,
      width: view.width * fit.zoom,
      x: screen.x + view.x * fit.zoom,
      y: screen.y + view.y * fit.zoom,
    },
  };
}

// The native scale manager owns backing/CSS size. Every scene camera is fitted to its unchanged
// logical view, once on creation and whenever that backing changes.
export function followWorldCameras(game: Game): () => void {
  return followGameCameras(
    { fit: (scale) => readCameraFit(SCREEN_CONFIG, scale), game },
    placeWorldView,
  ).dispose;
}
