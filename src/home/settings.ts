import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { type FontMetrics, inkRowsOfLines } from "@andornaut/game-kit/runtime/text/bitmapFont";
import type { FormRowLayout } from "@andornaut/game-kit/runtime/ui/formRow";
import {
  type SliderArt,
  sliderLane,
  type SliderLayout,
  sliderStepForKey,
} from "@andornaut/game-kit/runtime/ui/slider";

import {
  ICON_LABEL_GAP,
  MIN_PRESS,
  SCREEN_CONFIG,
  SETTINGS_CARD,
  SLICES,
  UI_FUNCTION_ICON_SIZE,
} from "../data/index.ts";
import type { Settings } from "../save/index.ts";
import {
  type CloseControl,
  closeControl,
  DISMISS_FOOTER_SPACE,
  helpCapDy,
  MODAL,
  modalActionWidth,
  modalFamilyWidth,
  modalRect,
  PAGE_LAYOUT,
  pageFooterFaces,
  ROWS_PAGE_LAYOUT,
  SEPARATOR,
  SEPARATOR_BAND,
  separatorBetween,
  TEXT_SCALE,
  TEXT_STYLE,
  textOnLines,
} from "../ui/index.ts";
import { HOME_LAYOUT } from "./homeLayout.ts";

// The settings screen moves a volume in 5% steps, from 0 to 1.
export const VOLUME_STEPS = 20;

export type VolumeKey = "musicVolume" | "sfxVolume";

// The volume as a whole number of steps, from 0 to VOLUME_STEPS.
export function volumeSteps(volume: number): number {
  return Math.min(VOLUME_STEPS, Math.max(0, Math.round(volume * VOLUME_STEPS)));
}

// A volume slider's track, in screen pixels.
export interface SliderTrack {
  width: number;
  x: number;
}

// The slider's art for the kit slider: its knob, and its track's height and three-slice caps.
export const SLIDER_ART: SliderArt = {
  thumb: { height: SETTINGS_CARD.row.track.knobHeight, width: SETTINGS_CARD.row.track.knobWidth },
  track: {
    caps: { left: SLICES["ui-slider"].left, right: SLICES["ui-slider"].right },
    height: SETTINGS_CARD.row.track.height,
  },
};

export function volumePercent(steps: number): number {
  return Math.round((steps * 100) / VOLUME_STEPS);
}

// Archie's extra slider keys, A/D and H/L, as the kit slider's arrows: the step one moves a
// focused slider to, or undefined for any other key. The kit slider takes the arrows, Home and
// End itself.
const EXTRA_SLIDER_KEYS: Readonly<Record<string, string>> = {
  KeyA: "ArrowLeft",
  KeyD: "ArrowRight",
  KeyH: "ArrowLeft",
  KeyL: "ArrowRight",
};

export function volumeStepForKey(code: string, steps: number): number | undefined {
  const key = EXTRA_SLIDER_KEYS[code];
  return key === undefined ? undefined : sliderStepForKey(VOLUME_STEPS, steps, key);
}

export function setVolumeSteps(key: VolumeKey, steps: number, settings: Settings): Settings {
  return { ...settings, [key]: Math.min(VOLUME_STEPS, Math.max(0, steps)) / VOLUME_STEPS };
}

// A row as the layout needs it: its kind and, for a switch row, how many lines its
// note wraps onto.
export type SettingsRowShape =
  | {
      controlWidth?: number;
      kind: "switch";
      noteLines: number;
    }
  | { kind: "slider" };

interface SettingsRowLayout {
  // The switch's face, or null on a slider row.
  control: Rect | null;
  // The label's first capitals' row above its note.
  labelY: number;
  // The note's first line's capitals' top, or null on a slider row.
  noteY: number | null;
  rect: Rect;
}

export interface SettingsLayout {
  // The version label's capitals' top; the label is centred across the screen.
  buildLabelY: number;
  graphicsViewport: Rect;
  // The rows, top to bottom.
  rows: SettingsRowLayout[];
  // The unscrolled row content's logical height, starting at rowsViewport.y.
  rowsContentHeight: number;
  // Only rows and separators scroll inside this absolute logical rectangle, the page's body.
  rowsViewport: Rect;
  // The separator over every row after the first, across the rows' width.
  separators: Rect[];
  track: SliderTrack & { dy: number; height: number };
}

// The fonts a settings row's height and its note's place follow.
export interface SettingsFonts {
  body: FontMetrics;
  title: FontMetrics;
}

