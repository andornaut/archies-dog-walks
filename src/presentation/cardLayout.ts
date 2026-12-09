import { clampFromMinimum } from "@andornaut/game-kit/runtime/numbers";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import {
  type FontMetrics,
  inkRowsFromCapTop,
  inkRowsOfLines,
} from "@andornaut/game-kit/runtime/text/bitmapFont";
import type { TextFitStyle } from "@andornaut/game-kit/runtime/text/textFit";

import { BUTTON_SIZE, CARD_HEADER, CHOICE_CARDS, PILL_IMAGE_GAP } from "../data/index.ts";
import { CARD_CHARMS_HEIGHT } from "../layout/index.ts";
import { cardRowRects, type CardRowSpec, pillRiseOverCaps, TEXT_SCALE } from "../ui/index.ts";

// The choice cards: the card-frame sprite's parts in card pixels, the row of cards centred
// on the road, and the enlarged card a hold opens, card-frame-large, centred in the dimmed band
// and road. A band's label is Body 2 at most room wide. The frame outlines the
// illustration's window art.outline rows deep, which counts as the image. A card's effect, at 2x,
// starts under the art and ends effect.plaqueGap rows over the plaque, or over the ui-fires
// marker's top ink (fires.inkTop rows into it) on an option that would fire an owner, which
// says so at the foot of the effect, its lowest ink at the effect's bottom, the effect ending
// warningGap over it; the marker, fires.size square at its scale, sits over the plaque's left
// rivet at fires. A path card's difficulty paws, paws.height tall, sit at paws.y, the effect
// under them. Every pill keeps pillGap rows clear of the lowest ink of the image over it: the
// art's outline, or the paws. A plaque's text keeps plaquePadX inside the plaque or its part
// right of the marker.
const CARDS = CHOICE_CARDS;
export const CARD_LAYOUT = {
  art: CARDS.art,
  badge: CARDS.badge,
  badgeSlices: CARDS.badgeSlices,
  band: CARDS.band,
  effect: CARDS.effect,
  fires: CARDS.fires,
  // A fork card's End walk button, centred under the paths, gap rows below their charms.
  forkHome: { ...BUTTON_SIZE.compact, gap: CARDS.forkHomeGap },
  height: CARDS.height,
  // The enlarged card's body, the frame's rows that grow with it: a firing warning in the title
  // font at 1x, warningGap over the changes, which take the rest of the body and bodyGap rows
  // under their lowest ink; with no warning, the changes start under the art as a card's effect
  // does.
  large: CARDS.large,
  paws: CARDS.paws,
  pillGap: PILL_IMAGE_GAP,
  plaquePadX: CARDS.plaquePadX,
  row: CARDS.row,
  warningGap: CARDS.warningGap,
  width: CARDS.width,
} as const;

// How many lines of a font at scale fit height: the first line's ink, then a line each.
function linesInHeight(metrics: FontMetrics, scale: number, height: number): number {
  const ink = inkRowsFromCapTop(metrics) * scale;
  return height < ink ? 0 : Math.floor((height - ink) / (metrics.lineHeight * scale)) + 1;
}

// Body text in a box height tall: at 2x on the lines that fit it, at least one.
export function boxStyle(body: FontMetrics, height: number): TextFitStyle {
  return { lines: Math.max(1, linesInHeight(body, TEXT_SCALE, height)), scale: TEXT_SCALE };
}

// An option's firing warning: the body font at 1x on up to two lines across the effect, and the
// title font at 1x on up to two lines across the enlarged card's body.
export const FIRES_FIT = {
  large: { room: CARD_LAYOUT.large.body.width, style: { lines: 2, scale: 1 } },
  small: { room: CARD_LAYOUT.effect.width, style: { lines: 2, scale: 1 } },
} as const satisfies Record<string, { room: number; style: TextFitStyle }>;

// The row where 2x body text under an image, whose lowest ink is on the row over row foot,
// puts its first line's capitals, its pills pillGap rows clear of the image.
function capsUnder(body: FontMetrics, foot: number): number {
  return foot + CARD_LAYOUT.pillGap + pillRiseOverCaps(body, TEXT_SCALE);
}

// A card's effect area, in card pixels, on a card that fires an owner or not: from the
// capitals under the art and its outline to plaqueGap rows over the plaque, or over the fires
// marker's top ink where it rises above the plaque.
export function cardEffectArea(body: FontMetrics, fires: boolean): Rect {
  const { art, badge, effect, fires: marker } = CARD_LAYOUT;
  const y = capsUnder(body, art.y + art.height + art.outline);
  const foot = (fires ? Math.min(badge.y, marker.y + marker.inkTop) : badge.y) - effect.plaqueGap;
  return { height: foot - y, width: effect.width, x: effect.x, y };
}

