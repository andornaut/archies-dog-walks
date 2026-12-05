import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { describe, expect, it } from "vitest";

import { gameData } from "../data/index.ts";
import { SCREEN_LAYOUT } from "../layout/screen.ts";
import { fontFileMetrics, gameFont, inkWidth } from "../testing/fontInk.ts";
import { BAR_TITLE, barTitleLeft, barTitleRoom } from "../ui/barTitle.ts";
import { type CloseControl, closeControl } from "../ui/closeControl.ts";
import { modalTitleLayout } from "../ui/modal/layout.ts";
import { modalTitleInk, modalTitleWidthAtScale } from "../ui/modal/titleRole.ts";
import { cardTitleRow } from "../ui/modal/titleRow.ts";
import { plainMarks } from "../ui/pixelFont.ts";
import { TEXT_STYLE } from "../ui/textFit.ts";
import { updateModalLayout } from "./homeLayout.ts";

// The clear space on either side of title ink, after the correct corner-control reservation.
function clearSpace(bar: Rect, close: CloseControl, width: number) {
  const left = barTitleLeft(bar, close, width);
  const end = close.hit.x - BAR_TITLE.closeGap;
  const start = 2 * bar.x + bar.width - end;
  return { left: left - start, right: end - (left + width) };
}

// A centred title has the same clear space each side, to within the odd pixel, at least inset;
// one too wide for that starts inset in.
function expectPlaced(bar: Rect, close: CloseControl, width: number): void {
  const { left, right } = clearSpace(bar, close, width);
  if (left > BAR_TITLE.inset) {
    expect(right - left).toBeGreaterThanOrEqual(0);
    expect(right - left).toBeLessThanOrEqual(1);
  } else {
    expect(left).toBe(BAR_TITLE.inset);
    expect(right).toBeLessThanOrEqual(BAR_TITLE.inset + 1);
  }
}

describe("barTitleLeft", () => {
  const card: Rect = { height: 100, width: 300, x: 30, y: 0 };
  const bar = cardTitleRow(card);
  const close = closeControl(card);
  const room = barTitleRoom(bar, close);

  it.each([
    ["a short title", 40],
    ["an odd width", 41],
    ["a title with exactly inset each side", room - 2 * BAR_TITLE.inset],
    ["a title a pixel too wide to centre", room - 2 * BAR_TITLE.inset + 1],
    ["a title too wide to centre", room - BAR_TITLE.inset - BAR_TITLE.closeGap],
  ])("places %s centred or at the inset", (_, width) => {
    expectPlaced(bar, close, width);
  });
});

it("centres every line of the wrapped update failure title clear of its X", () => {
  const words = gameData.homeText;
  const widthOf = (line: string) =>
    inkWidth("font-title", TEXT_STYLE, plainMarks(line).toUpperCase());
  const card = updateModalLayout(SCREEN_LAYOUT.screen, {
    action: widthOf(words.update.button),
    cancel: widthOf(words.shop.confirmCancel),
    title: widthOf(words.update.failure),
  }).panel;
  const bar = cardTitleRow(card);
  const close = closeControl(card);
  const header = modalTitleLayout(
    {
      font: fontFileMetrics("font-title"),
      inkOf: (line: string) => modalTitleInk(gameFont("font-title"), line),
      widthOf,
    },
    barTitleRoom(bar, close),
    words.update.failure,
  );
  expect(header.lines.length).toBeGreaterThan(1);
  for (const line of header.lines) {
    const width = modalTitleWidthAtScale(widthOf(line));
    expectPlaced(bar, close, width);
    expect(
      Math.abs(2 * barTitleLeft(bar, close, width) + width - (2 * card.x + card.width)),
    ).toBeLessThanOrEqual(1);
  }
});
