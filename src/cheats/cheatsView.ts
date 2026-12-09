// The Cheats page laid out as it stands, free of Phaser and the DOM: its title and Back, its rows
// in the spec's order (docs/design/gameplay/cheats.md), each row's place in the page's scrolling body, and
// what a press on it does. The HTML interface (src/hud/dom/cheats.ts) draws it. Every rect and
// text origin is in game pixels.
import { fillLine, wrapWords } from "@andornaut/game-kit/runtime/lines";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { inkRowsOfLines } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { arrangeActions } from "@andornaut/game-kit/runtime/ui/actionGroup";

import type { DebuffId, UpgradeId, ZoneId } from "../data/ids.ts";
import {
  BUTTON_LIP_PX,
  BUTTON_SIZE,
  type GameData,
  type MenuText,
  SETTINGS_CARD,
} from "../data/index.ts";
import {
  MENU_TEXT_FIELDS,
  SETTINGS_SWITCH_GAP,
  settingsNoteFit,
  type SettingsText,
  switchRowContent,
  switchRowHeight,
} from "../home/index.ts";
import { dollarText } from "../presentation/index.ts";
import {
  ACTION_LABEL_SCALE,
  actionLabelCapTop,
  actionLabelInk,
  actionLabelWidth,
  GREYED,
  MODAL,
  modalActionWidth,
  PAGE_LAYOUT,
  PAGE_TITLE_ROW,
  pageBack,
  PALETTE,
  type PanelButton,
  panelButton,
  type PanelMeasure,
  type PanelText,
  panelTitle,
  ROWS_PAGE_LAYOUT,
  selectLook,
  separatorBetween,
  TEXT_SCALE,
  titleLabelInk,
} from "../ui/index.ts";
import type { Cents } from "../units.ts";
import { BANK_GRANTS, type NextWalk, type OwnGrant, startZones } from "./cheats.ts";

// What a press on a row or button does.
export type CheatAction =
  | { readonly amount: Cents; readonly kind: "addBank" }
  | { readonly debuff: DebuffId; readonly kind: "debuff" }
  | { readonly grant: OwnGrant; readonly kind: "own" }
  | { readonly kind: "addMoney" }
  | { readonly kind: "copyRunLink" }
  | { readonly kind: "finishZone" }
  | { readonly kind: "invincible" }
  | { readonly kind: "pocket" }
  | { readonly kind: "refillHearts" }
  | { readonly kind: "resetSave" }
  | { readonly kind: "speed" }
  | { readonly kind: "startAt"; readonly zone: ZoneId }
  | { readonly kind: "upgrade"; readonly upgrade: UpgradeId }
  | { readonly kind: "upgrades" };

interface CheatButton {
  readonly action: CheatAction;
  readonly enabled: boolean;
  readonly label: string;
  readonly selected?: boolean;
}

type CheatLine =
  | { readonly kind: "divider" }
  | { readonly kind: "heading"; readonly text: string }
  | {
      readonly action: CheatAction;
      readonly enabled: boolean;
      readonly kind: "switch";
      readonly label: string;
      // The note under the label, which a screen reader reads as the switch's description.
      readonly note: string;
      readonly on: boolean;
      // Both state words, which the note's room reserves so toggling never reflows it.
      readonly states: readonly [string, string];
      readonly value: string;
    }
  | {
      readonly buttons: readonly CheatButton[];
      readonly kind: "buttons";
      readonly layout: "compact" | "full" | "pair";
    };

export type CheatRow =
  | CheatLine
  | {
      readonly kind: "columns";
      readonly groups: readonly {
        readonly label: string;
        readonly buttons: readonly CheatButton[];
      }[];
    };

// Where the page opened and what it shows: the walk's state there, or undefined on the Start
// screen.
export interface CheatsState {
  readonly canResetSave: boolean;
  readonly next: NextWalk;
  readonly walk: { readonly invincible: boolean; readonly zone: ZoneId } | undefined;
}

type CheatsData = Pick<GameData, "debuffs" | "upgradeDrawOrder" | "upgrades" | "world">;