// A card's effect box, in card pixels: its top and height, under a path card's paws and over a
// firing warning fireLines lines long, whose capitals start at warningY, on a card that fires
// an owner or not.
export function cardEffectBox(
  body: FontMetrics,
  parts: { fireLines: number; fires: boolean; path: boolean },
): { height: number; warningY: number; y: number } {
  const { paws, warningGap } = CARD_LAYOUT;
  const area = cardEffectArea(body, parts.fires);
  const y = parts.path ? capsUnder(body, paws.y + paws.height) : area.y;
  const foot = area.y + area.height;
  const warningY = foot - (parts.fireLines > 0 ? inkRowsOfLines(body, parts.fireLines) : 0);
  const bottom = parts.fireLines > 0 ? warningY - warningGap : foot;
  return { height: bottom - y, warningY, y };
}

// The enlarged card's body: the changes' top, from the body's, under a firing warning
// fireLines lines long in title or else under the art at 2x and its outline, and the height
// they may take.
export function largeBodyBox(
  fonts: { body: FontMetrics; title: FontMetrics },
  fireLines: number,
): { height: number; top: number } {
  const { art, large } = CARD_LAYOUT;
  const artFoot = large.art.y + 2 * art.height + large.art.outline;
  const top =
    fireLines > 0
      ? inkRowsOfLines(fonts.title, fireLines) + large.warningGap
      : Math.max(0, capsUnder(fonts.body, artFoot) - large.body.y);
  return { height: large.body.height - top, top };
}

// How wide a plaque's text may be: the plaque from left, width wide, or its part right of a
// fires marker ending at markerRight, less plaquePadX each side.
export function plaqueRoom(left: number, width: number, markerRight: number | undefined): number {
  return left + width - (markerRight ?? left) - 2 * CARD_LAYOUT.plaquePadX;
}

function cardRowSpec(maxCount: number): CardRowSpec {
  return {
    cardHeight: CARD_LAYOUT.height,
    cardWidth: CARD_LAYOUT.width,
    gap: CARD_LAYOUT.row.gap,
    maxCount,
  };
}

// The enlarged card's height for body content contentHeight tall, bodyGap under it: its body's
// rows, which card-frame-large draws alike, shrink to the content or grow past the frame's.
export function largeCardHeight(contentHeight: number): number {
  const { body, bodyGap, height } = CARD_LAYOUT.large;
  return height - body.height + Math.ceil(contentHeight) + bodyGap;
}

// The enlarged card's changes in a body box height tall: body text at 2x on the lines the box
// holds once the card grows as far as area holds it and its charms.
export function largeBodyStyle(
  body: FontMetrics,
  height: number,
  area: Rect,
  charmHeight = CARD_CHARMS_HEIGHT,
): TextFitStyle {
  const { large } = CARD_LAYOUT;
  const growth = area.height - (large.height + charmHeight);
  return boxStyle(body, height + growth);
}

// The enlarged card centred together with its charms. Use the structural reserve for layout
// exports and pass the measured stack height for a rendered choice.
export function largeCardRect(
  area: Rect,
  height: number = CARD_LAYOUT.large.height,
  charmHeight = CARD_CHARMS_HEIGHT,
): Rect {
  const { width } = CARD_LAYOUT.large;
  return {
    height,
    width,
    x: area.x + Math.floor((area.width - width) / 2),
    y: area.y + Math.floor((area.height - (height + charmHeight)) / 2),
  };
}

// The card row's block: its header's title titleRise over the cards, the cards, then their
// charms' rows, reserved whether or not a card has a charm, so the row keeps its place.
export const CARD_ROW_BLOCK_HEIGHT =
  CARD_HEADER.titleRise + CARD_LAYOUT.height + CARD_CHARMS_HEIGHT;

// The cards' top in walkView: use the 1:2 placement where it leaves the full fork action below.
export function cardRowTop(walkView: Rect): number {
  const free = walkView.height - CARD_ROW_BLOCK_HEIGHT;
  const forkSpace = CARD_LAYOUT.forkHome.gap + CARD_LAYOUT.forkHome.height;
  const above = clampFromMinimum(0, free - forkSpace, Math.round(free / 3));
  return walkView.y + above + CARD_HEADER.titleRise;
}

// A row of count cards, maxCount at most, centred across walkView with their top at
// cardRowTop.
export function cardRowIn(walkView: Rect, maxCount: number, count: number): Rect[] {
  const area = { ...walkView, height: CARD_LAYOUT.height, y: cardRowTop(walkView) };
  return cardRowRects(cardRowSpec(maxCount), count, area);
}

// The cards' rects for each count from 1 to maxCount in walkView.
export function cardRows(maxCount: number, walkView: Rect): Rect[][] {
  return Array.from({ length: maxCount }, (_, i) => cardRowIn(walkView, maxCount, i + 1));
}

// A fork card's End walk button, centred on centreX, gap rows under its paths' charms' rows.
export function forkHomeRect(cards: Rect, centreX: number): Rect {
  const { gap, height, width } = CARD_LAYOUT.forkHome;
  return {
    height,
    width,
    x: Math.round(centreX - width / 2),
    y: cards.y + cards.height + CARD_CHARMS_HEIGHT + gap,
  };
}
