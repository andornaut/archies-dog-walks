import type { EdgeBox, Rect } from "@andornaut/game-kit/runtime/rect";
import { followGameCameras } from "@andornaut/game-kit/runtime/view/phaser/cameraFit";
import { readCameraFit, type RenderFit } from "@andornaut/game-kit/runtime/view/renderScale";
import type { Game } from "phaser";

import { SCREEN_CONFIG } from "../data/index.ts";
import { onPageInsetsChange, pageInsets } from "../pwa/index.ts";
import { worldViewport } from "../ui/index.ts";

const SCREEN: Readonly<Rect> = { ...SCREEN_CONFIG, x: 0, y: 0 };

// A camera's logical view, the whole screen unless setCameraView named a strip of it, at the
// fitted zoom in the screen's viewport (worldViewport). Scroll stays in logical pixels.
function placeWorldView(
  insets: EdgeBox,
  fit: RenderFit,
  view: Readonly<Rect> = SCREEN,
): { viewport: Rect } {
  const screen = worldViewport(insets, fit);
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
// logical view, once on creation and whenever that backing or the page's safe-area insets change.
export function followWorldCameras(game: Game): () => void {
  const cameras = followGameCameras(
    { fit: (scale) => readCameraFit(SCREEN_CONFIG, scale), game },
    (fit, view) => placeWorldView(pageInsets(), fit, view),
  );
  const stopInsets = onPageInsetsChange(cameras.refresh);
  return () => {
    stopInsets();
    cameras.dispose();
  };
}
