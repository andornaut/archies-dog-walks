import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { type FontMetrics, inkRowsOfLines } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { dividerBandSize } from "@andornaut/game-kit/runtime/ui/controlPresentation";

import { END_SCREEN } from "../data/index.ts";
import { helpCapDy, SEPARATOR, TEXT_SCALE } from "../ui/index.ts";
import { badgeStripMinHeight, badgeStripRows } from "./badgesView.ts";
import { HOME_LAYOUT } from "./homeLayout.ts";

// The end screen's geometry, with every text at 2x.
const END = END_SCREEN;
const PANEL: Rect = END.panel;
const RIBBON = END.ribbon;

// Back to title: the results screen's main next step, a primary in Start walk's slot, where the
// hand already knows the next walk starts. It is a separate role from the pages' Back
// (PAGE_LAYOUT.back), the content-sized leave on the Pet shop, Logbook and Help.
const BACK_TO_TITLE = HOME_LAYOUT.startButton;

export const END_LAYOUT = {
  // Back to title's slot: Start walk's rect.
  backToTitle: BACK_TO_TITLE,
  // And Start walk's label, at its size and on its caps.
  backToTitleLabel: HOME_LAYOUT.startLabel,
  // The badge strip, its bottom results.buttonGap over Back to title.
  badges: { ...END.badges, y: BACK_TO_TITLE.y - END.results.buttonGap - END.badges.height },
  breakdown: {
    amountRight: END.breakdown.amountRight,
    label: END.breakdown.label,
    pitch: END.breakdown.pitch,
    top: PANEL.y + END.breakdown.top,
  },
  logo: END.logo,
  panel: PANEL,
  // An owner's row, mirroring the home screen's bubble: a speech bubble from x with its tail
  // at the right pointing at the face in its well, and the owner's full-size name under
  // the well, its capitals nameY under the row's top, centred on the well. The bubble's frame
  // takes frame.top rows over its cream and frame.bottom under it. Its text is a block: a fired
  // row's "{owner} fired you" in the title font over the closing line, whose first capitals sit
  // LABEL_HELP_GAP clear rows under the title font's lowest ink (helpCapDy), or a happy row's
  // closing line alone; from the first line's highest letter ink (letterTop: a body line's
  // ascenders) to the last line's lowest ink. The block is centred down the cream, any odd row
  // left under it, at least pad clear rows above and below; a larger pad would push the tallest
  // panel, three fired rows under six breakdown lines, onto the badges. The bubble is as tall as
  // the block needs and at least as tall as the well, its top on the well's; the row is at least
  // as tall as the name's lowest ink, and the next row starts gap under it. A 1px tan rule width
  // wide from x runs above over the first row.
  quips: {
    bubble: END.quips.bubble,
    face: END.quips.face,
    gap: END.quips.gap,
    name: {
      ...END.quips.name,
      centreX: END.quips.well.x + END.quips.well.size / 2,
    },
    nameY: END.quips.nameY,
    rule: { ...END.quips.rule, above: SEPARATOR.clear + SEPARATOR.height },
    tail: END.quips.tail,
    textX: END.quips.textX,
    well: END.quips.well,
  },
  results: END.results,
  // The return home, under the logo and above the panel: the walker and pack walk up the
  // front path from behind the panel's top edge to the house's step while the owners wave
  // either side. The house, lawn, path and step are part of screen-end; without it a tan path
  // and step cross a strip of lawn. Spots are where feet end up, in pack order, 34 apart so
  // every 40px dog and 40x60 person shows.
  returnHome: END.returnHome,
  ribbon: RIBBON,
  // fx-new-best's 96x48 frame sits ribbonBurst.dx and ribbonBurst.dy from the ribbon.
  ribbonBurst: {
    height: 48,
    width: 96,
    x: RIBBON.x + END.ribbonBurst.dx,
    y: RIBBON.y + END.ribbonBurst.dy,
  },
  // The side column: its labels from x, the zone pips, then TOTAL in the title font with its
  // capitals at totalY and the walk's total beside it in the body font, their capitals ending on
  // one row; the zone count and the total end at right. TOTAL's row ends totalHeight under
  // totalY, under the lowest ink of both. The row sits on a band (sideTotalBand): fill from padX
  // columns left of TOTAL's ink to padX right of the total's, and from padY rows over the row's
  // highest ink to padY under its lowest, a 1px lip row under it and a 1px outline round both.
  // The column ends under the band's outline.
  side: {
    band: {
      fill: "yellow",
      lip: "amber",
      outline: "ink",
      padX: END.side.band.padX,
      padY: END.side.band.padY,
      text: { amount: "forest", label: "plum" },
    },
    pipPitch: END.side.pipPitch,
    pipsY: PANEL.y + END.side.pipsY,
    right: END.side.right,
    totalHeight: END.side.totalHeight,
    totalY: PANEL.y + END.side.totalY,
    x: END.side.x,
  },
  titleY: PANEL.y + END.titleY,
} as const;