// The rows in display order; actions unavailable in the current context remain visible.
export function cheatRows(
  data: CheatsData,
  words: Pick<MenuText, "cheats" | "settings">,
  state: CheatsState,
): CheatRow[] {
  const text = words.cheats;
  const { next, walk } = state;
  const fields = MENU_TEXT_FIELDS.cheats;
  const addLabel = (amount: Cents) => fillLine(fields, text, "add", { cash: dollarText(amount) });
  // An action alone in its row, sized to its label and centred, as Settings' Install is.
  const action = (label: string, enabled: boolean, act: CheatAction): CheatRow => ({
    buttons: [{ action: act, enabled, label }],
    kind: "buttons",
    layout: "compact",
  });
  const adds = BANK_GRANTS.map((amount) => ({
    action: { amount, kind: "addBank" } as const,
    enabled: true,
    label: addLabel(amount),
  }));
  const switchRow = (
    label: string,
    note: string,
    on: boolean,
    enabled: boolean,
    act: CheatAction,
  ): CheatRow => ({
    action: act,
    enabled,
    kind: "switch",
    label,
    note,
    on,
    states: [words.settings.on, words.settings.off],
    value: on ? words.settings.on : words.settings.off,
  });
  const owns: readonly [string, OwnGrant][] = [
    [text.unlockWalkers, "walkers"],
    [text.ownDogSlots, "dogSlots"],
    [text.ownDogs, "dogs"],
    [text.ownGear, "gear"],
  ];
  const zones = startZones(data);
  const selected = walk?.zone ?? next.start ?? zones[0];
  const choices = zones.map((zone): CheatButton => ({
    action: { kind: "startAt", zone },
    enabled: true,
    label: data.world.zones.find(({ id }) => id === zone)!.name,
    selected: selected === zone,
  }));
  const zoneRows = Array.from({ length: Math.ceil(choices.length / 2) }, (_, i): CheatRow => ({
    buttons: choices.slice(2 * i, 2 * i + 2),
    kind: "buttons",
    layout: "pair",
  }));
  return [
    switchRow(text.invincible, text.invincibleNote, walk?.invincible ?? next.invincible, true, {
      kind: "invincible",
    }),
    { kind: "divider" },
    { kind: "heading", text: text.startAt },
    ...zoneRows,
    { kind: "divider" },
    {
      groups: [
        {
          buttons: owns.map(([label, grant]) => ({
            action: { grant, kind: "own" },
            enabled: true,
            label,
          })),
          label: text.groups.unlocks,
        },
        { buttons: adds, label: text.groups.money },
      ],
      kind: "columns",
    },
    { kind: "divider" },
    action(text.resetSave, state.canResetSave, { kind: "resetSave" }),
  ];
}

const { compact, stackGap } = BUTTON_SIZE;
const ROW = SETTINGS_CARD.row;
const HEADING_HEIGHT = 24;
// A switch row's target keeps this many rows between its edges and its visible ink, so the focus
// ring outside the target never touches the ink (art/layout.md#switch-rows).
const SWITCH_TARGET_CLEARANCE = 2;
// A switch row carries no icon, so its label and note start at the icon's inset.
export const CHEATS_LABEL_DX = ROW.icon.dx;
// The pairs and the Unlocks/Money columns are side-by-side standard buttons.
const COLUMN_GAP = BUTTON_SIZE.gap;

export interface CheatsLayout {
  readonly contentHeight: number;
  // The page's body, which the rows scroll in.
  readonly viewport: Rect;
}

function columnsOf(rect: Rect): readonly [Rect, Rect] {
  const width = Math.floor((rect.width - COLUMN_GAP) / 2);
  return [
    { ...rect, width },
    { ...rect, width: rect.width - COLUMN_GAP - width, x: rect.x + width + COLUMN_GAP },
  ];
}

// text's words in the fewest lines no wider than room, as wrapWords takes them, split where the
// widest line is narrowest; the earliest such split on a tie.
export function balancedWords(
  width: (line: string) => number,
  room: number,
  text: string,
): string[] {
  const greedy = wrapWords(width, room, text);
  const words = text.split(/\s+/u).filter((word) => word !== "");
  const splits = (from: number, count: number): string[][] =>
    count === 1
      ? [[words.slice(from).join(" ")]]
      : Array.from({ length: words.length - from - count + 1 }, (_, n) => from + n + 1).flatMap(
          (end) =>
            splits(end, count - 1).map((rest) => [words.slice(from, end).join(" "), ...rest]),
        );
  const widest = (lines: readonly string[]) => Math.max(...lines.map(width));
  return splits(0, greedy.length)
    .filter((lines) => widest(lines) <= room)
    .reduce((best, lines) => (widest(lines) < widest(best) ? lines : best), greedy);
}

