import { wrapWords } from "@andornaut/game-kit/runtime/lines";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { FORM_ROW_SPACING } from "@andornaut/game-kit/runtime/ui/formRow";

import { dogFaceKey } from "../assets/index.ts";
import type { GameData } from "../data/index.ts";
import type { SaveDocument } from "../save/index.ts";
import { PALETTE, separatorBetween, stackRows, TEXT_SCALE } from "../ui/index.ts";
import {
  BADGE_STRIP,
  BADGE_TEXT_COLOURS,
  badgeProgress,
  type BadgeView,
  earnedText,
  wallCell,
} from "./badgesView.ts";
import type {
  DetailArt,
  DetailFramed,
  DetailMeasure,
  DetailText,
} from "./details/detailCardView.ts";
import { type PageFill, type ShopPageView, shopPageView } from "./shopPageView.ts";
import {
  badgesBottom,
  earnedBand,
  earnedCheck,
  STATS_LAYOUT,
  STATS_TABS,
  statsListFrame,
  type StatsTab,
  wallLineTops,
  wallRowHeight,
} from "./statsLayout.ts";
import { dogRows, dogSummary, walkSummaries } from "./statsView.ts";

// The Logbook laid out as one view the HTML interface draws (src/hud/dom/logbook.ts). Every rect
// and text origin is in game pixels; the open tab's content is laid out from the list's
// unscrolled top, and the page moves it up by the scroll and clips it to the list's frame.

// A row of the open tab, drawn as one group: its fills and framed bands under its art under its
// text, laid out in rect. A badge's row is its control, named label, that opens the badge at
// index on the wall.
export interface LogbookRow {
  readonly art: readonly DetailArt[];
  readonly badge?: { readonly index: number; readonly label: string };
  readonly fills: readonly PageFill[];
  readonly framed: readonly DetailFramed[];
  readonly rect: Rect;
  readonly texts: readonly DetailText[];
}

// The open tab's content: its rows top to bottom, which is their focus order, the 1px rules
// between them, and its bottom.
export interface LogbookContent {
  readonly bottom: number;
  readonly rows: readonly LogbookRow[];
  readonly separators: readonly Rect[];
}

export interface LogbookView {
  readonly content: LogbookContent;
  // The list's frame, which clips the content, and its values' right edge.
  readonly frame: { readonly rect: Rect; readonly right: number };
  readonly page: ShopPageView;
}

// Beyond the detail card's measures: a 2x body line's visible ink, its top and bottom rows from
// the line's capitals' top.
export type LogbookMeasure = Pick<
  DetailMeasure,
  "art" | "body" | "hasTag" | "inkWidth" | "title" | "titleInk" | "wrapNote"
> & {
  readonly bodyInk: (line: string) => { readonly bottom: number; readonly top: number };
};

const LEFT = STATS_LAYOUT.rows.left;
const PITCH = STATS_LAYOUT.rows.pitch;
const DOGS = STATS_LAYOUT.dogs;
const WALL = STATS_LAYOUT.wall;
const EARNED = WALL.earned;
const WALL_TEXT = STATS_LAYOUT.wallText;
const BADGE_SIZE = BADGE_STRIP.badgeSize;

type Data = Parameters<typeof badgeProgress>[0] & Pick<GameData, "dogs" | "menuText">;

// A row as a tab lays it out: the parts it adds to it, in rect.
interface Parts {
  readonly art: DetailArt[];
  readonly fills: PageFill[];
  readonly framed: DetailFramed[];
  readonly rect: Rect;
  readonly texts: DetailText[];
}

// An empty row across the rows from the left to right, height tall from y.
function row(right: number, y: number, height: number): Parts {
  return {
    art: [],
    fills: [],
    framed: [],
    rect: { height, width: right - LEFT, x: LEFT, y },
    texts: [],
  };
}