// How wide a fired row's header and a closing line may be: from the text column to textRight
// inside the bubble's right edge.
export const QUIP_TEXT_ROOM =
  END_LAYOUT.quips.bubble.x +
  END_LAYOUT.quips.bubble.width -
  END.quips.textRight -
  END_LAYOUT.quips.textX;

// The most lines a closing line wraps onto, while the panel has room for them.
export const QUIP_LINES = END.quipLines;

// How wide the side column's labels may be: from the column to the right edge its zone count
// keeps to.
export const SIDE_LABEL_ROOM = END_LAYOUT.side.right - END_LAYOUT.side.x;

// A breakdown label keeps this far left of its amount.
const AMOUNT_GAP = END.amountGap;

// How wide a breakdown label may be beside an amount whose ink is amountWidth wide.
export function breakdownLabelRoom(amountWidth: number): number {
  const { amountRight, label } = END_LAYOUT.breakdown;
  return amountRight - amountWidth - AMOUNT_GAP - label;
}

// How wide the side column's TOTAL may be beside the walk's total, whose ink is amountWidth
// wide.
export function sideTotalLabelRoom(amountWidth: number): number {
  const { right, x } = END_LAYOUT.side;
  return right - amountWidth - AMOUNT_GAP - x;
}

// The capitals' top of the walk's total in the 2x body font, so its capitals end on the row
// TOTAL's end in the 2x title font, whose capitals start at side.totalY.
export function sideTotalAmountY(body: FontMetrics, title: FontMetrics): number {
  return END_LAYOUT.side.totalY + (title.capHeight - body.capHeight) * TEXT_SCALE;
}

// The band behind TOTAL's row, round TOTAL's ink starting at side.x and the total's ink ending
// at amountInkRight (exclusive): its outline, its fill and the lip under the fill.
// The row's highest ink is the higher of TOTAL's letters' and the total's, whose $ and digits
// rise no higher than the body font's letters.
export function sideTotalBand(
  body: FontMetrics,
  title: FontMetrics,
  amountInkRight: number,
): { fill: Rect; lip: Rect; outline: Rect } {
  const { band, totalY, x } = END_LAYOUT.side;
  const inkTop = Math.min(
    totalY - (title.capTop - title.letterTop) * TEXT_SCALE,
    sideTotalAmountY(body, title) - (body.capTop - body.letterTop) * TEXT_SCALE,
  );
  const top = inkTop - band.padY;
  const left = x - band.padX;
  const fill = {
    height: sideTotalInkBottom() + band.padY - top,
    width: amountInkRight + band.padX - left,
    x: left,
    y: top,
  };
  return {
    fill,
    lip: { ...fill, height: 1, y: fill.y + fill.height },
    outline: { height: fill.height + 3, width: fill.width + 2, x: fill.x - 1, y: fill.y - 1 },
  };
}

// The row under TOTAL's row's lowest ink.
function sideTotalInkBottom(): number {
  return END_LAYOUT.side.totalY + END_LAYOUT.side.totalHeight;
}

// The row under the side column: under the band's outline, which ends a lip and an outline row
// under its padY.
function sideBottom(): number {
  return sideTotalInkBottom() + END_LAYOUT.side.band.padY + 2;
}

// An owner's row: whether the owner fired you, and how many lines its closing line takes.
export interface QuipText {
  readonly fired: boolean;
  readonly lines: number;
}

export interface QuipRow extends QuipText {
  readonly nameBottom: number;
}

// The fonts an owner's row is set in: the header in title, the closing line in body.
interface QuipFonts {
  readonly body: FontMetrics;
  readonly title: FontMetrics;
}

// How far a row's first line inks above its capitals at 2x: a body line's ascenders, or none
// for a fired row's header, whose letters start on its capitals.
function quipRise(fonts: QuipFonts, row: QuipText): number {
  const first = row.fired ? fonts.title : fonts.body;
  return (first.capTop - first.letterTop) * TEXT_SCALE;
}

// From a row's first capitals (a fired row's header's, else its closing line's) to its closing
// line's first capitals.
function quipHeaderDy(fonts: QuipFonts, row: QuipText): number {
  return row.fired ? helpCapDy(fonts.title, TEXT_SCALE) : 0;
}

