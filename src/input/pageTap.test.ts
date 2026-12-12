import {
  clampInto,
  containsPoint,
  type EdgeBox,
  type Point,
  type Rect,
} from "@andornaut/game-kit/runtime/rect";
import { type FrameTurn, pageToGame } from "@andornaut/game-kit/runtime/view/pagePoint";
import {
  MAX_RENDER_SCALE,
  readCameraFit,
  type RenderFit,
  renderScale,
  viewPoint,
} from "@andornaut/game-kit/runtime/view/renderScale";
import {
  type LayoutView,
  layoutViews,
  NOTCHED_PHONE,
} from "@andornaut/game-kit/runtime/web/view/layoutViews";
import { describe, expect, it } from "vitest";

import { LANE_COUNT, SCREEN_CONFIG } from "../data/screen.ts";
import { SCREEN_LAYOUT } from "../layout/screen.ts";
import { worldViewport } from "../ui/worldFit.ts";
import { type GestureContext, pointerDown, pointerMove } from "./gestures.ts";
import { walkPagePoint } from "./pageTap.ts";

// The game page: the canvas covers the whole frame (src/main.css), and the camera shows the
// screen in it as src/main.ts fits it: the largest zoom that fits, fractional included, at the
// safe top, centred across (worldViewport). The frame is the viewport, or on a touch screen in
// landscape the viewport turned onto its side by turn (the kit's frameTurnPortraitGame.css), so a
// portrait frame as tall as the viewport is wide, its --inset-* the device's insets moved round
// with it.

const [BASE_VIEW, PHONE] = layoutViews("portrait", SCREEN_CONFIG);
const PAGES = {
  "base view": { turn: 0, view: BASE_VIEW },
  "reference phone": { turn: 0, view: PHONE },
  "reference phone turned -90": { turn: -90, view: NOTCHED_PHONE.landscape },
  "reference phone turned 90": { turn: 90, view: NOTCHED_PHONE.landscape },
} as const satisfies Record<string, { turn: FrameTurn; view: LayoutView }>;
type Page = keyof typeof PAGES;

// The device's insets on the turned frame's own edges, as frameTurnPortraitGame.css maps them.
function frameInsets(turn: FrameTurn, { bottom, left, right, top }: EdgeBox): EdgeBox {
  if (turn === -90) {
    return { bottom: right, left: bottom, right: top, top: left };
  }
  return turn === 90
    ? { bottom: left, left: top, right: bottom, top: right }
    : { bottom, left, right, top };
}

// Boxes in the frame's own pixels, which are the client's on an unturned page: the canvas over
// the whole frame and the screen in it, zoom CSS px per game pixel.
interface PageBoxes {
  canvas: Rect;
  fit: RenderFit;
  insets: EdgeBox;
  screen: Rect;
  viewport: Rect;
  zoom: number;
}

function pageBoxes(page: Page): PageBoxes {
  const { turn, view } = PAGES[page];
  const insets = frameInsets(turn, view.insets);
  const frame = turn === 0 ? view.css : { height: view.css.width, width: view.css.height };
  const r = renderScale(MAX_RENDER_SCALE, view.devicePixelRatio);
  const fit = readCameraFit(SCREEN_CONFIG, {
    gameSize: { height: Math.round(frame.height * r), width: Math.round(frame.width * r) },
    zoom: 1 / r,
  });
  const viewport = worldViewport(insets, fit);
  return {
    canvas: { ...frame, x: 0, y: 0 },
    fit,
    insets,
    screen: {
      height: viewport.height / r,
      width: viewport.width / r,
      x: viewport.x / r,
      y: viewport.y / r,
    },
    viewport,
    zoom: fit.fit,
  };
}

// A point in the frame's pixels in the client's: body turned about its top-left corner, then moved
// back onto the viewport (translateY(100cqh) rotate(-90deg), or translateX(100cqw) rotate(90deg)).
function toClient(page: Page, { x, y }: Point): Point {
  const { turn, view } = PAGES[page];
  if (turn === -90) {
    return { x: y, y: view.css.height - x };
  }
  return turn === 90 ? { x: view.css.width - y, y: x } : { x, y };
}