// Offsets from a row's top-left corner, every text at 2x. Each row has its 24×24 icon centred on
// its title-font label's capitals, ICON_LABEL_GAP before the label's first ink column
// (iconBesideLabel). A switch row has its note under them in body text,
// LABEL_HELP_GAP clear rows under the label font's lowest ink (helpCapDy), from the shared
// label column, wrapped onto up to note.lines lines.
// A switch and its state ink independently end at the shared value edge.
// Sliders place the percentage on the label line and the track
// below it, from the labels' column to the row's right inset. A row spans the page's rows'
// column (ROWS_PAGE_LAYOUT).
const ROW = SETTINGS_CARD.row;
const SETTINGS_ICON_SIZE = UI_FUNCTION_ICON_SIZE.standard;
const SETTINGS_CONTENT_X = ROW.icon.dx + SETTINGS_ICON_SIZE + ICON_LABEL_GAP;
export const SETTINGS_ROW = {
  // Between a note's room and the control beside it.
  controlGap: ROW.controlGap,
  icon: { ...ROW.icon, size: SETTINGS_ICON_SIZE },
  label: { dx: SETTINGS_CONTENT_X, dy: ROW.slider.labelY },
  note: { ...ROW.note, dx: SETTINGS_CONTENT_X },
  pad: ROW.pad,
  slider: ROW.slider,
  switch: ROW.switch,
  track: ROW.track,
  width: ROWS_PAGE_LAYOUT.column.width,
} as const;

// Use standard action sizes for Settings, including room for Install's icon and label.
export function settingsFooterFaces(
  backInk: number,
  installInk?: number,
): {
  readonly back: Rect;
  readonly install?: Rect;
} {
  const installWidth =
    installInk === undefined
      ? undefined
      : modalActionWidth(installInk) +
        SETTINGS_CARD.installIconInk.width +
        SETTINGS_CARD.installGap;
  const { back, leading } = pageFooterFaces(modalActionWidth(backInk), installWidth);
  return { back, ...(leading === undefined ? {} : { install: leading }) };
}

// Noted rows keep the value stack above the description, so every note can use the
// same full content column as the label and slider track.
export function settingsNoteFit() {
  const { note, pad, width } = SETTINGS_ROW;
  return {
    room: width - pad - note.dx,
    style: textOnLines(note.lines),
  };
}

// Both form pages use the same compact switch and state stack.
export const SETTINGS_SWITCH_GAP = 6;
// Compact field groups use one shared separator band, with no outer or per-field top gap.
const SETTINGS_FIELD_CLEARANCE = ICON_LABEL_GAP;

// Switch rows share the content column and fixed right value edge. State ink and the
// painted switch end independently at that edge, SETTINGS_SWITCH_GAP apart vertically; rows have a
// separator and its clearance apart (SEPARATOR_BAND). The list's pad leaves a slider's track to
// the row's pad. Cheats' rows, which carry no icon, take it as it is; the game draws every label
// and state word itself.
export const SWITCH_ROWS: Omit<FormRowLayout, "height"> = {
  align: "start",
  columnGap: ICON_LABEL_GAP,
  gap: SEPARATOR_BAND,
  padding: { bottom: 0, left: SETTINGS_ROW.icon.dx, right: SETTINGS_ROW.pad, top: 0 },
  switch: SETTINGS_ROW.switch,
  value: {
    gap: SETTINGS_SWITCH_GAP,
    offset: SETTINGS_ROW.icon.dy,
    state: "end",
    track: SETTINGS_ROW.switch.width,
  },
};

// The field flow owns spacing; the Kit list projects each target without adding another gap.
export function settingsFormRows(title: FontMetrics, height: number): FormRowLayout {
  return {
    ...SWITCH_ROWS,
    align: "center",
    // settingsLayout supplies the shared separator gaps for each row explicitly.
    gap: 0,
    height,
    icon: { size: SETTINGS_ICON_SIZE, slot: SETTINGS_ICON_SIZE },
    value: {
      ...SWITCH_ROWS.value,
      gap: SETTINGS_SWITCH_GAP,
      height: switchStackHeight(title),
    },
  };
}

// A volume row's kit slider: slider.height tall, its lane from the labels' column to the row's
// right inset, the track track.dy down.
export const SETTINGS_SLIDER: SliderLayout = {
  art: SLIDER_ART,
  height: SETTINGS_ROW.slider.height,
  inset: { left: SETTINGS_ROW.label.dx - SETTINGS_ROW.icon.dx, right: 0 },
  line: SETTINGS_ROW.track.dy - sliderLane(SLIDER_ART).trackTop,
};