function rowButtons(
  measure: PanelMeasure,
  row: Extract<CheatLine, { kind: "buttons" }>,
  rect: Rect,
): CheatButtonView[] {
  const pair = row.layout === "pair" ? columnsOf(rect) : undefined;
  const stacked =
    pair !== undefined &&
    row.buttons.some((item, i) =>
      item.label
        .split(/\s+/u)
        .some(
          (word) =>
            actionLabelWidth(measure.inkWidth("title", word)) > pair[i]!.width - 2 * MODAL.rowGap,
        ),
    );
  const stackedWidth = Math.min(
    rect.width,
    Math.max(...row.buttons.map((item) => modalActionWidth(measure.inkWidth("title", item.label)))),
  );
  const cols = stacked
    ? row.buttons.map(() => ({
        ...rect,
        width: stackedWidth,
        x: rect.x,
      }))
    : (pair ?? [rect]);
  const available = row.buttons.map((item, i) => {
    const column = cols[i]!;
    const preferred = modalActionWidth(measure.inkWidth("title", item.label));
    const width = row.layout === "compact" ? Math.min(column.width, preferred) : column.width;
    const x = column.x + Math.floor((column.width - width) / 2);
    const measureLine = (text: string) => actionLabelWidth(measure.inkWidth("title", text));
    const longest = Math.max(...item.label.split(/\s+/u).map(measureLine));
    if (longest > width - 2 * MODAL.rowGap) {
      throw new RangeError("Cheats label word exceeds its full-size button room");
    }
    const room = Math.max(width - 2 * MODAL.gap, longest);
    const lines = balancedWords(measureLine, room, item.label);
    return { ink: actionLabelInk(measure, lines), item, lines, width, x };
  });
  const height = Math.max(
    compact.height,
    rect.height,
    ...available.map(({ ink }) => Math.ceil(ink.rows + BUTTON_LIP_PX + 2 * MODAL.rowGap)),
  );
  const pitch = measure.title.lineHeight * ACTION_LABEL_SCALE;
  const placement = stacked
    ? arrangeActions(
        { axis: "stack", width: rect.width },
        available.map(({ width }, key) => ({
          key,
          role: "secondary" as const,
          size: { height, width },
        })),
      ).actions.flatMap((action) => (action.hidden ? [] : [action]))
    : undefined;
  return available.map(({ ink, item, lines, width, x }, index) => {
    const placed = placement?.[index]?.face;
    const face =
      placed === undefined
        ? { height, width, x, y: rect.y }
        : { ...placed, x: rect.x + placed.x, y: rect.y + placed.y };
    const button = panelButton(measure, face, false, item.label);
    const capTop = actionLabelCapTop(face, ink);
    return {
      ...button,
      action: item.action,
      available: item.enabled,
      lines: lines.map((text, i) => ({
        ...button.text,
        capTop: capTop + i * pitch,
        centre: "ink",
        text,
      })),
      ...(item.selected === undefined ? {} : { selected: item.selected }),
    };
  });
}

function firstPaintOffset(measure: PanelMeasure, row: CheatRow): number {
  const headings =
    row.kind === "heading"
      ? [row.text]
      : row.kind === "columns"
        ? row.groups.map(({ label }) => label)
        : [];
  const rect = { height: HEADING_HEIGHT, width: 0, x: 0, y: 0 };
  if (row.kind === "switch") {
    return SWITCH_TARGET_CLEARANCE;
  }
  return headings.length === 0
    ? 0
    : Math.min(
        ...headings.map(
          (text) =>
            rowText(measure, PALETTE.plum, rect, text).capTop + titleLabelInk(measure, [text]).top,
        ),
      );
}