// Body text at 2x in plum unless told otherwise, left-aligned with its pen, or a title label's
// ink, at x, or its ink ending at x (inkRight).
function text(
  parts: Parts,
  at: { x: number; y: number },
  value: string,
  style: {
    align?: "inkRight";
    colour?: number;
    focusColour?: number;
    font?: "body" | "title";
  } = {},
): void {
  parts.texts.push({
    ...(style.align === undefined ? {} : { align: style.align }),
    capTop: at.y,
    colour: style.colour ?? PALETTE.plum,
    ...(style.focusColour === undefined ? {} : { focusColour: style.focusColour }),
    ...(style.font === undefined ? {} : { font: style.font }),
    lines: [value],
    scale: TEXT_SCALE,
    x: at.x,
  });
}

// Body text whose ink ends at right, as a label the canvas moves there (placeInkRight).
function textInkRight(
  parts: Parts,
  at: { right: number; y: number },
  value: string,
  colour: number = PALETTE.plum,
): void {
  text(parts, { x: at.right, y: at.y }, value, { align: "inkRight", colour });
}

// Pack complete count phrases together, splitting only a clause wider than the column.
export function summaryLines(
  measure: Pick<LogbookMeasure, "inkWidth" | "wrapNote">,
  room: number,
  clauses: readonly string[],
): string[] {
  const lines: string[] = [];
  for (const [index, clause] of clauses.entries()) {
    const value = clause + (index < clauses.length - 1 ? "," : "");
    const last = lines.at(-1);
    if (last !== undefined && measure.inkWidth("body", `${last} ${value}`) <= room) {
      lines[lines.length - 1] = `${last} ${value}`;
    } else {
      lines.push(...measure.wrapNote(room, value));
    }
  }
  return lines;
}

function bodyLines(
  measure: LogbookMeasure,
  parts: Parts,
  x: number,
  top: number,
  lines: readonly string[],
): number {
  let bottom = top;
  lines.forEach((line, index) => {
    const capTop = top - measure.bodyInk(lines[0] ?? "").top + index * PITCH;
    text(parts, { x, y: capTop }, line);
    bottom = Math.max(bottom, capTop + measure.bodyInk(line).bottom);
  });
  return bottom;
}

// Each group occupies only its painted content; the shared band separates adjacent groups.
function groupGap(right: number, bottom: number, separators: Rect[], strokeOverhang = 0): number {
  const between = separatorBetween(
    {
      width: right - LEFT + 2 * strokeOverhang,
      x: LEFT - strokeOverhang,
    },
    bottom,
  );
  separators.push(between.line);
  return between.next;
}

function runsTab(
  measure: LogbookMeasure,
  data: Data,
  save: Pick<SaveDocument, "stats">,
  right: number,
): LogbookContent {
  const rows: Parts[] = [];
  const separators: Rect[] = [];
  let top = STATS_LAYOUT.walks.top;
  let bottom = top;
  for (const [index, group] of walkSummaries(data, save.stats).entries()) {
    if (index > 0) {
      top =
        group.heading === undefined
          ? bottom + FORM_ROW_SPACING.pairGap
          : groupGap(right, bottom, separators);
    }
    const parts = row(right, top, 1);
    let bodyTop = top;
    if (group.heading !== undefined) {
      const lines = wrapWords(
        (line) => measure.inkWidth("title", line),
        right - LEFT,
        group.heading,
      );
      lines.forEach((line, i) =>
        text(parts, { x: LEFT, y: top + i * PITCH }, line, { font: "title" }),
      );
      bodyTop =
        top +
        (lines.length - 1) * PITCH +
        measure.title.capHeight * TEXT_SCALE +
        FORM_ROW_SPACING.pairGap;
    }
    const clauses =
      group.label === undefined ? group.clauses : [`${group.label}: ${group.clauses.join(", ")}`];
    bottom = bodyLines(measure, parts, LEFT, bodyTop, summaryLines(measure, right - LEFT, clauses));
    rows.push({ ...parts, rect: { ...parts.rect, height: bottom - top } });
  }
  return { bottom: bottom + STATS_LAYOUT.scroll.padBottom, rows, separators };
}

