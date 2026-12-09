import { readFileSync } from "node:fs";

import { fillLine } from "@andornaut/game-kit/runtime/lines";
import { type Rect, rectContains } from "@andornaut/game-kit/runtime/rect";
import { fittingText } from "@andornaut/game-kit/runtime/text/textFit";
import { FORM_ROW_ICON_TEXT_GAP } from "@andornaut/game-kit/runtime/ui/formRow";
import { buildLabel } from "@andornaut/game-kit/runtime/web/buildLabel";
import { INSTALL_STEPS_TEXT } from "@andornaut/game-kit/runtime/web/pwa/installSteps";
import { FPS_COUNTER_TEXT } from "@andornaut/game-kit/runtime/web/ui/dom/fpsReadout";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";

import { gameData } from "../data/index.ts";
import { ICON_LABEL_GAP, MIN_PRESS, ROWS_PAGE } from "../data/layout.ts";
import { SCREEN_CONFIG } from "../data/screen.ts";
import { DEFAULT_SETTINGS } from "../save/settings.ts";
import {
  fitInFont,
  fontFileMetrics,
  gameFont,
  gameGlyphs,
  inkWidth,
  placedInk,
} from "../testing/fontInk.ts";
import { SETTINGS_EXPORT_ROWS } from "../tools/layoutExport.ts";
import { barTitleRoom } from "../ui/barTitle.ts";
import { closeFace } from "../ui/closeControl.ts";
import { iconBesideLabel } from "../ui/iconLabel.ts";
import { modalTitleLayout } from "../ui/modal/layout.ts";
import { modalTitleInk } from "../ui/modal/titleRole.ts";
import { cardTitleRow } from "../ui/modal/titleRow.ts";
import { PAGE_LAYOUT } from "../ui/pageLayout.ts";
import { overlayRegion } from "./homeBar.ts";
import { MENU_TEXT_FIELDS } from "./menuText.ts";
import {
  INSTALL_STEPS,
  INSTALL_STEPS_FIT,
  installStepsLayout,
  SETTINGS_BUILD_LABEL,
  SETTINGS_FIELD_CLEARANCE,
  SETTINGS_NOTE_GAP,
  SETTINGS_ROW,
  SETTINGS_SWITCH_GAP,
  settingsLayout,
  settingsNoteFit,
  type SettingsRowShape,
  setVolumeSteps,
  volumeStepForKey,
  volumeSteps,
} from "./settings.ts";
import { SETTINGS_ICON_INK } from "./settingsFieldFlow.ts";
import { SETTING_ROWS } from "./settingsView.ts";

// The first pixel row under a card's title row.
const belowTitleRow = (card: Rect): number => {
  const row = cardTitleRow(card);
  return row.y + row.height;
};

describe("the volume slider", () => {
  it("sets and counts a volume in 5% steps, held within 0 and 1", () => {
    expect(setVolumeSteps("musicVolume", 3, DEFAULT_SETTINGS).musicVolume).toBeCloseTo(0.15);
    expect(setVolumeSteps("sfxVolume", 24, DEFAULT_SETTINGS).sfxVolume).toBe(1);
    expect(volumeSteps(0.85)).toBe(17);
  });

  it.each([
    ["steps down", ["KeyA", "KeyH"], 12, 11],
    ["steps up", ["KeyD", "KeyL"], 12, 13],
    ["stops at 0", ["KeyA"], 0, 0],
    ["stops at the top", ["KeyD"], 20, 20],
    ["leaves the kit's keys to the kit", ["ArrowLeft", "ArrowRight", "Home", "End"], 12, undefined],
    ["ignores the key", ["ArrowUp", "Enter"], 12, undefined],
  ] as const)("%s with Archie's extra keys", (_, codes, from, expected) => {
    for (const code of codes) {
      expect(volumeStepForKey(code, from), code).toBe(expected);
    }
  });
});

// The rows as the scene builds them, each note fitted alike in its room
// from the shipped text.
const words = gameData.menuText.settings;
type ShippedRow =
  | { kind: "switch"; label: string; note?: string; states: readonly string[] }
  | { kind: "slider"; label: string };
