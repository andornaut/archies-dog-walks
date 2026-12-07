import { readFileSync } from "node:fs";

import { decodePng } from "@andornaut/art-kit/build/png";
import { fillLine } from "@andornaut/game-kit/runtime/lines";
import { insetRect, type Rect, rectsOverlap } from "@andornaut/game-kit/runtime/rect";
import { inkRowsFromCapTop, inkRowsOfLines } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { fittingText } from "@andornaut/game-kit/runtime/text/textFit";
import { describe, expect, it } from "vitest";

import { gameData } from "../data/index.ts";
import { SCREEN_CONFIG } from "../data/screen.ts";
import { MIN_TAP_SIZE } from "../layout/screenLayout.ts";
import { signedShortDollarText } from "../presentation/currency.ts";
import { defined } from "../testing/defined.ts";
import { fontFileMetrics, fontInkRows, inkWidth, placedInk } from "../testing/fontInk.ts";
import { SEPARATOR } from "../ui/separator.ts";
import { TEXT_SCALE, TEXT_STYLE, textOnLines } from "../ui/textFit.ts";
import { cents } from "../units.ts";
import {
  BADGE_STRIP,
  badgeNameTops,
  badgeStripHits,
  badgeStripRows,
  CELEBRATION_PANEL,
  panelBadgeStrip,
} from "./badgesView.ts";
import {
  END_LAYOUT,
  endBadgeRows,
  endBadgeStrip,
  endPanelFits,
  endPanelLayout,
  endResultsPlacement,
  grantedQuipLines,
  QUIP_LINES,
  QUIP_TEXT_ROOM,
  quipBubbleHeight,
  quipCapsTop,
  quipInkTop,
  type QuipRow,
  quipRowHeight,
  quipTextY,
  sideTotalAmountY,
  sideTotalBand,
} from "./endLayout.ts";
import { MENU_TEXT_FIELDS } from "./menuText.ts";

const { badges, breakdown, panel: most, quips, side } = END_LAYOUT;
const BODY = fontFileMetrics("font-body");
const TITLE = fontFileMetrics("font-title");
const FONTS = { body: BODY, title: TITLE };

// Fees, tips and card costs always show, the other earnings only sometimes, so a breakdown
// runs from 3 lines to one per kind of earnings but one, since the Walk bonus (a finished walk)
// and cash lost (every owner fired you) never show together; a walk has one owner's row per
// dog, up to a slot each.
const MOST_LINES = Object.keys(gameData.menuText.end.earnings).length - 1;
const MOST_OWNERS = SCREEN_CONFIG.dogSlotCount;
function earningsEdge(lines: number) {
  const bottom = breakdown.top + (lines - 1) * breakdown.pitch + inkRowsFromCapTop(BODY) * 2;
  return { bottom };
}
const quipRows = (count: number, fired: boolean, lines: readonly number[]): QuipRow[] =>
  Array.from({ length: count }, (_, i) => ({
    fired,
    lines: lines[i] ?? 1,
    nameBottom: END_LAYOUT.quips.nameY + inkRowsFromCapTop(BODY) * TEXT_SCALE,
  }));
describe("the side column's total row", () => {
  const amountY = sideTotalAmountY(BODY, TITLE);

  it("ends TOTAL's capitals and the walk's total's on one row at 2x, the row under both inks", () => {
    expect(amountY + BODY.capHeight * 2).toBe(side.totalY + TITLE.capHeight * 2);
    const lowest = Math.max(
      side.totalY + inkRowsFromCapTop(TITLE) * 2,
      amountY + inkRowsFromCapTop(BODY) * 2,
    );
    expect(side.totalY + side.totalHeight).toBe(lowest);
  });
});

