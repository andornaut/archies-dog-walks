import {
  MAX_RENDER_SCALE,
  readCameraFit,
  renderScale,
  topCentredViewport,
  viewPoint,
} from "@andornaut/game-kit/runtime/view/renderScale";
import { layoutViews } from "@andornaut/game-kit/runtime/web/view/layoutViews";
import { describe, expect, it } from "vitest";

import { SCREEN_CONFIG } from "../data/screen.ts";
import { deviceX, domScale } from "./domScale.ts";
import { shownWorldRect, worldViewBox, worldViewport } from "./worldFit.ts";

// The canvas covers each layout view's whole frame (src/main.css). The screen sits at the backing's
// top on the base view and at the safe top on the notched phone: its top row the top inset rounded
// up to game pixel 56 (62 / (402 / 360) is 55.5), on device row 125 (56 x 2 x 402 / 360, rounded).
describe("the world's logical view inside a device-resolution canvas", () => {
  const [base, phone] = layoutViews("portrait", SCREEN_CONFIG);
  it.each([
    { ...base, top: 0 },
    { ...phone, top: 125 },
  ])(
    "$name: the screen on device row $top, canvas hits and DOM controls in the same view",
    ({ css, devicePixelRatio: dpr, insets, top }) => {
      const r = renderScale(MAX_RENDER_SCALE, dpr);
      const scale = {
        gameSize: { height: Math.round(css.height * r), width: Math.round(css.width * r) },
        zoom: 1 / r,
      };
      const fit = readCameraFit(SCREEN_CONFIG, scale);
      const viewport = worldViewport(insets, fit);
      expect(viewport).toEqual({ ...topCentredViewport(fit), y: top });
      const screen = { x: SCREEN_CONFIG.width / 2, y: 508 };
      const backing = {
        x: viewport.x + screen.x * fit.zoom,
        y: viewport.y + screen.y * fit.zoom,
      };
      const mapped = viewPoint(fit, { x: backing.x / fit.zoom, y: backing.y / fit.zoom }, viewport);
      expect(mapped.x).toBeCloseTo(screen.x, 10);
      expect(mapped.y).toBeCloseTo(screen.y, 10);
      const box = worldViewBox(insets, scale, { ...css, x: 13, y: 7 });
      const dom = domScale(dpr, box);
      const device = box.x * dpr + deviceX(dom, screen.x);
      const rendered = 13 * dpr + (backing.x * dpr) / r;
      expect(Math.abs(device - rendered)).toBeLessThanOrEqual(1);
      expect(box.x).toBeGreaterThanOrEqual(13);
      expect(box.y).toBe(7 + top / r);
      expect(box.y - 7).toBeGreaterThanOrEqual(insets.top);
      expect(box.y - 7 + box.height).toBeLessThanOrEqual(css.height - insets.bottom);
    },
  );
});

it("clips modal readback in backing pixels and restores its unchanged logical size", () => {
  const shown = shownWorldRect(
    { height: 1120, scrollX: 0, scrollY: 40, width: 720, x: 600, y: 0, zoom: 2 },
    { height: 30, width: 50, x: -10, y: 30 },
  );
  expect(shown).toEqual({
    canvas: { height: 40, width: 80, x: 600, y: 0 },
    world: { height: 20, width: 40, x: 0, y: 40 },
  });
});
