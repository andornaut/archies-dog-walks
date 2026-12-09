import { readFileSync } from "node:fs";

import { decodePng } from "@andornaut/art-kit/build/png";
import { opaqueRect } from "@andornaut/art-kit/build/rgbaImage";
import { opaqueBoundsOfRgba } from "@andornaut/game-kit/runtime/opaqueBounds";
import { keysOf } from "@andornaut/game-kit/runtime/records";
import { rectContains } from "@andornaut/game-kit/runtime/rect";
import { fitsRoom, fittingText, type TextFitStyle } from "@andornaut/game-kit/runtime/text/textFit";
import { describe, expect, it } from "vitest";

import { CELEBRATIONS, gameData } from "../data/index.ts";
import type { WalkerId } from "../data/types.ts";
import { SCREEN_LAYOUT } from "../layout/screen.ts";
import { bodyRunWidth } from "../testing/bodyFont.ts";
import { fontFileMetrics, gameFont, inkWidth } from "../testing/fontInk.ts";
import { BUTTON_SIZE } from "../ui/buttonGeometry.ts";
import { bodyLineInk } from "../ui/dom/pixelLine.ts";
import { lineInk } from "../ui/lineInk.ts";
import { MODAL } from "../ui/modal/layout.ts";
import { modalTitleInk } from "../ui/modal/titleRole.ts";
import { plainMarks } from "../ui/pixelFont.ts";
import { SEPARATOR } from "../ui/separator.ts";
import { TEXT_SCALE } from "../ui/textFit.ts";
import {
  CELEBRATION_LAYOUT as LAYOUT,
  GREETING_FIT,
  ordinaryBadgeModalLayout,
} from "./celebrationLayout.ts";
import { type CelebrationMeasure, zoneCelebrationView } from "./celebrationView.ts";
import { celebrationText } from "./zoneCelebration.ts";