function placeRows(
  measure: PanelMeasure,
  area: Pick<Rect, "width" | "x" | "y">,
  rows: readonly CheatRow[],
): { contentHeight: number; rows: CheatRowView[] } {
  let y = area.y;
  const placed: CheatRowView[] = [];
  for (const [i, row] of rows.entries()) {
    const rect = { height: 0, width: area.width, x: area.x, y };
    if (row.kind === "columns") {
      const columns = columnsOf(rect);
      const stackTop = y + HEADING_HEIGHT + stackGap;
      const columnRows = row.groups.map(({ buttons, label }, index) => {
        const width = columns[index]!.width;
        return {
          buttons: buttons.map(
            (button) => ({ buttons: [button], kind: "buttons", layout: "full" }) as const,
          ),
          label,
          width,
        };
      });
      const height = Math.max(
        compact.height,
        ...columnRows.flatMap(({ buttons, width }) =>
          buttons.map((button) => rowButtons(measure, button, { ...rect, width })[0]!.rect.height),
        ),
      );
      columnRows.forEach(({ buttons, label }, index) => {
        const column = columns[index]!;
        placed.push(
          rowView(measure, { kind: "heading", text: label }, { ...column, height: HEADING_HEIGHT }),
        );
        buttons.forEach((button, rowIndex) => {
          placed.push(
            rowView(measure, button, {
              ...column,
              height,
              y: stackTop + rowIndex * (height + stackGap),
            }),
          );
        });
      });
      y =
        stackTop +
        Math.max(...columnRows.map(({ buttons }) => buttons.length)) * (height + stackGap);
    } else if (row.kind === "divider") {
      const previous = placed.at(-1)!;
      const rowBottom = y - stackGap;
      const previousPaintBottom =
        previous.kind === "switch" ? switchTextBottom(measure, previous) : rowBottom;
      // Reserve clearance from the full switch face in every state, including its focus fill.
      const above = Math.max(previousPaintBottom, rowBottom);
      const { line, next } = separatorBetween(area, above);
      placed.push(rowView(measure, row, line));
      y = next - firstPaintOffset(measure, rows[i + 1]!);
    } else {
      const view = rowView(measure, row, rect);
      placed.push(view);
      const adjacentToggle = row.kind === "switch" && rows[i + 1]?.kind === "switch";
      y += view.rect.height + (adjacentToggle ? 0 : stackGap);
    }
  }
  return { contentHeight: Math.max(0, y - stackGap - area.y), rows: placed };
}

// The rows down the page's body across the rows' column (ROWS_PAGE_LAYOUT), from the body's top
// to bodyFoot rows over Back's face; rows past it scroll.
function layoutCheats(
  measure: PanelMeasure,
  rows: readonly CheatRow[],
): { layout: CheatsLayout; rows: readonly CheatRowView[] } {
  const { bodyFoot, bodyTop, column } = ROWS_PAGE_LAYOUT;
  const placed = placeRows(measure, { ...column, y: bodyTop }, rows);
  return {
    layout: {
      contentHeight: placed.contentHeight,
      viewport: { ...column, height: PAGE_LAYOUT.back.y - bodyFoot - bodyTop, y: bodyTop },
    },
    rows: placed.rows,
  };
}

interface CheatButtonView extends PanelButton {
  readonly action: CheatAction;
  readonly lines: readonly PanelText[];
  readonly selected?: boolean;
}

export interface CheatRowView {
  readonly action?: CheatAction;
  readonly buttons: readonly CheatButtonView[];
  // What a screen reader reads as its description: a switch's note, or empty.
  readonly description: string;
  readonly enabled: boolean;
  readonly kind: CheatLine["kind"];
  // What a screen reader reads it by.
  readonly label: string;
  // A switch row's note under its label, in Settings' note style.
  readonly note?: SettingsText;
  readonly rect: Rect;
  // Whether the switch is on; the same compact form row list as Settings places it.
  readonly switch?: { readonly on: boolean };
  readonly texts: readonly PanelText[];
  readonly value: string;
}

export interface CheatsView {
  // The page's Back, cream fill and title (PageChrome).
  readonly page: {
    readonly back: PanelButton;
    readonly fill: { readonly colour: number; readonly rect: Rect };
    readonly title: readonly PanelText[];
  };
  readonly layout: CheatsLayout;
  readonly rows: readonly CheatRowView[];
}

// A line of title text centred down a row on its left axis.
function rowText(measure: PanelMeasure, colour: number, rect: Rect, text: string): PanelText {
  const { capTop, lineHeight } = measure.title;
  const caps = Math.round(rect.y + rect.height / 2 + (capTop - lineHeight / 2) * TEXT_SCALE);
  return {
    capTop: caps,
    centre: "left",
    centreX: rect.x,
    colour,
    font: "title",
    line: 0,
    scale: TEXT_SCALE,
    text,
  };
}

