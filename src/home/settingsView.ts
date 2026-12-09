import { itemAt } from "@andornaut/game-kit/runtime/arrays";
import { fillLine } from "@andornaut/game-kit/runtime/lines";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import type { InstallStepsKind } from "@andornaut/game-kit/runtime/web/pwa/installState";
import {
  INSTALL_STEPS_TEXT,
  type InstallStepsGlyph,
  installStepsGlyph,
} from "@andornaut/game-kit/runtime/web/pwa/installSteps";

import type { MenuText } from "../data/index.ts";
import { MENU_TEXT } from "../data/menuText.ts";
import type { Settings } from "../save/index.ts";
import {
  dismissFooter,
  GREYED,
  modalCardView,
  PAGE_LAYOUT,
  PAGE_TITLE_ROW,
  PALETTE,
  type PanelButton,
  panelButton,
  type PanelMeasure,
  type PanelText,
  panelTitle,
  type QuestionPanelView,
  selectLook,
  TEXT_SCALE,
} from "../ui/index.ts";
import { MENU_TEXT_FIELDS } from "./menuText.ts";
import {
  INSTALL_STEPS_FIT,
  type InstallStepsLayout,
  SETTINGS_BUILD_LABEL,
  SETTINGS_ROW,
  SETTINGS_SWITCH_GAP,
  settingsFooterFaces,
  type SettingsLayout,
  settingsNoteFit,
  type VolumeKey,
  volumePercent,
  volumeSteps,
} from "./settings.ts";

// The Settings page laid out as it stands (its title and Back, its rows, their settings and the
// press, drag and keyboard focus on them, and any install steps' card over it) as one view the
// HTML interface draws (src/hud/dom/settings.ts). Every rect and text origin is in game pixels.

export type SwitchKey = "fpsCounter" | "muted" | "reducedMotion";

// Settings' words: menuText.settings, and the FPS counter's label and note, which are Game Kit's
// shared FPS_COUNTER_TEXT. That lives in a kit DOM module (runtime/web/ui/dom/fpsReadout), so a
// caller at the Platform edge or above imports it and passes it to settingsWords.
export type SettingsWords = MenuText["settings"] & {
  readonly fpsCounter: string;
  readonly fpsCounterNote: string;
};
export type SettingsWord = Exclude<keyof SettingsWords, "volume">;

export function settingsWords(
  fps: { readonly label: string; readonly note: string },
  words: MenuText["settings"],
): SettingsWords {
  return { ...words, fpsCounter: fps.label, fpsCounterNote: fps.note };
}

// A switch's state words below it, as SettingsWords keys: On and Off for a behaviour,
// Shown and Hidden for a display.
export interface SwitchStates {
  off: SettingsWord;
  on: SettingsWord;
}
const BEHAVIOUR_STATES: SwitchStates = { off: "off", on: "on" };
const DISPLAY_STATES: SwitchStates = { off: "hidden", on: "shown" };

// Each row carries a 16x16 -panel icon, one frame tagged idle (its switch and state word, or its
// slider, show the state), and the SettingsWords keys of its label, its note, its button's
// label and its switch's state words.
export type SettingsRow =
  | {
      icon?: string;
      key: SwitchKey;
      kind: "switch";
      label: SettingsWord;
      note?: SettingsWord;
      states: SwitchStates;
    }
  | { icon: string; key: VolumeKey; kind: "slider"; label: SettingsWord };
export type ControlRow = Exclude<SettingsRow, { kind: "slider" }>;

// What a press on the page can land on.
export type SettingsTarget =
  { kind: "install" } | { kind: "stepsClose" } | { key: SwitchKey; kind: "switch" };

// Device preferences in display order.
export const SETTING_ROWS: readonly SettingsRow[] = [
  {
    icon: "icon-sound-panel",
    key: "muted",
    kind: "switch",
    label: "sound",
    note: "soundNote",
    states: BEHAVIOUR_STATES,
  },
  { icon: "icon-music-panel", key: "musicVolume", kind: "slider", label: "music" },
  { icon: "icon-effects-panel", key: "sfxVolume", kind: "slider", label: "effects" },
  {
    icon: "icon-motion-panel",
    key: "reducedMotion",
    kind: "switch",
    label: "motion",
    note: "motionNote",
    states: BEHAVIOUR_STATES,
  },
  {
    icon: "icon-fps-counter-panel",
    key: "fpsCounter",
    kind: "switch",
    label: "fpsCounter",
    note: "fpsCounterNote",
    states: DISPLAY_STATES,
  },
];
export const INSTALL_ICON = "icon-install-panel";