// A row's text block: from its first line's highest letter ink to its closing line's lowest
// ink, on lines lines of the body font at 2x.
function quipBlockHeight(fonts: QuipFonts, row: QuipText): number {
  const lines = inkRowsOfLines(fonts.body, row.lines) * TEXT_SCALE;
  return quipRise(fonts, row) + quipHeaderDy(fonts, row) + lines;
}

// An owner's bubble's height: its frame, pad clear rows either side of the text block, and at
// least the well's height.
export function quipBubbleHeight(fonts: QuipFonts, row: QuipText): number {
  const { bubble, well } = END_LAYOUT.quips;
  const { bottom, top } = bubble.frame;
  return Math.max(well.size, top + bubble.pad + quipBlockHeight(fonts, row) + bubble.pad + bottom);
}

// Where a line of an owner's name goes, from the row's top: its capitals' top and ink centre. A line
// that fits the column centres under the well, index line pitches down; a wider word ends its ink
// on the well's right edge and drops wideGap rows clear under the bubble.
export function quipNamePlace(
  fonts: QuipFonts,
  row: QuipText,
  ink: {
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
    readonly top: number;
  },
  index: number,
): { capTop: number; centreX: number } {
  const { name, nameY, well } = END_LAYOUT.quips;
  const width = ink.right - ink.left;
  const capTop = nameY + index * name.linePitch;
  if (width <= name.room) {
    return { capTop, centreX: name.centreX };
  }
  return {
    capTop: Math.max(capTop, quipBubbleHeight(fonts, row) + name.wideGap - ink.top),
    centreX: Math.min(name.centreX, well.x + well.size - width / 2),
  };
}

// The lowest ink of an owner's name, from the row's top.
export function quipNameBottom(
  fonts: QuipFonts,
  row: QuipText,
  lines: readonly {
    readonly ink: {
      readonly bottom: number;
      readonly left: number;
      readonly right: number;
      readonly top: number;
    };
  }[],
): number {
  return Math.max(
    0,
    ...lines.map((line, i) => quipNamePlace(fonts, row, line.ink, i).capTop + line.ink.bottom),
  );
}

// An owner's row's height: its bubble's, and at least down to the lowest ink of the name under
// the well.
export function quipRowHeight(fonts: QuipFonts, row: QuipRow): number {
  return Math.max(quipBubbleHeight(fonts, row), row.nameBottom);
}

// The text block's highest ink, from the row's top: the block centred down the bubble's cream,
// any odd row left under it.
export function quipInkTop(fonts: QuipFonts, row: QuipText): number {
  const { bottom, top } = END_LAYOUT.quips.bubble.frame;
  const cream = quipBubbleHeight(fonts, row) - top - bottom;
  return top + Math.floor((cream - quipBlockHeight(fonts, row)) / 2);
}

// The row's first capitals, from its top: a fired row's header's, else its closing line's.
export function quipCapsTop(fonts: QuipFonts, row: QuipText): number {
  return quipInkTop(fonts, row) + quipRise(fonts, row);
}

// The closing line's first capitals, from the row's top: under a fired row's header, or the
// row's first capitals on a happy row.
export function quipTextY(fonts: QuipFonts, row: QuipText): number {
  return quipCapsTop(fonts, row) + quipHeaderDy(fonts, row);
}

// The breakdown ends a pitch under its last line's top; the side column ends under its total's
// band.
// The divider band follows whichever summary column ends lower. The panel ends PANEL_FOOT
// under the last owner row.
const DIVIDER_BAND = dividerBandSize(SEPARATOR.height);
const PANEL_FOOT = END.panelFoot;

interface EndPanelLayout {
  panel: typeof PANEL;
  // Each owner's row: its top, its height and its bubble's.
  rows: { bubble: number; height: number; top: number }[];
}

// The panel's divider follows the painted earnings ink or the Total band, whichever is lower.
export function endPanelLayout(
  fonts: QuipFonts,
  earningsInk: { readonly bottom: number },
  quipRows: readonly QuipRow[],
): EndPanelLayout {
  const top = Math.max(earningsInk.bottom, sideBottom()) + DIVIDER_BAND;
  return placeOwnerRows(fonts, top, quipRows);
}

function placeOwnerRows(
  fonts: QuipFonts,
  ownerTop: number,
  quipRows: readonly QuipRow[],
): EndPanelLayout {
  const { quips } = END_LAYOUT;
  let top = ownerTop;
  const shown = quipRows.length === 0 ? [{ fired: false, lines: 1, nameBottom: 0 }] : quipRows;
  const rows = shown.map((quip) => {
    const row = { bubble: quipBubbleHeight(fonts, quip), height: quipRowHeight(fonts, quip), top };
    top += row.height + quips.gap;
    return row;
  });
  const last = rows.at(-1);
  const rowsBottom = last === undefined ? top : last.top + last.height;
  return { panel: { ...PANEL, height: rowsBottom + PANEL_FOOT - PANEL.y }, rows };
}

