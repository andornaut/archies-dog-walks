import {
  addModalShade,
  onceBeforeRender,
} from "@andornaut/game-kit/runtime/view/phaser/modalShade";
import type { GameObjects, Scene } from "phaser";

import { SCREEN_LAYOUT } from "../layout/index.ts";
import { shownWorldRect } from "../ui/index.ts";
import { fitWorldCamera } from "../ui/phaser/index.ts";

// A modal shades the whole visible logical game frame, the world under the top bar and HUD
// included; native modal paint stays in its separate layer.
export function addRampDim(scene: Scene, onDrawn?: () => void): readonly GameObjects.Graphics[] {
  fitWorldCamera(scene, scene.cameras.main);
  const shown = shownWorldRect(scene.cameras.main, SCREEN_LAYOUT.screen);
  if (onDrawn !== undefined) {
    onceBeforeRender(scene, onDrawn);
  }
  return shown === undefined ? [] : [addModalShade(scene, shown.world)];
}
