import { blankImage } from "@andornaut/art-kit/build/rgbaImage";
import { describe, expect, it } from "vitest";

import { depthDraw } from "../layout/depthScale.ts";
import { project } from "../layout/projection.ts";
import { ROAD_CAMERA, SCREEN_LAYOUT } from "../layout/screen.ts";
import { walkProjection } from "../runner/walkGeometry.ts";
import { depthPreviewArgs, type PreviewArt, sweepDistances, sweepRow } from "./depthPreview.ts";

const { road } = SCREEN_LAYOUT;
const lens = walkProjection(ROAD_CAMERA, road);

function art(key: string, size: number): PreviewArt {
  return { feetY: size, height: size, image: blankImage(size, size), key, width: size };
}

const ARTS = [art("newspaper-box", 32), art("newspaper-box@75", 24), art("newspaper-box@50", 16)];

describe("sweepDistances", () => {
  it("runs from the feet to the far edge and stops where the art step changes", () => {
    const distances = sweepDistances(ARTS, lens, 5);
    expect(distances[0]).toBe(0);
    expect(distances.at(-1)).toBe(Math.floor(lens.visibleDistance));
    const keyAt = (distance: number) =>
      depthDraw(ARTS, project(lens, { distance, x: lens.centreX }).scale).key;
    const changes = distances.filter((d) => d > 0 && keyAt(d) !== keyAt(d - 1));
    expect(changes.map(keyAt)).toEqual(["newspaper-box@75", "newspaper-box@50"]);
  });
});

describe("sweepRow", () => {
  it("draws the art depthDraw picks, standing on the projected feet", () => {
    const row = sweepRow(ARTS, lens, lens.centreX, 0);
    expect(row.drawn.key).toBe("newspaper-box");
    expect(row.rect).toEqual({ height: 32, width: 32, x: lens.centreX - 16, y: lens.footY - 32 });
  });
});

describe("depthPreviewArgs", () => {
  it("requires a destination and retains full frames only when requested", () => {
    expect(depthPreviewArgs(["bench", "--out", "out/review"])).toEqual({
      frames: false,
      key: "bench",
      out: "out/review",
    });
    expect(depthPreviewArgs(["bench", "highPark", "--out", "/tmp/review", "--frames"])).toEqual({
      frames: true,
      key: "bench",
      out: "/tmp/review",
      zone: "highPark",
    });
  });

  it("rejects missing required values, an unknown flag and extra positional arguments", () => {
    expect(depthPreviewArgs(["--out", "out/review"])).toBeNull();
    expect(depthPreviewArgs(["bench", "--frames"])).toBeNull();
    expect(depthPreviewArgs(["bench", "--out"])).toBeNull();
    expect(depthPreviewArgs(["bench", "--out", ""])).toBeNull();
    expect(depthPreviewArgs(["bench", "--out", "out/review", "--check"])).toBeNull();
    expect(depthPreviewArgs(["bench", "highPark", "extra", "--out", "out/review"])).toBeNull();
  });
});
