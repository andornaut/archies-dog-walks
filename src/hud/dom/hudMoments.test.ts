import { expect, it, vi } from "vitest";

import { FakeDocument, type FakeElement, fakeLayer } from "../../testing/fakeDom.ts";
import { gameFont } from "../../testing/fontInk.ts";
import { countStyleWrites } from "../../testing/styleWrites.ts";
import { artPixel, domScale, gridRect } from "../../ui/domScale.ts";
import { createHudMoments } from "./hudMoments.ts";
function setup(scale = domScale(1, { height: 560, width: 360, x: 0, y: 0 })) {
  const doc = new FakeDocument();
  const { element, layer } = fakeLayer(doc, scale);
  const json = {
    frames: {
      first: { duration: 60, frame: { h: 16, w: 16, x: 0, y: 0 } },
      last: { duration: 80, frame: { h: 16, w: 16, x: 16, y: 0 } },
    },
    meta: {
      frameTags: [{ direction: "forward", from: 0, name: "play", to: 1 }],
      size: { h: 16, w: 32 },
    },
  };
  const source = {
    artUrl: (path: string) => `/art/${path}`,
    loadSheet: vi.fn().mockResolvedValue(json),
  };
  const painter = createHudMoments(
    layer,
    source,
    {
      body: gameFont("font-body"),
      display: gameFont("font-display"),
      title: gameFont("font-title"),
    },
    () => true,
    () => undefined,
  );
  return {
    element: painter.element as unknown as FakeElement,
    layer,
    layerElement: element,
    painter,
    source,
  };
}
it("keeps a heart flight on the held feedback clock and completes its native playback once", async () => {
  const { element, layerElement, painter, source } = setup(
    domScale(3, { height: 894, width: 575, x: 0, y: 0 }),
  );
  await expect(
    painter.prepare([
      { key: "fx-heart-loss", kind: "sheet" },
      { key: "icon-treat", kind: "image" },
    ]),
  ).resolves.toEqual(["/art/sprites/fx-heart-loss.png", "/art/images/icon-treat.png"]);
  expect(source.loadSheet.mock.calls).toEqual([
    ["/art/sprites/fx-heart-loss.json"],
    ["/art/images/icon-treat.json"],
  ]);
  const view = painter.group(60);
  const complete = vi.fn();
  const playback = view.art({
    at: { x: 50, y: 70 },
    key: "fx-heart-loss",
    onComplete: complete,
    origin: { x: 0.5, y: 0.5 },
    tags: ["play"],
  });
  await playback.ready;
  painter.update({ firingNow: 0, momentNow: 60, now: 60 });
  const root = element.children[0]!;
  expect(root.children[0]!.style.backgroundPosition).toBe("-64px 0px");
  view.state.x = 7;
  painter.update({ firingNow: 0, momentNow: 60, now: 1000 });
  expect(complete).not.toHaveBeenCalled();
  expect(root.style.transform).toContain("translate(32px, 0px)");
  painter.update({ firingNow: 0, momentNow: 140, now: 1100 });
  painter.update({ firingNow: 0, momentNow: 150, now: 1200 });
  expect(complete).toHaveBeenCalledTimes(1);
  playback.dispose();
  expect(root.children).toHaveLength(0);
  painter.dispose();
  expect(element.children).toHaveLength(0);
  expect(layerElement.children).toHaveLength(0);
});
it("keeps live warning art separate from paused firing art and supports a static final pose", async () => {
  const { element, painter } = setup();
  const firing = painter.group(50, "firingNow");
  const warning = painter.group(0, "now");
  const frozen = painter.group(51, "firingNow");
  const complete = vi.fn();
  await Promise.all([
    firing.art({ at: { x: 0, y: 0 }, key: "fx-fired-pop", tags: ["play"] }).ready,
    warning.art({ at: { x: 0, y: 0 }, key: "ui-dog-card-warn", loop: true, tags: ["play"] }).ready,
    frozen.art({ at: { x: 0, y: 0 }, key: "fx-fired-pop", last: true, still: true, tags: ["play"] })
      .ready,
  ]);
  painter.update({ firingNow: 0, momentNow: 0, now: 90 });
  expect(element.children.map((root) => root.children[0]!.style.backgroundPosition)).toEqual([
    "0px 0px",
    "-16px 0px",
    "-16px 0px",
  ]);
  painter.update({ firingNow: 1000, momentNow: 0, now: 1000 });
  expect(complete).not.toHaveBeenCalled();
  painter.dispose();
});
it("does not paint disposed moment roots when a completion callback replaces them", async () => {
  const { element, painter } = setup();
  const old = painter.group(50);
  await old.art({
    at: { x: 0, y: 0 },
    key: "fx-fired-pop",
    onComplete: () => {
      old.dispose();
      const next = painter.group(60);
      next.ring({ height: 32, width: 112, x: 4, y: 44 }, 0xff0000, 2);
      next.panel(
        { height: 13, width: 100, x: 0, y: 40 },
        {
          key: "ui-zone-pill",
          kind: "image",
          native: { height: 13, width: 13 },
          slices: { bottom: 0, left: 4, right: 4, top: 0 },
        },
      );
    },
    tags: ["play"],
  }).ready;
  painter.update({ firingNow: 0, momentNow: 140, now: 140 });
  // The panel paints once its frames load.
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(element.children).toHaveLength(1);
  const ring = element.children[0]!.children[0]!;
  expect(ring.style).toMatchObject({
    borderWidth: "2px",
    height: "32px",
    left: "4px",
    width: "112px",
  });
  expect(ring.style.backgroundColor).toBeUndefined();
  const pill = element.children[0]!.children[1]!;
  expect(pill.style).toMatchObject({ height: "13px", width: "100px" });
  expect(pill.children).toHaveLength(3);
  expect((old.element as unknown as FakeElement).parent).toBeUndefined();
  painter.dispose();
});