// Exercise each authored greeting and info group through the same view as the scene.
describe("a new walker's bubble", () => {
  const body = gameFont("font-body");
  const width = (style: TextFitStyle, line: string) => inkWidth("font-body", style, line);
  const images = new Map<string, ReturnType<typeof decodePng>>();
  const image = (key: string) => {
    const cached = images.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const art = decodePng(readFileSync(`public/art/images/${key}.png`));
    images.set(key, art);
    return art;
  };
  const measure: CelebrationMeasure = {
    art: image,
    artInk: (key) => {
      const { data, height, width } = image(key);
      return opaqueBoundsOfRgba(width, height, data);
    },
    body: fontFileMetrics("font-body"),
    bodyInk: (line) => bodyLineInk(body, line),
    bodyWidth: (lines) =>
      Math.max(0, ...lines.map((line) => bodyRunWidth({ scale: TEXT_SCALE }, line))),
    fitGreeting: (line) =>
      fittingText(GREETING_FIT.style, width, GREETING_FIT.room, plainMarks(line)),
    hasTag: () => false,
    inkWidth: (font, line) =>
      inkWidth(
        `font-${font}`,
        { scale: TEXT_SCALE },
        font === "title" ? plainMarks(line).toUpperCase() : plainMarks(line),
      ),
    subtitleInk: (line) => lineInk(gameFont("font-display"), plainMarks(line).toUpperCase(), 1),
    title: fontFileMetrics("font-title"),
    titleInk: (line) => modalTitleInk(gameFont("font-title"), line),
    wrapBody: (_room, line) => [line],
    wrapNote: (_room, line) => [line],
  };
  const bubbleOf = (walker: WalkerId) => {
    const text = celebrationText(gameData, { kind: "newWalker", walker });
    if (text.kind !== "newWalker") {
      throw new Error("a new walker's text");
    }
    return { text, view: zoneCelebrationView(measure, undefined, text) };
  };
  const walkers = keysOf(gameData.walkers);
  const textInk = (text: { capTop: number; lines: readonly string[] }) => {
    const ink = measure.bodyInk(text.lines[0]!);
    return { bottom: text.capTop + ink.bottom, top: text.capTop + ink.top };
  };
  const itemInk = (item: ReturnType<typeof bubbleOf>["view"]["rows"][number]["items"][number]) =>
    "art" in item
      ? {
          bottom: item.art.y + measure.artInk(item.art.key)!.bottom,
          top: item.art.y + measure.artInk(item.art.key)!.top,
        }
      : textInk(item.text);

  it.each(walkers)("clears the actual greeting and info ink around %s's dots", (walker) => {
    const { text, view } = bubbleOf(walker);
    const lines = view.texts.flatMap(({ lines }) => lines);
    expect(fitsRoom(width, GREETING_FIT.room, measure.fitGreeting(text.greeting))).toBe(true);
    expect(lines.join(" ")).toBe(plainMarks(text.greeting));
    const rule = view.rule!;
    const before = Math.max(...view.texts.map((text) => textInk(text).bottom));
    const after = Math.min(...view.rows[0]!.items.map((item) => itemInk(item).top));
    expect(rule.y - before).toBe(SEPARATOR.clear);
    expect(after - rule.y - SEPARATOR.height).toBe(SEPARATOR.clear);
    expect(rule.fromX).toBe(64);
    expect(rule.inset).toBe(16);
    expect(rule.step).toBe(3);
    expect(rule.fromX + (rule.dots - 1) * rule.step).toBe(295);
  });

  function walkerTop(walker: WalkerId, feetY: number): number {
    const { spriteKey } = gameData.walkers[walker];
    const path = `public/art/sprites/${spriteKey}`;
    const sheet = JSON.parse(readFileSync(`${path}.json`, "utf8")) as {
      frames: Record<string, { frame: { h: number; w: number; x: number; y: number } }>;
      meta: { frameTags: { from: number; name: string; to: number }[] };
    };
    // Mr. B's phone replaces his cheer. Check all frames, including the highest point in a hop.
    const tag = sheet.meta.frameTags.find(
      ({ name }) => name === (walker === "mrB" ? "phone" : "cheer"),
    )!;
    const art = decodePng(readFileSync(`${path}.png`));
    const tops = Object.values(sheet.frames)
      .slice(tag.from, tag.to + 1)
      .map(({ frame }) => {
        const ink = opaqueRect({ height: frame.h, width: frame.w, x: frame.x, y: frame.y }, art)!;
        return feetY - (frame.h + frame.y - ink.y) * LAYOUT.walkerScale;
      });
    return Math.min(...tops);
  }

  it.each(walkers)(
    "keeps %s's actors below the headline and Continue above the dog row",
    (walker) => {
      const { text, view } = bubbleOf(walker);
      const subtitle = lineInk(
        gameFont("font-display"),
        plainMarks(text.subtitle).toUpperCase(),
        1,
      );
      const subtitleBottom = LAYOUT.subtitleInkTop + subtitle.bottom - subtitle.top;
      expect(walkerTop(walker, view.actors.feetY)).toBeGreaterThanOrEqual(subtitleBottom);
      expect(
        view.actors.burst.y + measure.artInk("ui-celebrate-burst")!.top,
      ).toBeGreaterThanOrEqual(subtitleBottom + MODAL.gap);
      const { rect } = view.frame;
      const lowest = Math.max(
        ...view.rows.flatMap(({ items }) => items.map((item) => itemInk(item).bottom)),
      );
      expect(lowest).toBeLessThanOrEqual(rect.y + rect.height - CELEBRATIONS.newWalker.contentPadY);
      for (const { items } of view.rows) {
        const right = Math.max(
          ...items.map((item) =>
            "art" in item
              ? item.art.x + item.art.size.width
              : item.text.x + measure.bodyWidth(item.text.lines),
          ),
        );
        expect(right).toBeLessThanOrEqual(rect.x + rect.width - MODAL.pad);
      }
      expect(rect.y - view.actors.feetY).toBe(MODAL.gap);
      const baseline = LAYOUT.newWalker;
      expect(view.actors.burst.x).toBe(baseline.burst.x);
      expect(view.actors.burst.y).toBeGreaterThanOrEqual(baseline.burst.y);
      expect(baseline.feetY - view.actors.feetY).toBeLessThanOrEqual(2);
      expect(view.art[0]!.y - rect.y).toBe(baseline.tail.y - baseline.bubble.y);
      expect(view.button.rect.y - (rect.y + rect.height)).toBe(MODAL.gap);
      expect(view.button.rect.height).toBe(BUTTON_SIZE.wide.height);
      expect(rectContains(LAYOUT.dim, view.button.hit)).toBe(true);
      expect(view.button.hit.y + view.button.hit.height).toBeLessThanOrEqual(
        SCREEN_LAYOUT.dogRow.y,
      );
    },
  );
});

it("keeps an ordinary badge modal's existing body origin and reserves an interior Close footer", () => {
  const area = SCREEN_LAYOUT.screen;
  const body = { buttonWidth: 120, height: 240, width: 280 };
  const { button, panel } = ordinaryBadgeModalLayout(area, body);
  expect(panel.height).toBe(body.height + MODAL.gap + BUTTON_SIZE.compact.height);
  expect(button.x + button.width / 2).toBe(panel.x + panel.width / 2);
  expect(panel.y + panel.height - button.y - button.height).toBe(MODAL.pad);
  expect(button.y - (panel.y + body.height - MODAL.pad)).toBe(MODAL.gap);
  expect(rectContains(panel, button)).toBe(true);
});