// The lowest row a switch row's label, state word and note ink.
function switchTextBottom(
  measure: PanelMeasure,
  row: Pick<CheatRowView, "note" | "texts">,
): number {
  return Math.max(
    ...row.texts.map(({ capTop, text }) => {
      const ink = titleLabelInk(measure, [text]);
      return capTop + ink.top + ink.rows;
    }),
    ...(row.note === undefined
      ? []
      : [row.note.capTop + inkRowsOfLines(measure.body, row.note.lines.length) * row.note.scale]),
  );
}

function rowView(measure: PanelMeasure, row: CheatLine, rect: Rect): CheatRowView {
  const plain = {
    buttons: [],
    description: "",
    enabled: true,
    kind: row.kind,
    rect,
    value: "",
  };
  switch (row.kind) {
    case "divider":
      return { ...plain, label: "", rect, texts: [] };
    case "heading": {
      const heading = { ...rect, height: HEADING_HEIGHT };
      return {
        ...plain,
        label: row.text,
        rect: heading,
        texts: [rowText(measure, PALETTE.plum, heading, row.text)],
      };
    }
    case "buttons": {
      const buttons = rowButtons(measure, row, rect);
      return {
        ...plain,
        buttons,
        label: row.buttons.map(({ label }) => label).join(", "),
        rect: {
          ...rect,
          height: Math.max(
            compact.height,
            ...buttons.map((button) => button.rect.y + button.rect.height - rect.y),
          ),
        },
        texts: [],
      };
    }
    case "switch": {
      // The label and switch sit the clearance under the target's top, and the target ends the
      // clearance under the lowest ink.
      const content = {
        ...rect,
        height: switchRowHeight(measure.title),
        y: rect.y + SWITCH_TARGET_CLEARANCE,
      };
      // The note wraps as Settings' does, in the room left of both state words.
      const { room } = settingsNoteFit(
        CHEATS_LABEL_DX,
        Math.max(...row.states.map((word) => measure.inkWidth("title", word))),
      );
      const noteLines = wrapWords((line) => measure.inkWidth("body", line), room, row.note);
      const { control, labelY, noteY } = switchRowContent(
        measure,
        { noteLines: noteLines.length },
        content,
      );
      const look = row.enabled ? selectLook("normal") : { ...selectLook("normal"), ...GREYED };
      const colour = PALETTE[look.text];
      const line = { colour, font: "title", line: 0, scale: TEXT_SCALE } as const;
      const note =
        noteY === null
          ? undefined
          : {
              anchor: "ink" as const,
              capTop: noteY,
              colour: PALETTE.darkBrown,
              font: "body" as const,
              lines: noteLines,
              scale: TEXT_SCALE,
              x: content.x + CHEATS_LABEL_DX,
            };
      const texts = [
        {
          ...line,
          capTop: labelY,
          centre: "left",
          centreX: content.x + CHEATS_LABEL_DX,
          text: row.label,
        },
        {
          ...line,
          capTop: labelY + control.height + SETTINGS_SWITCH_GAP,
          centre: "left",
          centreX: control.x + control.width - measure.inkWidth("title", row.value),
          text: row.value,
        },
      ] as const;
      const inkBottom = Math.max(
        control.y + control.height,
        switchTextBottom(measure, { ...(note === undefined ? {} : { note }), texts }),
      );
      return {
        ...plain,
        action: row.action,
        description: row.note,
        enabled: row.enabled,
        label: row.label,
        ...(note === undefined ? {} : { note }),
        rect: {
          ...rect,
          height: Math.max(content.height, inkBottom + SWITCH_TARGET_CLEARANCE - rect.y),
        },
        switch: { on: row.on },
        texts,
        value: row.value,
      };
    }
    default:
      return row satisfies never;
  }
}

// The page as it stands: its title and Back, and each row's view as unscrolled.
export function cheatsView(
  measure: PanelMeasure,
  context: {
    readonly data: CheatsData;
    readonly words: Pick<MenuText, "cheats" | "pageBack" | "settings">;
  },
  state: CheatsState,
): CheatsView {
  const { data, words } = context;
  const { layout, rows } = layoutCheats(measure, cheatRows(data, words, state));
  const { rect } = PAGE_LAYOUT;
  return {
    layout,
    page: {
      back: pageBack(measure, words.pageBack),
      fill: { colour: PALETTE.cream, rect },
      title: panelTitle(measure, rect, PAGE_TITLE_ROW.y, words.cheats.title, false),
    },
    rows,
  };
}
