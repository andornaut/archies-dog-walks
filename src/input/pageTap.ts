import { clampInto, containsPoint, type Point, type Rect } from "@andornaut/game-kit/runtime/rect";

// Where a press that lands beside the game's screen (on the canvas's bands above and below it and
// beside it, where the frame's shape differs from the screen's, or on the page beside the canvas)
// acts in the walk: at the nearest point of the game's screen, so the band below the dog cards
// and the frame beside the road steer as the screen's edge there does. undefined: it lands beside
// or above the walk bar, whose presses are its own. Such a press counts as a tap outside an open
// overlay too (src/scenes/pagePresses.ts).
export function walkPagePoint(
  layout: { readonly screen: Rect; readonly topBar: Rect },
  point: Point,
): Point | undefined {
  const landed = clampInto(layout.screen, point);
  return containsPoint(layout.topBar, landed.x, landed.y) ? undefined : landed;
}