// The canvas's box on the page, as getBoundingClientRect gives it: the turned box's bounds.
function canvasClientBox(page: Page): Rect {
  const { canvas } = pageBoxes(page);
  const a = toClient(page, canvas);
  const b = toClient(page, { x: canvas.x + canvas.width, y: canvas.y + canvas.height });
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { height: Math.max(a.y, b.y) - y, width: Math.max(a.x, b.x) - x, x, y };
}

// A point in the frame's pixels in game pixels: through the turn onto the canvas's backing, as
// src/scenes/pagePresses.ts maps it, then into the screen's view (src/input/phaser/logicalPointer.ts).
function framePointInGame(page: Page, point: Point): Point {
  const { fit, viewport } = pageBoxes(page);
  const backing = pageToGame(
    PAGES[page].turn,
    canvasClientBox(page),
    fit.backing,
    toClient(page, point),
  );
  return viewPoint(fit, { x: backing.x / fit.zoom, y: backing.y / fit.zoom }, viewport);
}

// Each page's zoom, the screen filling the frame's width or height, and its top in the frame: at
// the top inset rounded up to a whole game pixel, so it clears the cutout, and its bottom clears
// the home indicator. The turned phone's island sits at the frame's top and bottom, and its home
// indicator at one side.
describe("the game page's canvas", () => {
  it.each([
    ["base view", 1, 0],
    ["reference phone", 402 / 360, 62.5],
    ["reference phone turned -90", 402 / 360, 62.5],
    ["reference phone turned 90", 402 / 360, 62.5],
  ] satisfies readonly [Page, number, number][])(
    "%s: zoom %f, the screen filling the frame's width or height, top at %s",
    (page, zoom, top) => {
      const { canvas, insets, screen } = pageBoxes(page);
      expect(pageBoxes(page).zoom).toBeCloseTo(zoom, 6);
      expect(Math.max(screen.width / canvas.width, screen.height / canvas.height)).toBeCloseTo(
        1,
        2,
      );
      expect(screen.y).toBe(top);
      expect(screen.y).toBeGreaterThanOrEqual(insets.top);
      expect(screen.y + screen.height).toBeLessThanOrEqual(canvas.height - insets.bottom);
    },
  );
});