const SHIPPED_ROWS: readonly ShippedRow[] = [
  { kind: "switch", label: words.sound, note: words.soundNote, states: [words.on, words.off] },
  { kind: "slider", label: words.music },
  { kind: "slider", label: words.effects },
  { kind: "switch", label: words.motion, note: words.motionNote, states: [words.on, words.off] },
  {
    kind: "switch",
    label: FPS_COUNTER_TEXT.label,
    note: FPS_COUNTER_TEXT.note,
    states: [words.shown, words.hidden],
  },
];
const notedRows = SHIPPED_ROWS.filter((row) => row.kind === "switch").filter(
  (row) => row.note !== undefined,
);
const fittedNotes = notedRows.map((row) => {
  const widestState = Math.max(
    ...row.states.map((word) => inkWidth("font-title", { scale: 2 }, word.toUpperCase())),
  );
  const { room, style } = settingsNoteFit(widestState);
  return fittingText(style, (at, line) => inkWidth("font-body", at, line), room, row.note ?? "");
});
const shapes: SettingsRowShape[] = SHIPPED_ROWS.map((row, i) =>
  row.kind === "slider"
    ? { icon: SETTING_ROWS[i]!.icon, kind: "slider" }
    : {
        icon: SETTING_ROWS[i]!.icon,
        kind: row.kind,
        noteLines: fittedNotes[notedRows.indexOf(row)]?.lines.length ?? 0,
      },
);
const bodyFont = fontFileMetrics("font-body");
const titleFont = fontFileMetrics("font-title");
const layout = settingsLayout({ body: bodyFont, title: titleFont }, shapes);
const screen: Rect = { ...SCREEN_CONFIG, x: 0, y: 0 };
const TWO_X = { scale: 2 };
const KNOB_HEIGHT = 16;

// The rows below a line's top that text's glyphs ink, in a font at 2x.
function inkRows(font: string, text: string): { bottom: number; top: number } {
  const glyphs = [...text]
    .map((char) => gameGlyphs(font).get(char))
    .filter((glyph) => glyph !== undefined && glyph.height > 0);
  return {
    bottom: Math.max(...glyphs.map((glyph) => (glyph?.yOffset ?? 0) + (glyph?.height ?? 0))) * 2,
    top: Math.min(...glyphs.map((glyph) => glyph?.yOffset ?? 0)) * 2,
  };
}

// A label's ink from its capitals' top at y: its rows, and its columns from x.
function labelInk(font: string, text: string, x: number, y: number): Rect {
  const capTop = fontFileMetrics(font).capTop * 2;
  const rows = inkRows(font, text);
  const columns = placedInk(font, TWO_X, text);
  return {
    height: rows.bottom - rows.top,
    width: columns.right - columns.left,
    x: x + columns.left,
    y: y + rows.top - capTop,
  };
}

// Each row's parts as drawn: its label's, its note's, its control's and its track's ink.
function rowParts(i: number): [string, Rect][] {
  const row = SHIPPED_ROWS[i];
  const placed = layout.rows[i];
  if (row === undefined || placed === undefined) {
    throw new Error(`no row ${i}`);
  }
  const { rect } = placed;
  const { icon, label } = SETTINGS_ROW;
  const labelTop = placed.labelY;
  const opaque = SETTINGS_ICON_INK[SETTING_ROWS[i]!.icon!]!;
  const parts: [string, Rect][] = [
    ["label", labelInk("font-title", row.label, rect.x + label.dx, labelTop)],
    [
      "icon",
      {
        height:
          Math.round((opaque.bottom * icon.size) / 16) - Math.round((opaque.top * icon.size) / 16),
        width: icon.size,
        x: rect.x + icon.dx,
        y: placed.iconY + Math.round((opaque.top * icon.size) / 16),
      },
    ],
  ];
  if (row.kind === "slider") {
    const { track } = layout;
    const percent = fillLine(MENU_TEXT_FIELDS.settings, words, "volume", { percent: "100" });
    const percentInk = labelInk("font-title", percent, 0, placed.labelY);
    const right = track.x + track.width;
    return [
      ...parts,
      ["percentage", { ...percentInk, x: right - percentInk.width }],
      ["knob", { height: KNOB_HEIGHT, width: track.width, x: track.x, y: placed.knobY! }],
    ];
  }
  const fitted = fittedNotes[notedRows.indexOf(row)];
  const noteY = placed.noteY ?? 0;
  const lines = fitted?.lines ?? [];
  const control = placed.control ?? rect;
  // Each state word ends at the same value edge as the switch.
  const states = (row.kind === "switch" ? row.states : []).map((word): [string, Rect] => {
    const ink = labelInk("font-title", word, 0, control.y + control.height + SETTINGS_SWITCH_GAP);
    return [`state ${word}`, { ...ink, x: control.x + control.width - ink.width }];
  });
  const noteInk = (line: string, n: number): Rect =>
    labelInk("font-body", line, rect.x + SETTINGS_ROW.note.dx, noteY + n * bodyFont.lineHeight * 2);

  return [
    ...parts,
    ...states,
    ...lines.map((line, n): [string, Rect] => [`note line ${n + 1}`, noteInk(line, n)]),
    ["control", control],
  ];
}