// TOTAL's band, round TOTAL and a walk's total: nothing, a short and a long one, a loss and the
// short form from a thousand dollars.
describe("the side column's total band", () => {
  const { band } = side;
  const amountY = sideTotalAmountY(BODY, TITLE);
  const amounts = [0, -1500, 123_400].map((amount) => signedShortDollarText(cents(amount)));
  const label = gameData.menuText.end.total;
  const labelInk = placedInk("font-title", TEXT_STYLE, label);
  // The band round a total whose ink ends at the side column's right.
  const placed = () => sideTotalBand(BODY, TITLE, side.right);

  // padX columns either side of the ink, a lip row under the fill and an outline round both,
  // under the zone count's ink and inside the panel's frame.
  it("pads the ink by padX, with a lip and outline, under the zone count inside the frame", () => {
    const { fill, lip, outline } = placed();
    expect(side.x + labelInk.left - fill.x).toBe(band.padX);
    expect(fill.x + fill.width - side.right).toBe(band.padX);
    expect(lip).toEqual({ ...fill, height: 1, y: fill.y + fill.height });
    expect(outline).toEqual({
      height: fill.height + lip.height + 2,
      width: fill.width + 2,
      x: fill.x - 1,
      y: fill.y - 1,
    });
    expect(outline.y).toBeGreaterThan(side.pipsY + inkRowsFromCapTop(BODY) * 2);
    expect(outline.x + outline.width).toBeLessThanOrEqual(most.x + most.width - 2);
  });

  // The row's ink, TOTAL's and the amount's, from its highest row to its lowest.
  const rowInk = (amount: string) => {
    const title = fontInkRows("font-title", TEXT_STYLE, label);
    const body = fontInkRows("font-body", TEXT_STYLE, amount);
    return {
      bottom: Math.max(side.totalY + title.bottom, amountY + body.bottom),
      top: Math.min(side.totalY + title.top, amountY + body.top),
    };
  };

  it.each(amounts)("holds the row's ink with %s at least padY rows inside the fill", (amount) => {
    const { fill } = placed();
    const ink = rowInk(amount);
    expect(ink.top - fill.y).toBeGreaterThanOrEqual(band.padY);
    expect(fill.y + fill.height - ink.bottom).toBeGreaterThanOrEqual(band.padY);
  });

  // Over the $ every total starts with, and under the row's lowest ink, descenders included.
  it("pads the row's highest ink and its fonts' lowest by exactly padY rows", () => {
    const { fill } = placed();
    expect(Math.min(...amounts.map((amount) => rowInk(amount).top)) - fill.y).toBe(band.padY);
    expect(fill.y + fill.height - (side.totalY + side.totalHeight)).toBe(band.padY);
  });

  // Each extra breakdown line moves the owners' rule down or leaves it in place.
  it("clears the owners' rule even with the shortest breakdown", () => {
    const { outline } = placed();
    const { rows } = endPanelLayout(FONTS, earningsEdge(3), quipRows(1, false, []));
    const rule = (rows[0]?.top ?? 0) - quips.rule.above;
    expect(rule - (outline.y + outline.height)).toBeGreaterThanOrEqual(SEPARATOR.clear);
  });
});

describe("endPanelLayout", () => {
  it.each([
    [3, 1, false],
    [4, 2, true],
    [MOST_LINES, MOST_OWNERS, false],
    [MOST_LINES, MOST_OWNERS, true],
  ] as const)(
    "fits %i breakdown lines and %i owners' rows (fired: %s), each row under the last",
    (lines, rows, fired) => {
      const natural = endPanelLayout(FONTS, earningsEdge(lines), quipRows(rows, fired, []));
      const { panel, rows: placed } = natural;
      // The breakdown's last line's ink and the side column's total stay over the rule.
      const listInk = breakdown.top + (lines - 1) * breakdown.pitch + inkRowsFromCapTop(BODY) * 2;
      const above = Math.max(listInk, side.totalY + side.totalHeight);
      const top = placed[0]?.top ?? 0;
      const rule = top - quips.rule.above;
      const last = placed.at(-1);
      expect(rule - above).toBeGreaterThanOrEqual(SEPARATOR.clear);
      expect(top - rule - SEPARATOR.height).toBe(SEPARATOR.clear);
      expect(panel.y + panel.height).toBe((last?.top ?? 0) + (last?.height ?? 0) + 8);
      const fitted = endResultsPlacement(1, natural);
      expect(endPanelFits(1, { ...fitted.panel, y: panel.y })).toBe(true);
      expect(fitted.ownerRows.contentHeight).toBeGreaterThanOrEqual(
        fitted.ownerRows.viewport.height,
      );
      expect(fitted.ownerRows.viewport.y + fitted.ownerRows.contentHeight).toBe(
        (last?.top ?? 0) + (last?.height ?? 0),
      );
      const two = endPanelLayout(FONTS, earningsEdge(lines), quipRows(rows, fired, [2, 2, 2])).rows;
      two.slice(1).forEach((row, i) => {
        const above = two[i];
        expect(row.top).toBe((above?.top ?? 0) + (above?.height ?? 0) + quips.gap);
      });
    },
  );

  it("keeps the base panel above the badges", () => {
    expect(most.y + most.height).toBeLessThanOrEqual(badges.y);
  });
});