// The walk's hit rule: a press on the canvas is at its own game point, one beside it at
// walkPagePoint's. On the screen the walk bar is y 0-40, the road's centre x 180, the dog cards
// y 486-556 and the progress line y 556-560.
describe("where a walk press lands", () => {
  const context: GestureContext = {
    config: { laneCount: LANE_COUNT, swipeStartDistance: 20 },
    layout: SCREEN_LAYOUT,
    stepMoves: () => true,
  };
  // A game point's press: on the screen at itself, beside it where walkPagePoint puts it.
  const landed = (point: Point): Point | undefined => {
    const { screen } = SCREEN_LAYOUT;
    return containsPoint(screen, point.x, point.y) ? point : walkPagePoint(SCREEN_LAYOUT, point);
  };
  const outcome = (point: Point | undefined): string => {
    if (point === undefined) {
      return "nothing";
    }
    const { actions, state } = pointerDown(context, point);
    if (state.kind !== "dragging") {
      return "the walk bar's";
    }
    if (state.releaseTap !== undefined) {
      return "taps on release";
    }
    return actions[0]?.direction === -1 ? "taps left" : "taps right";
  };
  // A point at game pixels on the screen, in the frame's pixels.
  const onScreen = ({ screen, zoom }: PageBoxes, x: number, y: number) => ({
    x: screen.x + x * zoom,
    y: screen.y + y * zoom,
  });
  // Where each probe lands on a page, in the frame's pixels.
  const PROBES = {
    "a dog card": (boxes: PageBoxes) => onScreen(boxes, 180, 520),
    "the frame's bottom row, a quarter across": ({ canvas }: PageBoxes) => ({
      x: canvas.width / 4,
      y: canvas.height - 1,
    }),
    "the frame's left edge beside the road": ({ screen }: PageBoxes) => ({
      x: 0,
      y: screen.y + screen.height / 2,
    }),
    "the frame's left edge beside the walk bar": (boxes: PageBoxes) => ({
      ...onScreen(boxes, 0, 20),
      x: 0,
    }),
    "the frame's right edge beside the road": ({ canvas, screen }: PageBoxes) => ({
      x: canvas.width - 1,
      y: screen.y + screen.height / 2,
    }),
    "the road's left half": (boxes: PageBoxes) => onScreen(boxes, 60, 300),
    "the walk bar": (boxes: PageBoxes) => onScreen(boxes, 180, 20),
  } as const;
  type Probe = keyof typeof PROBES;
  const EVERY_PAGE: Record<Probe, string> = {
    "a dog card": "taps on release",
    "the frame's bottom row, a quarter across": "taps left",
    "the frame's left edge beside the road": "taps left",
    "the frame's left edge beside the walk bar": "the walk bar's",
    "the frame's right edge beside the road": "taps right",
    "the road's left half": "taps left",
    "the walk bar": "the walk bar's",
  };
  const rows = (Object.keys(PAGES) as Page[]).flatMap((page) =>
    Object.entries(EVERY_PAGE).map(([probe, expected]) => [page, probe as Probe, expected]),
  ) as [Page, Probe, string][];

  it.each(rows)("%s, %s: %s", (page, probe, expected) => {
    const point = framePointInGame(page, PROBES[probe](pageBoxes(page)));
    expect(outcome(landed(point))).toBe(expected);
  });

  // The band above the screen on the phone, under the cutout, is the canvas's: a press there does
  // nothing, as one beside the walk bar does.
  it.each(["reference phone", "reference phone turned -90", "reference phone turned 90"] as const)(
    "%s, the band above the screen: nothing",
    (page) => {
      const { canvas, screen } = pageBoxes(page);
      const point = framePointInGame(page, { x: canvas.width / 4, y: screen.y / 2 });
      expect(point.y).toBeLessThan(0);
      expect(outcome(landed(point))).toBe("nothing");
    },
  );

  // In game pixels beside the screen, as a page wider than the game leaves margins.
  it.each([
    ["beside the walk bar", { x: -10, y: 20 }, "nothing"],
    ["above the walk bar", { x: 180, y: -10 }, "nothing"],
    ["beside the road", { x: -20, y: 300 }, "taps left"],
    ["below the dog cards", { x: 270, y: 700 }, "taps right"],
  ] satisfies readonly [string, Point, string][])("a press %s: %s", (_name, point, expected) => {
    expect(outcome(landed(point))).toBe(expected);
  });

  // Taps move nothing here, so only the drag's own steps show. A drag's points past the screen
  // clamp to its edge. Travel is in game pixels: a lane is 64 wide, the first step at 20.
  const dragSteps = (from: Point | undefined, to: Point): number[] => {
    const dragOnly = { ...context, stepMoves: () => false };
    expect(from).toBeDefined();
    const down = pointerDown(dragOnly, from ?? { x: 0, y: 0 });
    const moved = pointerMove(dragOnly, clampInto(SCREEN_LAYOUT.screen, to), down.state);
    return moved.actions.map(({ direction }) => direction);
  };

  it.each([
    ["base view", { x: 74, y: 559 }, { x: 144, y: 559 }, [1]],
    ["reference phone", { x: 286, y: 680 }, { x: 216, y: 680 }, [-1]],
    ["reference phone turned -90", { x: 74, y: 700 }, { x: 144, y: 700 }, [1]],
    ["reference phone turned 90", { x: 274, y: 700 }, { x: 204, y: 700 }, [-1]],
  ] satisfies readonly [Page, Point, Point, number[]][])(
    "%s: a drag from the frame's bottom rows steers",
    (page, from, to, steps) => {
      const boxes = pageBoxes(page);
      const start = landed(framePointInGame(page, onScreen(boxes, from.x, from.y)));
      const end = framePointInGame(page, onScreen(boxes, to.x, to.y));
      expect(dragSteps(start, end)).toEqual(steps);
    },
  );

  it.each([
    ["the margin left of the road", { x: -20, y: 300 }, { x: 134, y: 300 }, [1, 1]],
    ["a dog card, out past the right edge", { x: 274, y: 520 }, { x: 500, y: 520 }, [1]],
  ] satisfies readonly [string, Point, Point, number[]][])(
    "a drag from %s steers",
    (_name, from, to, steps) => {
      expect(dragSteps(landed(from), to)).toEqual(steps);
    },
  );
});