// One portrait column and one top-aligned name/summary column per owned or recorded dog.
function dogsTab(
  measure: LogbookMeasure,
  data: Data,
  save: Pick<SaveDocument, "owned" | "stats">,
  right: number,
): LogbookContent {
  const rows: Parts[] = [];
  const separators: Rect[] = [];
  let top = DOGS.top;
  let bottom = top;
  dogRows(data, save.owned, save.stats).forEach((dog, index) => {
    if (index > 0) {
      top = groupGap(right, bottom, separators, DOGS.ruleDx);
    }
    const parts = row(right, top, 1);
    const face = dogFaceKey(data, dog.dog);
    const size = measure.art(face);
    if (size !== undefined) {
      const tag = measure.hasTag(face, "happy") ? "happy" : undefined;
      parts.art.push({ key: face, scale: 1, sheet: { tag }, size, x: LEFT, y: top });
    }
    const x = LEFT + DOGS.nameDx;
    const room = right - x;
    const names = wrapWords((line) => measure.inkWidth("title", line), room, dog.name);
    names.forEach((line, i) => text(parts, { x, y: top + i * PITCH }, line, { font: "title" }));
    const bodyTop =
      top +
      (names.length - 1) * PITCH +
      measure.title.capHeight * TEXT_SCALE +
      FORM_ROW_SPACING.pairGap;
    bottom = Math.max(
      top + (size?.height ?? DOGS.faceSize),
      bodyLines(measure, parts, x, bodyTop, summaryLines(measure, room, dogSummary(data, dog))),
    );
    rows.push({ ...parts, rect: { ...parts.rect, height: bottom - top } });
  });
  return { bottom: bottom + STATS_LAYOUT.scroll.padBottom, rows, separators };
}