describe("results and badge placement", () => {
  it.each([
    ["short results", 3, 1, false, 1],
    ["tall normal results", 5, 3, true, 2],
    ["tall cheat results", 6, 3, true, 1],
    ["results without badges", 5, 3, true, 0],
  ] as const)(
    "fits %s and centres the allocated badge panel above the button",
    (_, lines, owners, fired, badgeRows) => {
      const original = endPanelLayout(FONTS, earningsEdge(lines), quipRows(owners, fired, []));
      const placed = endResultsPlacement(badgeRows, original);
      expect(placed.panel.y).toBeGreaterThanOrEqual(original.panel.y);
      expect(placed.panel.height).toBeLessThanOrEqual(original.panel.height);
      expect(placed.offsetY).toBe(placed.panel.y - original.panel.y);
      expect(placed.ownerRows.contentHeight).toBeGreaterThanOrEqual(
        placed.ownerRows.viewport.height,
      );
      const bottom = END_LAYOUT.backToTitle.y - END_LAYOUT.results.buttonGap;
      const before = placed.strip.y - placed.panel.y - placed.panel.height;
      const after = bottom - placed.strip.y - placed.strip.height;
      expect(before).toBeGreaterThanOrEqual(0);
      expect(after - before).toBeGreaterThanOrEqual(0);
      expect(after - before).toBeLessThanOrEqual(1);
      expect(placed.strip.height).toBe(badgeRows === 0 ? 0 : endBadgeStrip(badgeRows).height);
      if (badgeRows > 0) {
        const count = badgeRows === 1 ? 3 : BADGE_STRIP.perRow + 1;
        const originalHits = badgeStripHits(endBadgeStrip(badgeRows), badgeRows, count);
        badgeStripHits(placed.strip, badgeRows, count).forEach((hit, i) => {
          expect(hit.width).toBe(originalHits[i]?.width);
          expect(hit.height).toBe(originalHits[i]?.height);
          expect(rectsOverlap(hit, placed.panel)).toBe(false);
          expect(rectsOverlap(hit, END_LAYOUT.backToTitle)).toBe(false);
        });
      }
    },
  );

  it("rejects fixed content that leaves no visible owner-row viewport", () => {
    const layout = endPanelLayout(FONTS, earningsEdge(3), quipRows(1, false, []));
    layout.rows[0]!.top = endBadgeStrip(2).y + quips.rule.above;
    expect(() => endResultsPlacement(2, layout)).toThrow(RangeError);
  });
});