// The badge strip for rows rows of badges: badges, grown up into the panel's room as tall as
// its rows need (badgeStripMinHeight), its bottom kept over Back to title.
export function endBadgeStrip(rows: number): Rect {
  const { badges } = END_LAYOUT;
  const height = Math.max(badges.height, badgeStripMinHeight(rows));
  return { ...badges, height, y: badges.y + badges.height - height };
}

// Bound owner rows between the fixed summary and badges, retaining their full scrollable content.
// The badge panel centres in the remaining band, retaining its 3px clearance over Back to title.
export function endResultsPlacement(badgeRows: number, layout: EndPanelLayout) {
  const { panel, rows } = layout;
  const strip = endBadgeStrip(badgeRows);
  const bottom = END_LAYOUT.backToTitle.y - END_LAYOUT.results.buttonGap;
  const badgeHeight = badgeRows > 0 ? strip.height : 0;
  const height = Math.min(panel.height, bottom - badgeHeight - panel.y);
  const ownerTop = (rows[0]?.top ?? panel.y) - END_LAYOUT.quips.rule.above;
  const viewportHeight = panel.y + height - PANEL_FOOT - ownerTop;
  if (viewportHeight <= 0) {
    throw new RangeError("Allocated end-screen content has no owner-row viewport");
  }
  const latestTop = bottom - badgeHeight - height;
  const home = END_LAYOUT.returnHome;
  const feetBottom = Math.max(
    home.walker.y,
    ...home.dogs.map(({ y }) => y),
    ...home.owners.map(({ y }) => y),
  );
  const y = Math.min(feetBottom + END_LAYOUT.results.heroGap, latestTop);
  const placed = { ...panel, height, y };
  return {
    offsetY: y - panel.y,
    ownerRows: {
      contentHeight: panel.y + panel.height - PANEL_FOOT - ownerTop,
      viewport: { height: viewportHeight, width: panel.width, x: panel.x, y: ownerTop },
    },
    panel: placed,
    strip: {
      ...strip,
      height: badgeHeight,
      y: Math.floor((placed.y + placed.height + bottom - badgeHeight) / 2),
    },
  };
}

// Whether a panel ends above the badge strip while badgeRows rows of badges show, or else
// within the strip's area, which it then grows into.
export function endPanelFits(badgeRows: number, panel: typeof PANEL): boolean {
  const strip = endBadgeStrip(badgeRows);
  return panel.y + panel.height <= (badgeRows > 0 ? strip.y : strip.y + strip.height);
}

// Keep the established content density. The bounded viewport absorbs any additional divider room.
function previewFits(
  fonts: QuipFonts,
  badgeRows: number,
  breakdownLines: number,
  owners: readonly QuipRow[],
): boolean {
  const { breakdown } = END_LAYOUT;
  const earningsEnd = breakdown.top + breakdownLines * breakdown.pitch;
  const ownerTop = Math.max(earningsEnd, sideBottom()) + END.results.dividerBudget;
  return endPanelFits(badgeRows, placeOwnerRows(fonts, ownerTop, owners).panel);
}

// The rows count badges take on the end screen (badgeStripRows), or one when the panel, every
// owner's row on one line, would not end above more.
export function endBadgeRows(
  fonts: QuipFonts,
  breakdownLines: number,
  owners: readonly Pick<QuipRow, "fired" | "nameBottom">[],
  count: number,
): number {
  const rows = badgeStripRows(count);
  const oneLine = owners.map((owner) => ({ ...owner, lines: 1 }));
  return rows <= 1 || previewFits(fonts, rows, breakdownLines, oneLine) ? rows : 1;
}

// The lines each owner's row gets: the lines it wants, from the top row down, while the panel
// still fits with every row after it on one line; one line once it would not.
export function grantedQuipLines(
  fonts: QuipFonts,
  badgeRows: number,
  breakdownLines: number,
  wanted: readonly QuipRow[],
): number[] {
  return wanted.reduce<number[]>((granted, row, i) => {
    const above = granted.map((lines, j) => ({ ...wanted[j]!, lines }));
    const rest = wanted.slice(i + 1).map((owner) => ({ ...owner, lines: 1 }));
    const fits = previewFits(fonts, badgeRows, breakdownLines, [...above, row, ...rest]);
    return [...granted, fits ? row.lines : 1];
  }, []);
}
