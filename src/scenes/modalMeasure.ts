import type { BitmapFont } from "@andornaut/game-kit/runtime/text/bitmapFont";
import type { Scene } from "phaser";

import { firstTag, spriteInkBounds } from "../assets/phaser/index.ts";
import { type DetailInkMeasure, type EndMeasure, QUIP_TEXT_ROOM } from "../home/index.ts";
import { type CelebrationMeasure, GREETING_FIT, NOTE_PLATE } from "../hud/index.ts";
import { ownerNameWrap } from "../presentation/index.ts";
import { bodyLineInk, shownText } from "../ui/dom/index.ts";
import {
  lineInk,
  modalTitleInk,
  modalTitleLayout,
  PALETTE,
  type PanelMeasure,
  TEXT_SCALE,
} from "../ui/index.ts";
import {
  fitPixelText,
  type FontRole,
  inkSpan,
  labelInkWidth,
  pixelBitmapFont,
  pixelFontMetrics,
  setPixelText,
  withProbe,
  wrapPixelText,
} from "../ui/phaser/index.ts";

// Measure actual game glyph ink without changing its role's font size.
export function modalTextWidth(scene: Scene, font: FontRole, values: readonly string[]): number {
  return withProbe(scene, { colour: PALETTE.plum, font, scale: TEXT_SCALE }, (probe) => {
    const widthOf = labelInkWidth(probe);
    return Math.max(0, ...values.map((value) => widthOf({ scale: TEXT_SCALE }, value)));
  });
}

export function measureModalTitle(scene: Scene, room: number, title: string) {
  return withProbe(scene, { colour: PALETTE.plum, font: "title", scale: TEXT_SCALE }, (probe) => {
    const measure = labelInkWidth(probe);
    return modalTitleLayout(
      {
        font: pixelFontMetrics(scene, "title"),
        inkOf: (line) => modalTitleInk(pixelBitmapFont(scene, "title")!, line),
        widthOf: (value) => measure({ scale: TEXT_SCALE }, value),
      },
      room,
      title,
    );
  });
}

// A panel's text measured on the bitmap fonts scene draws it in.
export function canvasPanelMeasure(scene: Scene): PanelMeasure {
  return {
    body: pixelFontMetrics(scene, "body"),
    inkWidth: (font, line) => modalTextWidth(scene, font, [line]),
    title: pixelFontMetrics(scene, "title"),
    titleInk: (line) => modalTitleInk(pixelBitmapFont(scene, "title")!, line),
    wrapNote: (width, text) =>
      wrapPixelText(scene, { colour: PALETTE.plum, scale: NOTE_PLATE.scale }, width, text),
  };
}

// 2x body text, as a detail card's rows are drawn.
const DETAIL_TEXT = { colour: PALETTE.plum, scale: TEXT_SCALE } as const;

// A detail card's text and art measured on what scene has loaded: a label's width as the canvas
// bounds it, and art's size by its default frame, which an image and a sheet's frames share.
export function canvasDetailMeasure(scene: Scene): DetailInkMeasure {
  return {
    ...canvasPanelMeasure(scene),
    art: (key) => {
      if (!scene.textures.exists(key)) {
        return undefined;
      }
      const frame = scene.textures.getFrame(key);
      return { height: frame.realHeight, width: frame.realWidth };
    },
    bodyInk: (line) => bodyLineInk(pixelBitmapFont(scene, "body")!, line),
    bodyWidth: (lines) =>
      withProbe(scene, DETAIL_TEXT, (probe) => {
        setPixelText(probe, lines.join("\n"));
        return probe.getBounds().right - probe.x;
      }),
    hasTag: (key, tag) => firstTag(scene, key, [tag]) !== undefined,
    wrapBody: (width, text) => wrapPixelText(scene, DETAIL_TEXT, width, text),
  };
}

// A zone celebration's text and art measured as a detail card's are, and its greeting fitted
// on the body font.
export function canvasCelebrationMeasure(scene: Scene, display: BitmapFont): CelebrationMeasure {
  return {
    ...canvasDetailMeasure(scene),
    artInk: (key) => spriteInkBounds(scene, key),
    fitGreeting: (text) =>
      withProbe(scene, DETAIL_TEXT, (probe) => {
        setPixelText(probe, text);
        return fitPixelText(probe, GREETING_FIT, 0, 0);
      }),
    subtitleInk: (line) => lineInk(display, shownText("display", line), 1),
  };
}

// The End screen's text measured as a detail card's is, each closing line fitted in its bubble's
// room in the body font at 2x.
export function canvasEndMeasure(scene: Scene): EndMeasure {
  return {
    ...canvasDetailMeasure(scene),
    fitQuip: (style, text) =>
      withProbe(scene, DETAIL_TEXT, (probe) => {
        setPixelText(probe, text);
        const fitted = fitPixelText(probe, { room: QUIP_TEXT_ROOM, style }, 0, 0);
        return { lines: fitted.lines, scale: fitted.style.scale };
      }),
    ownerName: (room, name) => ownerNameWrap(pixelBitmapFont(scene, "body")!, room, name),
    span: (font, scale, text) =>
      withProbe(scene, { colour: PALETTE.plum, font, scale }, (probe) => {
        setPixelText(probe, text);
        return { ...inkSpan(probe), width: probe.displayWidth };
      }),
  };
}
