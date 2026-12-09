import type { Point } from "@andornaut/game-kit/runtime/rect";
import { gameCamerasFollowed } from "@andornaut/game-kit/runtime/view/phaser/cameraFit";
import { readCameraFit, viewPoint } from "@andornaut/game-kit/runtime/view/renderScale";
import type { Input, Scene } from "phaser";

import { SCREEN_CONFIG } from "../../data/index.ts";
import { pageInsets } from "../../pwa/index.ts";
import { worldViewport } from "../../ui/index.ts";
import { canvasPressAllowed } from "./pressAdmission.ts";

export type LogicalPointer = Point &
  Readonly<Pick<Input.Pointer, "downTime" | "id" | "isDown" | "wasCanceled">>;

// DOM adapters already supply logical coordinates. Only native canvas events cross this
// boundary, in backing pixels; the native pointer remains unchanged for Phaser's own camera and
// hit testing. The screen sits in the backing at worldViewport, so a press on the bands above and
// below it gives a point outside the screen.
export function logicalPoint(scene: Pick<Scene, "scale">, point: Point): Point {
  if (!gameCamerasFollowed(scene.scale)) {
    return point;
  }
  const fit = readCameraFit(SCREEN_CONFIG, scene.scale);
  return viewPoint(
    fit,
    { x: point.x / fit.zoom, y: point.y / fit.zoom },
    worldViewport(pageInsets(), fit),
  );
}

export function logicalPointer(
  scene: Pick<Scene, "scale">,
  pointer: Input.Pointer,
): LogicalPointer {
  return {
    ...logicalPoint(scene, pointer),
    downTime: pointer.downTime,
    id: pointer.id,
    isDown: pointer.isDown,
    wasCanceled: pointer.wasCanceled,
  };
}

// Phaser shares one mouse pointer across buttons. Only a primary button change
// starts or finishes a press; movement still counts while the primary is held.
export function primaryCanvasContact(
  phase: "down" | "move" | "up",
  pointer: Pick<Input.Pointer, "button" | "buttons" | "wasTouch">,
): boolean {
  return (
    pointer.wasTouch ||
    (phase === "up"
      ? pointer.button === 0
      : (pointer.buttons & 1) !== 0 && (phase === "move" || pointer.button === 0))
  );
}

// The published outside-tap adapter reads native pointer events. Supply its scene input
// boundary in logical coordinates without altering the events delivered to other listeners.
export function logicalInput(scene: Scene): Pick<Scene, "input"> {
  const input = Object.create(scene.input) as Scene["input"];
  input.on = (
    event: string | symbol,
    listener: (...args: unknown[]) => void,
    context?: unknown,
  ) => {
    scene.input.on(event, (pointer: Input.Pointer, ...rest: unknown[]) => {
      if (
        (event === "pointerdown" &&
          (!primaryCanvasContact("down", pointer) || !canvasPressAllowed(scene))) ||
        (event === "pointermove" && !primaryCanvasContact("move", pointer)) ||
        ((event === "pointerup" || event === "pointerupoutside") &&
          !primaryCanvasContact("up", pointer))
      ) {
        return;
      }
      listener.call(context, logicalPointer(scene, pointer), ...rest);
    });
    return input;
  };
  input.stopPropagation = () => scene.input.stopPropagation();
  return { input };
}