it("keeps persistent HUD images and sheets on their logical rectangles at phone DPRs", async () => {
  await Promise.all(
    [1, 2.625].map(async (dpr) => {
      const scale = domScale(dpr, { height: 844, width: 390, x: 0, y: 0 });
      const { element, painter } = setup(scale);
      const group = painter.group(0);
      const rects = [
        { height: 76, width: 360, x: 0, y: 484 },
        { height: 24, width: 24, x: 158, y: 7 },
      ];
      for (const rect of rects) {
        group.art({ at: rect, image: rect, key: "ui-dog-card-band", projection: "layout" });
      }
      const sheet = group.art({
        at: { x: 123, y: 490 },
        key: "ui-heart",
        projection: "layout",
        still: true,
        tags: ["play"],
      });
      await sheet.ready;
      painter.update({ firingNow: 0, momentNow: 0, now: 0 });
      const children = element.children[0]!.children;
      [...rects, { height: 16, width: 16, x: 123, y: 490 }].forEach((rect, index) => {
        const expected = gridRect(scale, rect);
        expect(children[index]!.style).toMatchObject({
          height: `${expected.height}px`,
          left: `${expected.left}px`,
          top: `${expected.top}px`,
          width: `${expected.width}px`,
        });
      });
      painter.dispose();
    }),
  );
});

it("paints a single logical shade row without border inflation at fractional fit", () => {
  const scale = domScale(2.625, { height: 844, width: 390, x: 0, y: 0 });
  const { element, painter } = setup(scale);
  const group = painter.group(0);
  const row = { height: 1, width: 360, x: 0, y: 23 };
  group.panel(row, undefined, { border: 0x733e39, fill: 0x733e39 });
  group.panel({ height: 24, width: 100, x: 0, y: 24 }, undefined, {
    border: 0x181425,
    fill: 0xead4aa,
  });
  painter.update({ firingNow: 0, momentNow: 0, now: 0 });
  const [solid, bordered] = element.children[0]!.children;
  expect(solid!.style.borderWidth).toBe("0px");
  expect(solid!.style.height).toBe(`${gridRect(scale, row).height}px`);
  expect(bordered!.style.borderWidth).toBe(`${artPixel(scale)}px`);
  painter.dispose();
});

it("writes no style on an unchanged frame and writes for each change", async () => {
  const { element, layer, painter } = setup();
  const view = painter.group(60);
  view.ring({ height: 32, width: 112, x: 4, y: 44 }, 0xff0000, 2);
  view.panel({ height: 13, width: 100, x: 0, y: 40 });
  view.text({ capTop: 0, colour: 0, font: "body", lines: ["Walk"], scale: 1, x: 0 });
  view.art({ at: { x: 0, y: 0 }, image: { height: 16, width: 16 }, key: "icon-treat" });
  await view.art({ at: { x: 0, y: 0 }, key: "fx-heart-loss", tags: ["play"] }).ready;
  const time = { firingNow: 0, momentNow: 0, now: 0 };
  painter.update(time);
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  const writes = countStyleWrites(element);
  painter.update(time);
  // The first frame lasts 60ms: the clock moves within it.
  painter.update({ ...time, momentNow: 59 });
  expect(writes()).toBe(0);
  painter.update({ ...time, momentNow: 60 });
  expect(writes(), "the next frame").toBeGreaterThan(0);
  for (const change of [
    { x: 7 },
    { y: 3 },
    { alpha: 0.5 },
    { scale: 2 },
    { visible: false },
    { visible: true },
  ]) {
    Object.assign(view.state, change);
    painter.update({ ...time, momentNow: 60 });
    expect(writes(), JSON.stringify(change)).toBeGreaterThan(0);
    painter.update({ ...time, momentNow: 60 });
    expect(writes(), JSON.stringify(change)).toBe(0);
  }
  const resized = domScale(2, { height: 1120, width: 720, x: 0, y: 0 });
  Object.assign(layer, { scale: () => resized });
  // Each part's styles with those under it, as a text part places its runs.
  const styles = () =>
    element.children[0]!.children.map((part) =>
      JSON.stringify([part, ...part.all()].map(({ style }) => style)),
    );
  const before = styles();
  painter.update({ ...time, momentNow: 60 });
  expect(writes(), "resize").toBeGreaterThan(0);
  styles().forEach((style, index) => expect(style, String(index)).not.toBe(before[index]));
  painter.dispose();
});
it("paints art whose frames arrive after its first frames have drawn", async () => {
  const { element, painter, source } = setup();
  const sheet = await source.loadSheet("");
  let arrive: (json: unknown) => void = () => undefined;
  source.loadSheet.mockReturnValue(
    new Promise((resolve) => {
      arrive = resolve;
    }),
  );
  const view = painter.group(60);
  const playback = view.art({ at: { x: 0, y: 0 }, key: "fx-heart-loss", tags: ["play"] });
  const time = { firingNow: 0, momentNow: 0, now: 0 };
  painter.update(time);
  painter.update(time);
  const art = element.children[0]!.children[0]!;
  expect(art.style.backgroundPosition).toBeUndefined();
  arrive(sheet);
  await playback.ready;
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
  expect(art.style.backgroundPosition).toBe("0px 0px");
  painter.dispose();
});
