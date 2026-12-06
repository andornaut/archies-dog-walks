import { expect, it } from "vitest";

import { gameFont } from "../../testing/fontInk.ts";
import { graphicsFooterPlacement, graphicsTextInk } from "./settingsGraphicsLayout.ts";

it.each([344, 372])(
  "fits full-size metadata at %s CSS pixels with equal visible gaps and a full copy target",
  (width) => {
    const font = gameFont("font-body");
    const ink = {
      build: graphicsTextInk(font, 2, "v0.0.1 · eff9e4d8"),
      copy: graphicsTextInk(font, 2, "Copy diagnostics"),
      summary: graphicsTextInk(font, 2, "Graphics: Software · WebGL"),
    };
    const context = { bottom: 80, foot: 12, gap: 8, target: 48, underline: 4, width };
    const placed = graphicsFooterPlacement(context, ink);
    expect(placed.inline).toBe(width === 372);
    const summaryTop = placed.summary.top + ink.summary.top;
    const summaryBottom = placed.summary.top + ink.summary.bottom;
    const copyTop = placed.copy.top + ink.copy.top;
    const copyBottom = placed.copy.top + ink.copy.bottom + context.underline;
    expect(copyTop - summaryBottom).toBe(context.gap);
    expect(context.bottom - copyBottom).toBe(context.foot);
    expect(placed.copyTarget.height).toBe(48);
    expect(placed.copyTarget.top).toBeLessThanOrEqual(copyTop);
    expect(placed.copyTarget.top + placed.copyTarget.height).toBeGreaterThanOrEqual(copyBottom);
    if (!placed.inline) {
      expect(summaryTop - placed.build.top - ink.build.bottom).toBe(context.gap);
    }
    for (const key of ["build", "summary"] as const) {
      expect(placed[key].left + ink[key].left).toBeGreaterThanOrEqual(0);
      expect(placed[key].left + ink[key].left + ink[key].width).toBeLessThanOrEqual(width);
    }
  },
);

it("keeps the manual copy instruction on one full-size line at the phone width", () => {
  expect(
    graphicsTextInk(gameFont("font-body"), 2, "Copy the diagnostics from the text field.").width,
  ).toBeLessThanOrEqual(344);
});