// The art for each glyph Game Kit's installStepsGlyph names for the control a kind's install
// steps start from, drawn before them: the browser's menu or Safari's Share. The address bar's
// install glyph has no art, so those steps draw none.
export const STEPS_GLYPH_ICONS: Readonly<Partial<Record<InstallStepsGlyph, string>>> = {
  menu: "icon-browser-menu",
  share: "icon-share",
};

function stepsIcon(kind: InstallStepsKind): string | undefined {
  const glyph = installStepsGlyph(kind);
  return glyph === undefined ? undefined : STEPS_GLYPH_ICONS[glyph];
}

// The art the card draws: each row's icon sheet, the switch, the slider and its knob, and the
// install steps' button glyphs.
export const SETTINGS_ART_KEYS: readonly string[] = [
  INSTALL_ICON,
  ...SETTING_ROWS.flatMap(({ icon }) => (icon === undefined ? [] : [icon])),
  "ui-slider",
  "ui-slider-knob",
  "ui-switch",
  ...Object.values(STEPS_GLYPH_ICONS),
];

const { label: LABEL, note: NOTE } = SETTINGS_ROW;

// A switch is on when its setting is: sound is on while not muted.
export function switchOn(key: SwitchKey, settings: Settings): boolean {
  return key === "muted" ? !settings.muted : settings[key];
}

// What the view measures text with, beyond a panel's title: body text at TEXT_SCALE fitted onto
// lines within a room, and the columns a line inks at a scale, from its pen's start.
export interface SettingsMeasure extends PanelMeasure {
  readonly fitBody: (lines: number, room: number, text: string) => string[];
  readonly ink: (
    font: "body" | "title",
    scale: number,
    text: string,
  ) => { left: number; right: number };
}

// Fit the same help lines for row height and drawing in the shared content column.
// Reserve both state words beside the help so toggling never reflows its description.
export function settingsNoteLines(
  measure: Pick<SettingsMeasure, "fitBody" | "inkWidth">,
  words: SettingsWords,
  row: Extract<SettingsRow, { kind: "switch" }>,
): string[] {
  if (row.note === undefined) {
    return [];
  }
  const stateInk = Math.max(
    ...[row.states.on, row.states.off].map((key) => measure.inkWidth("title", words[key])),
  );
  const { room, style } = settingsNoteFit(stateInk);
  return measure.fitBody(style.lines ?? 1, room, words[row.note]);
}

// Lines of text: x is where its pen starts, where its first line's ink starts (ink), where each
// line's ink centres (inkCentre) or where its widest line's advance ends (right), and capTop its
// first line's capitals' top, its lines a font line apart.
export interface SettingsText {
  readonly anchor: "ink" | "inkRight" | "pen" | "right";
  readonly capTop: number;
  readonly colour: number;
  readonly font: "body" | "title";
  readonly lines: readonly string[];
  readonly scale: number;
  readonly x: number;
}

// One frame of a sheet by its tag, from its top-left, at 1x.
export interface SettingsArt {
  readonly key: string;
  readonly tag: string;
  readonly x: number;
  readonly y: number;
}

export interface SettingsRowView {
  // What a screen reader reads it by: its label, and its note or its volume.
  readonly description: string;
  // A noted row's face colour; none on a slider row.
  readonly face: number | undefined;
  readonly icon?: SettingsArt;
  readonly key: SettingsRow["key"];
  readonly kind: SettingsRow["kind"];
  readonly headerY: number;
  readonly knobY?: number | undefined;
  readonly paint: { readonly top: number; readonly bottom: number };
  readonly label: string;
  // Whether the scene holds the row's selecting state for the current contact.
  readonly pressed: boolean;
  // The label and the note, or the label and the volume.
  readonly texts: readonly SettingsText[];
  readonly rect: Rect;
  // A switch row's switch, whether it is on and its state word.
  readonly switch?: {
    readonly on: boolean;
    readonly word: string;
    readonly words: readonly string[];
  };
  // A slider row's volume in steps of VOLUME_STEPS and in percent, and whether it is disabled,
  // the sound being muted.
  readonly slider?: {
    readonly disabled: boolean;
    readonly percent: number;
    readonly step: number;
  };
}