describe("grantedQuipLines", () => {
  it.each([
    [0, MOST_LINES, true, [2, 2, 2]],
    [1, 3, true, [2, 2, 1]],
    [2, 3, true, [2, 1, 1]],
    [2, 3, false, [2, 2, 2]],
    [1, MOST_LINES, true, [1, 1, 1]],
  ] as const)(
    "grants second lines from the top with %i badge rows, %i earnings lines and fired %s",
    (badgeRows, lines, fired, expected) => {
      const wanted = quipRows(MOST_OWNERS, fired, [2, 2, 2]);
      const granted = grantedQuipLines(FONTS, badgeRows, lines, wanted);
      expect(granted).toEqual(expected);
      const layout = (given: readonly number[]) =>
        endPanelLayout(FONTS, earningsEdge(lines), quipRows(MOST_OWNERS, fired, given));
      const allocated = endResultsPlacement(badgeRows, layout(granted));
      expect(allocated.panel.y + allocated.panel.height).toBeLessThanOrEqual(allocated.strip.y);
    },
  );

  it.each([0, 1, BADGE_STRIP.maxRows])(
    "keeps the badge strip's area above the button with %i rows of badges",
    (rows) => {
      const strip = endBadgeStrip(rows);
      expect(strip.y + strip.height).toBeLessThanOrEqual(END_LAYOUT.backToTitle.y);
    },
  );
});

describe("endBadgeRows", () => {
  const { perRow } = BADGE_STRIP;
  // With three fired owners, the threshold for a second badge row lies between four and
  // five breakdown lines.
  it.each([
    [MOST_LINES, MOST_OWNERS, true, 0, 0],
    [MOST_LINES, MOST_OWNERS, true, perRow, 1],
    [4, MOST_OWNERS, true, perRow + 1, 2],
    [5, MOST_OWNERS, true, perRow + 1, 1],
    [MOST_LINES, 1, false, perRow + 1, 2],
  ] as const)(
    "ends %i lines and %i owners' rows (fired: %s) above %i badges in %i rows",
    (lines, ownersCount, fired, count, expected) => {
      const owners = quipRows(ownersCount, fired, []);
      const badgeRows = endBadgeRows(FONTS, lines, owners, count);
      expect(badgeRows).toBe(expected);
      const allocated = endResultsPlacement(
        badgeRows,
        endPanelLayout(FONTS, earningsEdge(lines), owners),
      );
      expect(allocated.panel.y + allocated.panel.height).toBeLessThanOrEqual(allocated.strip.y);
    },
  );

  it("retains complete mandatory owner rows when badges require a bounded viewport", () => {
    const owners = quipRows(3, true, []);
    const allocated = endResultsPlacement(1, endPanelLayout(FONTS, earningsEdge(5), owners));
    expect(allocated.ownerRows.contentHeight).toBeGreaterThan(allocated.ownerRows.viewport.height);
    expect(allocated.panel.y + allocated.panel.height).toBeLessThanOrEqual(allocated.strip.y);
  });
});