describe("the Settings page", () => {
  const { rows } = layout;
  const rowContent = { ...layout.rowsViewport, height: layout.rowsContentHeight };

  it("keeps the Sound description on one line and wraps longer descriptions in the same column", () => {
    expect(fittedNotes[0]?.lines).toEqual([words.soundNote]);
    expect(fittedNotes[1]?.lines).toHaveLength(2);
  });

  it("exports the rows the shipped notes wrap to", () => {
    expect(SETTINGS_EXPORT_ROWS).toEqual(shapes);
  });

  it.each<[string, Rect, Rect]>([
    ["the body", layout.rowsViewport, PAGE_LAYOUT.rect],
    ...rows.map(({ rect }, i): [string, Rect, Rect] => [`row ${i + 1}`, rect, rowContent]),
    ...rows.flatMap(({ rect }, i) =>
      rowParts(i).map(([part, ink]): [string, Rect, Rect] => [`row ${i + 1}'s ${part}`, ink, rect]),
    ),
  ])("keeps %s inside its frame", (_, inner, outer) => {
    expect(rectContains(outer, inner)).toBe(true);
  });

  // Art's page geometry (art/layout.md#settings-and-cheats-pages).
  const firstSwitch = rows[SHIPPED_ROWS.findIndex((row) => row.kind === "switch")]!;
  const switchFace = firstSwitch.control!;
  it.each<[string, readonly number[], readonly number[]]>([
    ["the rows' column", [rows[0]!.rect.x, rows[0]!.rect.x + rows[0]!.rect.width], [8, 338]],
    ["the body's top", [layout.rowsViewport.y], [87]],
    ["a switch's columns", [switchFace.x, switchFace.x + switchFace.width], [298, 330]],
    [
      "a slider's track",
      [layout.track.x, layout.track.x + layout.track.width],
      [14 + 24 + FORM_ROW_ICON_TEXT_GAP, 330],
    ],
    ["the version label's lowest ink", [layout.buildLabelY + bodyFont.capHeight * 2], [434]],
  ])("places %s as Art's guide states", (_, placed, art) => {
    expect(placed).toEqual(art);
  });

  // Every switch row's state words end at the fixed value edge, at the gap below its face,
  // inside the row and clear of the label and note column.
  it.each(
    SHIPPED_ROWS.flatMap((row, i) =>
      row.kind === "switch" ? row.states.map((word) => [row.label, word, i] as const) : [],
    ),
  )("right-aligns the %s row's %s state with its switch", (_, word, i) => {
    const parts = new Map(rowParts(i));
    const control = parts.get("control")!;
    const state = parts.get(`state ${word}`)!;
    expect(state.x + state.width).toBe(control.x + control.width);
    expect(control.x + control.width).toBe(rows[i]!.rect.x + SETTINGS_ROW.width - SETTINGS_ROW.pad);
    expect(state.y - control.y - control.height).toBe(SETTINGS_SWITCH_GAP);
    const row = rows[i]!.rect;
    expect(control.y).toBe(rows[i]!.labelY);
    if (SHIPPED_ROWS[i]?.kind === "switch" && SHIPPED_ROWS[i]?.note !== undefined) {
      const note = parts.get("note line 1")!;
      const label = parts.get("label")!;
      expect(note.y - label.y - label.height).toBe(SETTINGS_NOTE_GAP);
    }
    expect(rectContains(rows[i]!.rect, state)).toBe(true);
    const stackLeft = row.x + row.width - SETTINGS_ROW.pad - Math.max(control.width, state.width);
    for (const [name, ink] of parts) {
      if (name.startsWith("note")) {
        expect(ink.x, name).toBe(layout.track.x);
        const overlaps = ink.y < state.y + state.height && state.y < ink.y + ink.height;
        if (overlaps) {
          expect(ink.x + ink.width + ICON_LABEL_GAP, name).toBeLessThanOrEqual(stackLeft);
        }
      }
    }
    for (const [name, ink] of parts) {
      if (name === "label") {
        const rowsOverlap = ink.y < state.y + state.height && state.y < ink.y + ink.height;
        if (rowsOverlap) {
          expect(ink.x + ink.width + SETTINGS_ROW.controlGap, name).toBeLessThanOrEqual(state.x);
        }
      }
    }
  });

  it("centres every divider between painted groups while keeping disjoint full-size targets", () => {
    expect(rows[0]!.paint.top).toBe(layout.rowsViewport.y);
    expect(layout.rowsContentHeight).toBeLessThanOrEqual(layout.rowsViewport.height);
    const gaps = layout.separators.flatMap((line, i) => [
      line.y - rows[i]!.paint.bottom,
      rows[i + 1]!.paint.top - line.y - line.height,
    ]);
    expect(new Set(gaps).size).toBe(1);
    expect(gaps[0]).toBe(SETTINGS_FIELD_CLEARANCE);
    rows.slice(1).forEach(({ rect }, i) => {
      const before = rows[i]!.rect;
      expect(rect.y).toBeGreaterThanOrEqual(before.y + before.height);
    });
  });

  // The row's parts in reading order: nothing overlaps, and the label's line and the note's
  // lines run left of the control or the percentage.
  it.each(SHIPPED_ROWS.map((row, i) => [row.label, i] as const))(
    "makes the %s row a tap target at least MIN_PRESS each way, its parts apart",
    (_, i) => {
      const rect = rows[i]?.rect;
      expect(Math.min(rect?.height ?? 0, rect?.width ?? 0)).toBeGreaterThanOrEqual(MIN_PRESS);
      const parts = new Map(rowParts(i));
      const control = parts.get("control") ?? parts.get("percentage");
      for (const [name, ink] of parts) {
        if (name === "label") {
          expect(ink.x + ink.width + SETTINGS_ROW.controlGap, name).toBeLessThanOrEqual(
            control?.x ?? 0,
          );
        }
      }
      const label = parts.get("label");
      const below = parts.get("note line 1") ?? parts.get("knob");
      if (below !== undefined) {
        expect((label?.y ?? 0) + (label?.height ?? 0)).toBeLessThan(below.y);
      }
    },
  );
});