export interface InstallStepsView {
  readonly card: QuestionPanelView;
  // The part of the screen the shade under the card dims.
  readonly dim: Rect;
  // The glyph of the button the steps start from, an image at its size, if the kind has one.
  readonly icon:
    | {
        readonly height: number;
        readonly key: string;
        readonly width: number;
        readonly x: number;
        readonly y: number;
      }
    | undefined;
  readonly steps: SettingsText;
  readonly title: string;
}

export interface SettingsView {
  readonly build: PanelText;
  readonly graphicsViewport: Rect;
  readonly install?: PanelButton;
  // The page's Back, cream fill and title (PageChrome).
  readonly page: {
    readonly back: PanelButton;
    readonly fill: { readonly colour: number; readonly rect: Rect };
    readonly title: readonly PanelText[];
  };
  readonly rows: readonly SettingsRowView[];
  readonly rowsContentHeight: number;
  readonly rowsViewport: Rect;
  readonly separators: readonly Rect[];
  readonly steps: InstallStepsView | undefined;
}

export interface SettingsState {
  // The caller's area, which the install steps' card dims.
  readonly dim: Rect;
  // The focused control's index, or null for none.
  readonly focus: number | null;
  readonly pressed: SettingsTarget | undefined;
  readonly settings: Settings;
  readonly steps: (InstallStepsLayout & { readonly kind: InstallStepsKind }) | undefined;
}

// A noted row: its selecting state, icon, label and note, and its
// switch, with its note wrapped in the available room.
function controlRow(
  measure: SettingsMeasure,
  words: SettingsWords,
  layout: SettingsLayout["rows"][number],
  row: ControlRow,
  state: SettingsState,
): SettingsRowView {
  const { control, labelY, noteY, rect } = layout;
  const on = switchOn(row.key, state.settings);
  const look = selectLook("normal");
  const pressed = state.pressed?.kind === "switch" && state.pressed.key === row.key;
  const { x } = rect;
  const description = row.note === undefined ? "" : words[row.note];
  const view: SettingsRowView = {
    description,
    face: PALETTE[look.face],
    ...(row.icon === undefined
      ? {}
      : {
          // The icon centres on its label's capitals on every row.
          icon: {
            key: row.icon,
            tag: "idle",
            x: x + SETTINGS_ROW.icon.dx,
            y: layout.iconY,
          },
        }),
    headerY: layout.labelY,
    key: row.key,
    kind: row.kind,
    label: words[row.label],
    paint: layout.paint,
    pressed,
    rect,
    texts: [
      {
        anchor: "ink",
        capTop: labelY,
        colour: PALETTE[look.text],
        font: "title",
        lines: [words[row.label]],
        scale: TEXT_SCALE,
        x: x + LABEL.dx,
      },
      ...(noteY === null
        ? []
        : [
            {
              anchor: "ink" as const,
              capTop: noteY,
              colour: PALETTE.darkBrown,
              font: "body" as const,
              lines: settingsNoteLines(measure, words, row),
              scale: TEXT_SCALE,
              x: x + NOTE.dx,
            },
          ]),
    ],
  };
  if (control === null) {
    return view;
  }
  const word = words[on ? row.states.on : row.states.off];
  return {
    ...view,
    switch: { on, word, words: [words[row.states.on], words[row.states.off]] },
    texts: [
      ...view.texts,
      {
        // State ink and the switch face end at the same value column independently.
        anchor: "inkRight",
        capTop: control.y + control.height + SETTINGS_SWITCH_GAP,
        colour: PALETTE[look.text],
        font: "title",
        lines: [word],
        scale: TEXT_SCALE,
        x: control.x + control.width,
      },
    ],
  };
}

// A volume slider: drag along the row to set it. Muted, it is disabled and reads "Muted".
function sliderRow(
  words: SettingsWords,
  layout: SettingsLayout,
  at: SettingsLayout["rows"][number],
  row: Extract<SettingsRow, { kind: "slider" }>,
  state: SettingsState,
): SettingsRowView {
  const { rect } = at;
  const { x } = rect;
  const { track: slider } = layout;
  const active = !state.settings.muted;
  const steps = volumeSteps(state.settings[row.key]);
  const percent = volumePercent(steps);
  const colour = active ? PALETTE.plum : PALETTE[GREYED.text];
  const value = active
    ? fillLine(MENU_TEXT_FIELDS.settings, words, "volume", { percent: String(percent) })
    : words.muted;
  const title = { capTop: at.labelY, colour, font: "title", scale: TEXT_SCALE } as const;
  return {
    description: value,
    face: undefined,
    headerY: at.labelY,
    icon: {
      key: row.icon,
      tag: "idle",
      x: x + SETTINGS_ROW.icon.dx,
      y: at.iconY,
    },
    key: row.key,
    kind: "slider",
    knobY: at.knobY ?? undefined,
    label: words[row.label],
    paint: at.paint,
    pressed: false,
    rect,
    slider: { disabled: !active, percent, step: steps },
    texts: [
      { ...title, anchor: "ink", lines: [words[row.label]], x: x + LABEL.dx },
      { ...title, anchor: "inkRight", lines: [value], x: slider.x + slider.width },
    ],
  };
}