// An owner's row, mirrored: the bubble at the left, the face's well right of the bubble's
// tail, and the owner's name under the well inside the panel's frame.
describe("an owner's row", () => {
  const { bubble, face, nameY, textX, well } = quips;
  const bodyInk = inkRowsFromCapTop(BODY);

  // ui-quip's cream rows down its middle column: its frame is every row above and below them.
  it("takes the bubble's frame rows from ui-quip", () => {
    const png = decodePng(readFileSync("public/art/images/ui-quip.png"));
    const column = Math.floor(png.width / 2);
    const colour = (row: number) => {
      const at = (row * png.width + column) * 4;
      return png.data.subarray(at, at + 4).join();
    };
    const cream = colour(Math.floor(png.height / 2));
    const rows = Array.from({ length: png.height }, (_, row) => colour(row) === cream);
    const frame = { bottom: png.height - 1 - rows.lastIndexOf(true), top: rows.indexOf(true) };
    expect(frame).toEqual(bubble.frame);
  });

  // Closing lines from the data, wrapped as the end screen wraps them: each kind of row's
  // widest line alone, and with its shortest after it, which takes two lines. A fired row's
  // header names the owner with the widest header.
  const width = (font: string, text: string) => inkWidth(font, TEXT_STYLE, text);
  const wrap = (text: string) =>
    fittingText(
      textOnLines(QUIP_LINES),
      (style, line) => inkWidth("font-body", style, line),
      QUIP_TEXT_ROOM,
      text,
    ).lines;
  const header = Object.values(gameData.dogs)
    .map(({ owner }) =>
      fillLine(MENU_TEXT_FIELDS.end, gameData.menuText.end, "firedYou", { owner: owner.name }),
    )
    .sort((a, b) => width("font-title", b) - width("font-title", a))[0];
  const rows = (["happier", "fired"] as const).flatMap((moment) => {
    const said = Object.values(gameData.quips)
      .flatMap((moments) => moments[moment])
      .sort((a, b) => width("font-body", b) - width("font-body", a));
    const widest = said[0] ?? "";
    return [widest, `${widest} ${said.at(-1) ?? ""}`].map((text) => {
      const shown = wrap(text);
      return { fired: moment === "fired", lines: shown.length, shown, text };
    });
  });

  it("covers a one-line and a two-line closing line on each kind of row", () => {
    expect(rows.map(({ fired, lines }) => ({ fired, lines }))).toEqual([
      { fired: false, lines: 1 },
      { fired: false, lines: 2 },
      { fired: true, lines: 1 },
      { fired: true, lines: 2 },
    ]);
  });

  // The block runs from the first line's highest letter ink to the closing line's lowest ink as
  // the font metrics give them, so every line in a font sits alike, and holds the text's ink.
  it.each(rows)(
    "centres $text down the bubble's cream, any odd row under it",
    ({ fired, lines, shown }) => {
      const row = { fired, lines };
      const height = quipBubbleHeight(FONTS, row);
      const textY = quipTextY(FONTS, row);
      const blockTop = quipInkTop(FONTS, row);
      const blockBottom = textY + inkRowsOfLines(BODY, lines) * TEXT_SCALE;
      const above = blockTop - bubble.frame.top;
      const below = height - bubble.frame.bottom - blockBottom;
      expect(above).toBeGreaterThanOrEqual(bubble.pad);
      expect([0, 1]).toContain(below - above);
      const first = fired
        ? fontInkRows("font-title", TEXT_STYLE, header ?? "")
        : fontInkRows("font-body", TEXT_STYLE, shown[0] ?? "");
      const last = fontInkRows("font-body", TEXT_STYLE, shown.at(-1) ?? "");
      expect(quipCapsTop(FONTS, row) + first.top).toBeGreaterThanOrEqual(blockTop);
      const lastTop = textY + (lines - 1) * BODY.lineHeight * TEXT_SCALE;
      expect(lastTop + last.bottom).toBeLessThanOrEqual(blockBottom);
    },
  );

  // A one-line happy row's bubble is the well's height; any other grows down to hold its text.
  it.each(rows)(
    "sizes $text's bubble at least the well's height, the row ending under it and the name",
    ({ fired, lines }) => {
      const row = { fired, lines };
      const height = quipBubbleHeight(FONTS, row);
      expect(height).toBeGreaterThanOrEqual(well.size);
      expect(height === well.size).toBe(!fired && lines === 1);
      const nameBottom = nameY + bodyInk * TEXT_SCALE;
      expect(quipRowHeight(FONTS, { ...row, nameBottom })).toBe(Math.max(height, nameBottom));
    },
  );

  // The bubble starts on the well's top; the name sits under the well.
  it("puts the bubble at the left and the well at the right, inside the panel's frame", () => {
    expect(well.y).toBe(0);
    expect(well.y + well.size).toBeLessThanOrEqual(nameY);
    expect(bubble.x).toBeGreaterThanOrEqual(most.x + 2);
    expect(textX).toBeGreaterThan(bubble.x);
    expect(bubble.x + bubble.width).toBeLessThan(well.x);
    expect(well.x + well.size).toBeLessThanOrEqual(most.x + most.width - 2);
    expect(face.x).toBeGreaterThanOrEqual(well.x);
    expect(face.y).toBeGreaterThanOrEqual(well.y);
  });
});