// The version label uses the standard body role above the fixed graphics diagnostics.
export const SETTINGS_BUILD_LABEL = {
  colour: "darkBrown",
  room: SETTINGS_ROW.width,
  style: TEXT_STYLE,
} as const;

// One version line, one graphics line and the underlined copy line, at full body size.
// The final ink-to-action clearance matches the action-to-page clearance.
const SETTINGS_FOOTER_GAP = ROWS_PAGE_LAYOUT.bodyFoot;

// The height of the switch and state together, in the row's trailing column.
function switchStackHeight(title: FontMetrics): number {
  return SETTINGS_ROW.switch.height + SETTINGS_SWITCH_GAP + title.capHeight * TEXT_SCALE;
}

// Keep the first note ink below the value stack with one separator stroke of clearance.
function noteCapFloor(fonts: SettingsFonts, top: number): number {
  return (
    top +
    switchStackHeight(fonts.title) +
    SEPARATOR.height +
    (fonts.body.capTop - fonts.body.letterTop) * TEXT_SCALE
  );
}

function labelStack(fonts: SettingsFonts, noteLines: number) {
  const capHeight = fonts.title.capHeight * TEXT_SCALE;
  const iconRise = Math.floor((SETTINGS_ICON_SIZE - capHeight) / 2);
  const labelToNote = helpCapDy(fonts.title, TEXT_SCALE);
  const height =
    noteLines === 0
      ? Math.max(SETTINGS_ICON_SIZE, capHeight)
      : iconRise + labelToNote + inkRowsOfLines(fonts.body, noteLines) * TEXT_SCALE;
  return { height, iconRise, labelToNote };
}

function rowHeight(fonts: SettingsFonts, shape: SettingsRowShape): number {
  if (shape.kind === "slider") {
    return SETTINGS_ROW.slider.height;
  }
  const stack = labelStack(fonts, shape.noteLines);
  const content = Math.max(stack.height, switchStackHeight(fonts.title));
  const top =
    shape.noteLines === 0
      ? 0
      : Math.max(0, noteCapFloor(fonts, 0) - stack.iconRise - stack.labelToNote);
  return Math.max(MIN_PRESS, content + top);
}

function switchRect(title: FontMetrics, row: Rect, width: number): Rect {
  const height = SETTINGS_ROW.switch.height;
  return {
    height,
    width,
    x: row.x + row.width - SETTINGS_ROW.pad - width,
    y: row.y + Math.floor((row.height - switchStackHeight(title)) / 2),
  };
}

// The same label/help stack and toggle origin on Settings and Cheats. Rows without help
// retain their existing press height and centre their label beside the compact value stack.
export function switchRowContent(
  fonts: SettingsFonts,
  shape: { readonly controlWidth?: number; readonly noteLines: number },
  row: Rect,
) {
  const { noteLines } = shape;
  const stack = labelStack(fonts, noteLines);
  const centredLabelY = row.y + Math.floor((row.height - stack.height) / 2) + stack.iconRise;
  const labelY =
    noteLines === 0
      ? centredLabelY
      : Math.max(centredLabelY, noteCapFloor(fonts, row.y) - stack.labelToNote);
  const noteY = noteLines === 0 ? null : labelY + stack.labelToNote;
  const control = switchRect(fonts.title, row, shape.controlWidth ?? SETTINGS_ROW.switch.width);
  if (noteY !== null) {
    const noteInkTop = noteY + (fonts.body.letterTop - fonts.body.capTop) * TEXT_SCALE;
    control.y = Math.min(control.y, noteInkTop - SEPARATOR.height - switchStackHeight(fonts.title));
  }
  return { control, labelY, noteY };
}

// A switch row with no note: its press height, from the switch to the state word under it.
export function switchRowHeight(title: FontMetrics): number {
  return Math.max(
    MIN_PRESS,
    SETTINGS_ROW.icon.dy +
      SETTINGS_ROW.switch.height +
      SETTINGS_SWITCH_GAP +
      title.capHeight * TEXT_SCALE,
  );
}