// The steps' glyph by key, at its size, its top-left at at, or undefined for none or while its
// art is missing.
function iconView(
  size: { readonly height: number; readonly width: number } | undefined,
  key: string | undefined,
  at: { readonly x: number; readonly y: number },
): InstallStepsView["icon"] {
  return size === undefined || key === undefined ? undefined : { ...size, key, ...at };
}

// The install steps' card over the dimmed settings: its title, its close control, and the
// glyph of the button the steps start from and the steps under the title (Game Kit's
// INSTALL_STEPS_TEXT), the glyph left out where the kind has none.
function stepsView(
  measure: SettingsMeasure,
  state: SettingsState,
  art: (key: string) => { readonly height: number; readonly width: number } | undefined,
): InstallStepsView | undefined {
  const { steps } = state;
  if (steps === undefined) {
    return undefined;
  }
  const text = INSTALL_STEPS_TEXT[steps.kind];
  const icon = stepsIcon(steps.kind);
  return {
    card: {
      ...modalCardView(measure, steps.card, text.title, []),
      footer: dismissFooter(measure, { label: MENU_TEXT.common.close, primary: true }, steps.card),
    },
    dim: state.dim,
    icon: iconView(icon === undefined ? undefined : art(icon), icon, steps.icon),
    steps: {
      anchor: "ink",
      capTop: steps.steps.y,
      colour: PALETTE.plum,
      font: "body",
      lines: measure.fitBody(
        INSTALL_STEPS_FIT.style.lines ?? 1,
        INSTALL_STEPS_FIT.room,
        text.steps,
      ),
      scale: TEXT_SCALE,
      x: steps.steps.x,
    },
    title: text.title,
  };
}

// The Settings page as it stands: its title and Back, each row, the separators over the rows (a
// switch row's face covers its top row), the build's label (BUILD_LABEL, which the caller passes)
// centred between the scrolling body and graphics diagnostics, and the install steps' card.
export function settingsView(
  measure: SettingsMeasure,
  context: {
    readonly art: (key: string) => { readonly height: number; readonly width: number } | undefined;
    readonly buildLabel: string;
    readonly installable?: boolean;
    readonly layout: SettingsLayout;
    readonly rows: readonly SettingsRow[];
    readonly words: SettingsWords;
  },
  state: SettingsState,
): SettingsView {
  const { buildLabel, installable, layout, rows, words } = context;
  const { rect } = PAGE_LAYOUT;
  const backLabel = MENU_TEXT.pageBack;
  const faces = settingsFooterFaces(
    measure.inkWidth("title", backLabel),
    installable ? measure.inkWidth("title", words.install) : undefined,
  );
  const back = { ...panelButton(measure, faces.back, true, backLabel), actionIndex: 0 };
  const install =
    faces.install === undefined
      ? undefined
      : panelButton(measure, faces.install, false, words.install);
  return {
    build: {
      capTop: layout.buildLabelY,
      centre: "ink",
      centreX: rect.x + rect.width / 2,
      colour: PALETTE[SETTINGS_BUILD_LABEL.colour],
      font: "body",
      line: 0,
      scale: SETTINGS_BUILD_LABEL.style.scale,
      text: buildLabel,
    },
    graphicsViewport: layout.graphicsViewport,
    ...(install === undefined ? {} : { install }),
    page: {
      back,
      fill: { colour: PALETTE.cream, rect },
      title: panelTitle(measure, rect, PAGE_TITLE_ROW.y, words.title, false),
    },
    rows: rows.map((row, i) => {
      const at = itemAt(layout.rows, i);
      return row.kind === "slider"
        ? sliderRow(words, layout, at, row, state)
        : controlRow(measure, words, at, row, state);
    }),
    rowsContentHeight: layout.rowsContentHeight,
    rowsViewport: layout.rowsViewport,
    separators: layout.separators,
    steps: stepsView(measure, state, context.art),
  };
}