// The earned count's row, at the rows' right, then a row per badge: earned ones in colour with a
// green name on a gold band, ticked, locked ones greyed; each with its goal, or its short goal
// where the full one does not fit, and a locked one that counts across walks with its progress.
function badgesTab(
  measure: LogbookMeasure,
  data: Data,
  save: Pick<SaveDocument, "owned" | "stats">,
  badges: readonly BadgeView[],
  right: number,
): LogbookContent {
  const earned = row(right, WALL.headingY, WALL.y - WALL.headingY);
  textInkRight(earned, { right, y: WALL.headingY }, earnedText(data, badges), PALETTE.darkBrown);
  const inkWidth = (line: string) => measure.inkWidth("body", line);
  const cells = badges.map((badge) => {
    const cell = wallCell(WALL_TEXT, inkWidth, badge, badgeProgress(data, save, badge));
    return {
      ...cell,
      label: cell.name.join(" "),
      name: [...cell.name, data.menuText.stats.badgeDifficulty[badge.tier]],
    };
  });
  // Each line's capitals' top, the goal's clear of the name's line, and each row as tall as its
  // badge or its text, whichever is taller.
  const tops = cells.map((cell) => wallLineTops(measure.body, cell));
  const wallRows = stackRows(WALL, tops.map(wallRowHeight));
  const rows = badges.flatMap((badge, i): LogbookRow[] => {
    const rect = wallRows[i];
    const cell = cells[i];
    if (rect === undefined || cell === undefined) {
      return [];
    }
    const parts: Parts = { art: [], fills: [], framed: [], rect, texts: [] };
    if (badge.earned) {
      parts.framed.push({
        border: PALETTE[EARNED.outline],
        fill: PALETTE[EARNED.fill],
        rect: earnedBand(rect),
      });
    }
    // The badge and the text block each centred on the row's height.
    const half = BADGE_SIZE / 2;
    const centre = { x: Math.round(rect.x + half), y: Math.round(rect.y + rect.height / 2) };
    // The text block is its lines' visible ink; an odd spare row goes under it.
    const lineTops = tops[i] ?? [];
    const lineTexts = [...cell.name, ...cell.goal, ...cell.progress];
    const inks = lineTexts.map((line, n) => {
      const ink = measure.bodyInk(line);
      return { bottom: (lineTops[n] ?? 0) + ink.bottom, top: (lineTops[n] ?? 0) + ink.top };
    });
    const inkTop = Math.min(...inks.map(({ top }) => top));
    const inkBottom = Math.max(...inks.map(({ bottom }) => bottom));
    const textDy = Math.floor((rect.height - (inkBottom - inkTop)) / 2) - inkTop;
    const tag = badge.earned ? "earned" : "locked";
    const size = measure.art(badge.art);
    if (size !== undefined && measure.hasTag(badge.art, tag)) {
      parts.art.push({
        key: badge.art,
        scale: 1,
        sheet: { tag },
        size,
        x: centre.x - size.width / 2,
        y: centre.y - size.height / 2,
      });
    } else {
      parts.fills.push({
        colour: badge.earned ? PALETTE.amber : PALETTE.grey,
        rect: { height: BADGE_SIZE, width: BADGE_SIZE, x: centre.x - half, y: centre.y - half },
      });
    }
    // The tick keeps its place on the badge's top-right corner.
    const placed = earnedCheck(rect);
    const check = { ...placed, y: placed.y + centre.y - half - rect.y - WALL.badgeTop };
    const tick = measure.art("ui-check");
    if (badge.earned && tick !== undefined && measure.hasTag("ui-check", "tick")) {
      parts.art.push({ key: "ui-check", scale: 1, sheet: { tag: "tick" }, size: tick, ...check });
    }
    const colours = BADGE_TEXT_COLOURS[badge.earned ? "earned" : "locked"];
    const focusedGoal = badge.earned ? undefined : BADGE_TEXT_COLOURS.locked.focusedGoal;
    const lines = [
      ...cell.name.map((line) => [line, colours.name, undefined] as const),
      ...[...cell.goal, ...cell.progress].map((line) => [line, colours.goal, focusedGoal] as const),
    ];
    lines.forEach(([line, colour, focus], n) => {
      const at = { x: rect.x + WALL_TEXT.x, y: rect.y + (lineTops[n] ?? 0) + textDy };
      text(parts, at, line, {
        colour: PALETTE[colour],
        ...(focus === undefined ? {} : { focusColour: PALETTE[focus] }),
      });
    });
    return [{ ...parts, badge: { index: i, label: cell.label } }];
  });
  return { bottom: badgesBottom(wallRows), rows: [earned, ...rows], separators: [] };
}

// The open tab's content laid out in frame (statsListFrame).
function tabContent(
  measure: LogbookMeasure,
  data: Data,
  state: LogbookState,
  right: number,
): LogbookContent {
  switch (state.tab) {
    case "runs":
      return runsTab(measure, data, state.save, right);
    case "dogs":
      return dogsTab(measure, data, state.save, right);
    case "badges":
      return badgesTab(measure, data, state.save, state.badges, right);
    default:
      return state.tab satisfies never;
  }
}

// What the Logbook shows: the open tab, the save it reads and the badge wall.
export interface LogbookState {
  readonly badges: readonly BadgeView[];
  readonly save: Pick<SaveDocument, "owned" | "stats">;
  readonly tab: StatsTab;
}

// The Logbook's page, tabs and open tab, laid out clear of the scrollbar's room.
export function logbookView(measure: LogbookMeasure, data: Data, state: LogbookState): LogbookView {
  const words = data.menuText.stats;
  const page = shopPageView(measure, {
    tabs: STATS_TABS.map((tab) => ({
      label: words.tabs[tab],
      open: tab === state.tab,
    })),
    title: words.title,
  });
  const frame = statsListFrame();
  return { content: tabContent(measure, data, state, frame.right), frame, page };
}