// The build label fixed under the body: the widest label a
// build shows, its glyph rows at the standard body scale from the capitals' top.
const WIDEST_LABEL = buildLabel("99.99.99", "89abcdef");
const labelGlyphs = [...WIDEST_LABEL].flatMap((char) => {
  const glyph = gameGlyphs("font-body").get(char);
  return glyph === undefined || glyph.height === 0 ? [] : [glyph];
});
const labelInkBottom =
  (Math.max(...labelGlyphs.map((glyph) => glyph.yOffset + glyph.height)) - bodyFont.capTop) *
  SETTINGS_BUILD_LABEL.style.scale;

it("keeps the fixed version then diagnostics between the scroll body and Back", () => {
  const { buildLabelY, graphicsViewport, rowsViewport } = layout;
  expect(labelInkBottom).toBeGreaterThan(0);
  expect(inkWidth("font-body", SETTINGS_BUILD_LABEL.style, WIDEST_LABEL)).toBeLessThanOrEqual(
    SETTINGS_BUILD_LABEL.room,
  );
  expect(graphicsViewport.y + graphicsViewport.height).toBe(PAGE_LAYOUT.back.y);
  expect(buildLabelY - graphicsViewport.y).toBe((bodyFont.capTop - bodyFont.letterTop) * 2);
  expect(graphicsViewport.y - (rowsViewport.y + rowsViewport.height)).toBe(ROWS_PAGE.bodyFoot);
  expect(layout.rowsContentHeight).toBeLessThanOrEqual(rowsViewport.height);
});