// A badge strip's names wrap at 2x onto up to its lines (every name fits them:
// ui/textRoles.test.ts).
describe("a badge strip's names", () => {
  // The title, the badges and a 2-line name each keep their ink inside the panel's 2px frame,
  // in order down the strip: the end screen's and a celebration's over the home screen. The
  // last of the most rows' badges keeps inside the frame too.
  it.each([
    ["the end screen", badges.height, endBadgeStrip(BADGE_STRIP.maxRows).height],
    ["a celebration", CELEBRATION_PANEL.badgesHeight, CELEBRATION_PANEL.badgesHeight],
  ] as const)("keeps %s's strip and its last row of badges inside its panel", (_, height, full) => {
    const { maxRows, perRow } = BADGE_STRIP;
    const titleInk = BADGE_STRIP.titleY + inkRowsFromCapTop(TITLE) * TEXT_SCALE;
    const badgeBottom = BADGE_STRIP.badgeTop + BADGE_STRIP.badgeSize;
    const tops = badgeNameTops(BADGE_STRIP.nameLines, 0);
    const nameInk = (tops.at(-1) ?? 0) + inkRowsFromCapTop(BODY) * TEXT_SCALE;
    expect(titleInk).toBeLessThanOrEqual(BADGE_STRIP.badgeTop);
    expect(tops[0]).toBeGreaterThan(badgeBottom);
    expect(nameInk).toBeLessThanOrEqual(height - 2);
    const rect = { height: full, width: CELEBRATION_PANEL.width, x: 0, y: 0 };
    const last = defined(panelBadgeStrip(rect, maxRows, perRow * maxRows).slots.at(-1));
    expect(last.top + BADGE_STRIP.badgeSize).toBeLessThanOrEqual(full - BADGE_STRIP.frame);
  });
});

describe("a badge strip's tap targets", () => {
  const { badgeSize, frame, maxNamed, maxRows, nameLines, perRow } = BADGE_STRIP;
  const half = badgeSize / 2;
  const within = (outer: Rect, inner: Rect) =>
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height;
  // The end screen's strip of count badges, in the rows they take.
  const laid = (count: number) => {
    const rows = badgeStripRows(count);
    const rect = endBadgeStrip(rows);
    const hits = badgeStripHits(rect, rows, count);
    return { hits, rect, strip: panelBadgeStrip(rect, rows, count) };
  };

  // Each target at least the minimum inside the panel's frame, covering its badge and name,
  // edge to edge with the next, and each row centred on the strip.
  const counts = [1, maxNamed, maxNamed + 1, perRow, perRow + 1, perRow + 2, perRow * maxRows];
  it.each(counts)("covers %i badges and names edge to edge, rows centred", (count) => {
    const { hits, rect, strip } = laid(count);
    const inner = insetRect(frame, rect);
    const nameInkBottom =
      defined(badgeNameTops(nameLines, rect.y).at(-1)) + inkRowsFromCapTop(BODY) * TEXT_SCALE;
    hits.forEach((hit, i) => {
      expect(Math.min(hit.width, hit.height)).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
      expect(within(inner, hit)).toBe(true);
      const { centreX, top } = defined(strip.slots[i]);
      const badge = { height: badgeSize, width: badgeSize, x: centreX - half, y: rect.y + top };
      expect(within(hit, badge)).toBe(true);
      if (strip.named) {
        expect(hit.y + hit.height).toBeGreaterThanOrEqual(nameInkBottom);
      }
      // The next target is beside it in its row, or starts the row under it.
      const next = hits[i + 1];
      if (next !== undefined) {
        expect(next.y === hit.y ? next.x : next.y).toBe(
          next.y === hit.y ? hit.x + hit.width : hit.y + hit.height,
        );
      }
      hits.slice(i + 1).forEach((other) => {
        expect(rectsOverlap(hit, other)).toBe(false);
      });
    });
    const centre = rect.x + rect.width / 2;
    for (const top of new Set(hits.map(({ y }) => y))) {
      const row = hits.filter(({ y }) => y === top);
      const left = defined(row[0]).x;
      const right = defined(row.at(-1)).x + defined(row.at(-1)).width;
      expect(Math.abs(left + right - 2 * centre)).toBeLessThanOrEqual(1);
    }
  });
});