// Fit the rows above the fixed version, graphics diagnostics and footer actions.
export function settingsLayout(
  fonts: SettingsFonts,
  shapes: readonly SettingsRowShape[],
): SettingsLayout {
  const { bodyFoot, column } = ROWS_PAGE_LAYOUT;
  const bodyTop = ROWS_PAGE_LAYOUT.bodyTop - 2 * bodyFoot;
  const inkHeight = (fonts.body.inkBottom - fonts.body.letterTop) * TEXT_SCALE;
  const underline = 2 * TEXT_SCALE;
  const pageFoot = SCREEN_CONFIG.height - PAGE_LAYOUT.back.y - PAGE_LAYOUT.back.height;
  const footerHeight = 3 * inkHeight + underline + 2 * SETTINGS_FOOTER_GAP + pageFoot;
  const graphicsViewport = {
    height: footerHeight,
    width: SCREEN_CONFIG.width - 2 * column.x,
    x: column.x,
    y: PAGE_LAYOUT.back.y - footerHeight,
  };
  const buildLabelY = graphicsViewport.y + (fonts.body.capTop - fonts.body.letterTop) * TEXT_SCALE;
  let rowY = bodyTop;
  const separators: Rect[] = [];
  const rows = shapes.map((shape, i) => {
    const rect = { height: rowHeight(fonts, shape), width: column.width, x: column.x, y: rowY };
    const bottom = rect.y + rect.height;
    if (i < shapes.length - 1) {
      const separator = separatorBetween({ ...rect, clearance: SETTINGS_FIELD_CLEARANCE }, bottom);
      separators.push(separator.line);
      rowY = separator.next;
    }
    if (shape.kind === "switch") {
      return { ...switchRowContent(fonts, shape, rect), rect };
    }
    return {
      control: null,
      labelY: rect.y + SETTINGS_ROW.label.dy,
      noteY: null,
      rect,
    };
  });
  const last = rows.at(-1)?.rect;
  const { label, pad, track } = SETTINGS_ROW;
  return {
    buildLabelY,
    graphicsViewport,
    rows,
    rowsContentHeight: last === undefined ? 0 : last.y + last.height - bodyTop,
    rowsViewport: {
      height: Math.max(0, graphicsViewport.y - bodyFoot - bodyTop),
      width: column.width,
      x: column.x,
      y: bodyTop,
    },
    separators,
    track: {
      dy: track.dy,
      height: track.height,
      width: column.width - label.dx - pad,
      x: column.x + label.dx,
    },
  };
}

// The browser's own install steps: a detail card, wide enough for its title clear of the close
// control, centred on the screen, with its title and close control, and under the title row the
// 16x16 glyph of the button the steps start from, centred on the first line's capitals (icon.dy
// from their top), then, ICON_LABEL_GAP after its cell, the steps' first ink column, in body
// text wrapped to up to lines lines a linePitch apart.
const STEPS = SETTINGS_CARD.installSteps;
export const INSTALL_STEPS = {
  foot: MODAL.pad,
  icon: STEPS.icon,
  // The body's line pitch at 2x.
  linePitch: STEPS.linePitch,
  lines: STEPS.lines,
  pad: HOME_LAYOUT.card.pad,
  stepsDy: STEPS.stepsDy,
  width: modalFamilyWidth(SCREEN_CONFIG.width - 2 * MODAL.margin, "large"),
} as const;

export const INSTALL_STEPS_FIT = {
  room: INSTALL_STEPS.width - 2 * INSTALL_STEPS.pad - INSTALL_STEPS.icon.size - ICON_LABEL_GAP,
  style: textOnLines(INSTALL_STEPS.lines),
};

export interface InstallStepsLayout {
  card: Rect;
  close: CloseControl;
  // The button glyph's top-left corner.
  icon: { x: number; y: number };
  // The steps' first line's left edge and capitals' top.
  steps: { x: number; y: number };
}

// The card for steps wrapped onto lines lines.
export function installStepsLayout(
  area: Rect,
  lines: number,
  ink?: { steps: number; title: number; titleExtraHeight?: number },
): InstallStepsLayout {
  const titleExtraHeight = ink?.titleExtraHeight ?? 0;
  const height =
    MODAL.header +
    titleExtraHeight +
    lines * INSTALL_STEPS.linePitch +
    INSTALL_STEPS.foot +
    DISMISS_FOOTER_SPACE;
  const width = modalFamilyWidth(area.width - 2 * MODAL.margin, "large");
  const card = modalRect(area, undefined, { height, width });
  const { icon, pad } = INSTALL_STEPS;
  const stepsY = card.y + MODAL.header + titleExtraHeight - icon.dy;
  return {
    card,
    close: closeControl(card),
    icon: { x: card.x + pad, y: stepsY + icon.dy },
    steps: { x: card.x + pad + icon.size + ICON_LABEL_GAP, y: stepsY },
  };
}