// One long heading with long instructions, and a short heading with short instructions.
describe.each<keyof typeof INSTALL_STEPS_TEXT>(["firefoxDesktop", "safariMac"] as const)(
  "the %s install steps' card",
  (kind) => {
    const { steps: installSteps, title } = INSTALL_STEPS_TEXT[kind];
    const { room, style } = INSTALL_STEPS_FIT;
    const fitted = fitInFont("font-body", style, room, installSteps);
    const stepsInk = Math.max(...fitted.lines.map((line) => inkWidth("font-body", style, line)));
    const ink = {
      steps: stepsInk,
      title: inkWidth("font-title", TWO_X, title),
    };
    const preview = installStepsLayout(overlayRegion("home"), fitted.lines.length, ink);
    const header = modalTitleLayout(
      {
        font: fontFileMetrics("font-title"),
        inkOf: (line: string) => modalTitleInk(gameFont("font-title"), line),
        widthOf: (line) => inkWidth("font-title", TWO_X, line.toUpperCase()),
      },
      barTitleRoom(cardTitleRow(preview.card), preview.close),
      title,
    );
    const { card, close, icon, steps } = installStepsLayout(
      overlayRegion("home"),
      fitted.lines.length,
      {
        ...ink,
        titleExtraHeight: header.extraHeight,
      },
    );
    const body = fontFileMetrics("font-body");
    // From the first line's capitals to the last line's lowest ink, at 2x.
    const stepsHeight =
      (fitted.lines.length - 1) * INSTALL_STEPS.linePitch + (body.inkBottom - body.capTop) * 2;
    const { size } = INSTALL_STEPS.icon;
    const glyph: Rect = { height: size, width: size, ...icon };

    it.each<[string, Rect, Rect]>([
      ["the card", card, screen],
      ["the title row", cardTitleRow(card), card],
      ["the close control's face", closeFace(close), card],
      ["the close control's hit area", close.hit, card],
      ["the steps", { height: stepsHeight, width: stepsInk, x: steps.x, y: steps.y }, card],
      ["the button glyph", glyph, card],
    ])("keeps %s inside its frame", (_, inner, outer) => {
      expect(rectContains(outer, inner)).toBe(true);
    });

    it("wraps its full-size title and grows the header before the steps", () => {
      for (const line of header.lines) {
        expect(inkWidth("font-title", TWO_X, line.toUpperCase())).toBeLessThanOrEqual(
          barTitleRoom(cardTitleRow(card), close),
        );
      }
      expect(card.height - preview.card.height).toBe(header.extraHeight);
      expect(steps.y - card.y - (preview.steps.y - preview.card.y)).toBe(header.extraHeight);
      expect(steps.y).toBeGreaterThan(
        card.y + 16 + (header.lines.length - 1) * header.linePitch + 12,
      );
    });

    it("starts the steps under the title row, the button glyph on their first line's capitals", () => {
      expect(steps.y).toBeGreaterThan(belowTitleRow(card));
      expect(icon).toEqual(
        iconBesideLabel({ capHeight: body.capHeight * 2, capTop: steps.y, inkLeft: steps.x }),
      );
      expect(glyph.y).toBeGreaterThan(belowTitleRow(card));
    });
  },
);

// The rows scroll in the page's body at full size, the body the same whatever the rows.
it("scrolls only the full-size rows, in a body the rows do not size", () => {
  const fonts = { body: bodyFont, title: titleFont };
  const placed = settingsLayout(fonts, SETTINGS_EXPORT_ROWS);
  const first = placed.rows[0]!.rect;
  const last = placed.rows.at(-1)!.rect;
  expect(placed.rowsViewport).toMatchObject({ width: SETTINGS_ROW.width, x: last.x, y: first.y });
  expect(placed.rowsContentHeight).toBe(last.y + last.height - first.y);
  expect(placed.rows.every(({ rect }) => rect.height >= MIN_PRESS)).toBe(true);
  const shorter = settingsLayout(fonts, SETTINGS_EXPORT_ROWS.slice(0, 2));
  expect(shorter.rowsViewport).toEqual(placed.rowsViewport);
  expect(shorter.buildLabelY).toBe(placed.buildLabelY);
});

it("keeps intrinsic icon geometry tied to the authored idle alpha", () => {
  for (const [key, expected] of Object.entries(SETTINGS_ICON_INK)) {
    const sheet = JSON.parse(readFileSync(`public/art/sprites/${key}.json`, "utf8")) as {
      frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
    };
    const frame = Object.values(sheet.frames)[0]!.frame;
    const png = PNG.sync.read(readFileSync(`public/art/sprites/${key}.png`));
    const rows = Array.from({ length: frame.h }, (_, y) => y).filter((y) =>
      Array.from({ length: frame.w }, (_, x) => x).some(
        (x) => png.data[((frame.y + y) * png.width + frame.x + x) * 4 + 3]! > 0,
      ),
    );
    expect({ bottom: Math.max(...rows) + 1, top: Math.min(...rows) }, key).toEqual(expected);
  }
});
