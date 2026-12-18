import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { FORM_ROW_ICON_TEXT_GAP, formRowsGeometry } from "@andornaut/game-kit/runtime/ui/formRow";
import { FPS_COUNTER_TEXT } from "@andornaut/game-kit/runtime/ui/fpsCounter";
import { describe, expect, it } from "vitest";

import { DOM_ART_KEYS } from "../assets/domArt.ts";
import { BUILD_LABEL } from "../buildLabel.ts";
import { gameData } from "../data/index.ts";
import { BUTTON_SIZE, SETTINGS_CARD, UI_FUNCTION_ICON_SIZE } from "../data/layout.ts";
import { SCREEN_CONFIG } from "../data/screen.ts";
import { SCREEN_LAYOUT } from "../layout/screen.ts";
import { DEFAULT_SETTINGS } from "../save/settings.ts";
import { fontFileMetrics, fontInkRows, gameFont, inkWidth } from "../testing/fontInk.ts";
import { blockPlace, shownText } from "../ui/dom/pixelLine.ts";
import { domScale, fontPixel, gridX } from "../ui/domScale.ts";
import { lineInk } from "../ui/lineInk.ts";
import { modalTitleInk } from "../ui/modal/titleRole.ts";
import { PAGE_LAYOUT, pageBack, ROWS_PAGE_LAYOUT } from "../ui/pageLayout.ts";
import { PALETTE } from "../ui/palette.ts";
import { TEXT_SCALE } from "../ui/textFit.ts";
import { overlayRegion } from "./homeBar.ts";
import {
  installStepsLayout,
  SETTINGS_ROW,
  SETTINGS_SWITCH_GAP,
  settingsFormRows,
  settingsLayout,
} from "./settings.ts";
import {
  SETTING_ROWS,
  SETTINGS_ART_KEYS,
  type SettingsMeasure,
  type SettingsState,
  settingsView,
  settingsWords,
} from "./settingsView.ts";

const fonts = { body: fontFileMetrics("font-body"), title: fontFileMetrics("font-title") };
const MEASURE: SettingsMeasure = {
  body: fonts.body,
  fitBody: (_lines, _room, text) => [text],
  ink: (_font, scale, text) => ({ left: scale, right: text.length * 6 * scale }),
  inkWidth: (_font, line) => line.length * 12,
  title: fonts.title,
  titleInk: (line: string) => modalTitleInk(gameFont("font-title"), line),
  wrapNote: (_width, text) => [text],
};
const rows = SETTING_ROWS;
const layout = settingsLayout(
  fonts,
  rows.map((row) =>
    row.kind === "slider"
      ? { icon: row.icon, kind: "slider" }
      : { icon: row.icon, kind: row.kind, noteLines: row.note === undefined ? 0 : 1 },
  ),
);
const STATE: SettingsState = {
  dim: SCREEN_LAYOUT.screen,
  focus: null,
  pressed: undefined,
  settings: DEFAULT_SETTINGS,
  steps: undefined,
};
const view = (state: Partial<SettingsState>, installable = false) =>
  settingsView(
    MEASURE,
    {
      art: () => ({ height: 16, width: 16 }),
      buildLabel: BUILD_LABEL,
      installable,
      layout,
      rows,
      words: settingsWords(gameData.menuText.settings),
    },
    { ...STATE, ...state },
  );

// A switch row's switch as its kit list places it (settingsFormRows), in game pixels.
const switchOf = (rect: Rect) =>
  formRowsGeometry(
    { origin: rect, rows: [{ switch: true }], width: rect.width },
    settingsFormRows(MEASURE.title, rect.height),
  ).rows[0]!.switch!;

describe("settingsView", () => {
  it("leaves by the page's Back under its page title, on a cream page", () => {
    const { page } = view({});
    expect(page.back).toEqual(pageBack(MEASURE, gameData.menuText.pageBack));
    expect(page.fill).toEqual({ colour: PALETTE.cream, rect: PAGE_LAYOUT.rect });
    expect(page.title.map(({ text }) => text)).toEqual([gameData.menuText.settings.title]);
    expect(page.title[0]?.centreX).toBe(PAGE_LAYOUT.rect.width / 2);
  });

  it("uses readable body text for the centred build label above graphics", () => {
    const current = view({}, true);
    expect(current.rowsViewport).toEqual(layout.rowsViewport);
    expect(current.rowsContentHeight).toBe(layout.rowsContentHeight);
    expect(current.build.font).toBe("body");
    expect(current.build.scale).toBe(TEXT_SCALE);
    expect(current.build.centre).toBe("ink");
    expect(current.build.centreX).toBe(SCREEN_CONFIG.width / 2);
    expect(current.build.capTop).toBe(layout.buildLabelY);
    expect(current.build.text).toBe(BUILD_LABEL);
    const visibleInk = fontInkRows("font-body", { scale: current.build.scale }, current.build.text);
    const lineBottom =
      current.graphicsViewport.y + (fonts.body.inkBottom - fonts.body.letterTop) * TEXT_SCALE;
    expect(current.build.capTop + visibleInk.top).toBeGreaterThanOrEqual(
      current.graphicsViewport.y,
    );
    expect(current.build.capTop + visibleInk.bottom).toBeLessThanOrEqual(lineBottom);
  });

  it.each([false, true])("shows current switch states with mute %s and stable help", (muted) => {
    for (const reducedMotion of [false, true]) {
      const fpsCounter = !reducedMotion;
      const current = view(
        { settings: { ...DEFAULT_SETTINGS, fpsCounter, muted, reducedMotion } },
        true,
      );
      expect(current.rows.find(({ key }) => key === "fpsCounter")).toMatchObject({
        description: FPS_COUNTER_TEXT.note,
        icon: { key: "icon-fps-counter-panel", tag: "idle" },
        key: "fpsCounter",
        switch: { on: fpsCounter },
        texts: [
          { lines: [FPS_COUNTER_TEXT.label] },
          { lines: [FPS_COUNTER_TEXT.note] },
          {
            lines: [
              fpsCounter ? gameData.menuText.settings.shown : gameData.menuText.settings.hidden,
            ],
          },
        ],
      });
      for (const [index, on, label, description] of [
        [0, !muted, gameData.menuText.settings.sound, gameData.menuText.settings.soundNote],
        [
          3,
          reducedMotion,
          gameData.menuText.settings.motion,
          gameData.menuText.settings.motionNote,
        ],
      ] as const) {
        const row = current.rows[index];
        expect(row?.label).toBe(label);
        expect(row?.description).toBe(description);
        expect(row?.switch?.on).toBe(on);
        expect(row?.texts.at(-1)?.lines).toEqual([
          on ? gameData.menuText.settings.on : gameData.menuText.settings.off,
        ]);
      }
      for (const row of current.rows.filter(({ kind }) => kind === "switch")) {
        const art = layout.rows[current.rows.indexOf(row)]!.control!;
        const state = row.texts.at(-1)!;
        expect(state.capTop - art.y - SETTINGS_CARD.row.switch.height).toBe(SETTINGS_SWITCH_GAP);
        expect(state).toMatchObject({
          anchor: "inkRight",
          x: art.x + SETTINGS_CARD.row.switch.width,
        });
      }
    }
  });

  it("keeps each switch face on the fixed value column", () => {
    const { pad, switch: art } = SETTINGS_CARD.row;
    for (const row of view({}, true).rows.filter(({ kind }) => kind === "switch")) {
      expect(switchOf(row.rect)).toEqual({
        ...art,
        x: row.rect.x + row.rect.width - pad - art.width,
        y:
          row.rect.y +
          Math.floor(
            (row.rect.height -
              art.height -
              SETTINGS_SWITCH_GAP -
              MEASURE.title.capHeight * TEXT_SCALE) /
              2,
          ),
      });
    }
  });

  // The switch's centre from its kit list's place and the row's switchState rule.
  it.each([1, 2, 3])("ends each state word at the fixed value edge at DPR %d", (dpr) => {
    const scale = domScale(dpr, { height: SCREEN_CONFIG.height, width: 360, x: 0, y: 0 });
    const font = gameFont("font-title");
    for (const on of [false, true]) {
      const settings = { ...DEFAULT_SETTINGS, fpsCounter: on, muted: !on, reducedMotion: on };
      for (const row of view({ settings }, true).rows.filter(({ kind }) => kind === "switch")) {
        const art = switchOf(row.rect);
        const right = gridX(scale, art.x + art.width);
        const state = row.texts.at(-1)!;
        const ink = lineInk(font, shownText("title", state.lines[0]!), 1);
        const pixel = fontPixel(scale, state.scale);
        const left = blockPlace(font, scale, state).runs[0]!.left;
        const inkRight = left + ink.right * pixel;
        expect(Math.abs(inkRight - right), `${row.key} ${String(on)}`).toBeLessThanOrEqual(
          dpr === 1 ? 0 : pixel / 2,
        );
      }
    }
  });

  it("keeps the widest right-aligned state ink inside the rows' column", () => {
    const words = gameData.menuText.settings;
    const widest = Math.max(
      ...[words.on, words.off, words.shown, words.hidden].map((word) =>
        inkWidth("font-title", { scale: TEXT_SCALE }, word.toUpperCase()),
      ),
    );
    const { column } = ROWS_PAGE_LAYOUT;
    const art = switchOf({ height: 48, width: column.width, x: column.x, y: 0 });
    expect(art.x + art.width - widest).toBeGreaterThanOrEqual(column.x);
  });

  it.each([false, true])(
    "puts FPS last on the shared label axis with Install eligibility %s",
    (installable) => {
      const fps = view({}, installable).rows.at(-1)!;
      expect(fps.key).toBe("fpsCounter");
      const sound = view({}, true).rows[0]!;

      expect(fps.icon).toMatchObject({
        key: "icon-fps-counter-panel",
        x: sound.icon?.x,
        y: layout.rows[4]!.iconY,
      });
      expect(fps.texts[0]!.x - fps.icon!.x).toBe(
        UI_FUNCTION_ICON_SIZE.standard + FORM_ROW_ICON_TEXT_GAP,
      );
      expect(fps.texts[0]!.x - fps.rect.x).toBe(SETTINGS_ROW.label.dx);
      expect(fps.headerY).toBe(layout.rows[4]!.control!.y);
      expect(fps.texts[0]!.x).toBe(sound.texts[0]!.x);
      expect(fps.texts.at(-1)!.x).toBe(sound.texts.at(-1)!.x);
    },
  );

  it("centres eligible Install and Back as a pair, or Back alone", () => {
    const offered = view({}, true);
    const installed = view({});
    const back = offered.page.back.rect;
    const install = offered.install!;
    const face = install.rect;
    expect(offered.rows).toEqual(installed.rows);
    expect(installed.install).toBeUndefined();
    const solo = installed.page.back.rect;
    expect(solo.x + solo.width / 2).toBe(SCREEN_CONFIG.width / 2);
    expect(solo.width).toBe(back.width);
    const midpoint = (face.x + back.x + back.width) / 2;
    expect(Math.abs(midpoint - SCREEN_CONFIG.width / 2)).toBeLessThanOrEqual(0.5);
    expect(face).toMatchObject({ height: back.height, y: back.y });
    expect(face.x).toBeGreaterThanOrEqual(PAGE_LAYOUT.inset);
    expect(back.x - face.x - face.width).toBe(BUTTON_SIZE.gap);
    expect(install.hit).toEqual(face);
    expect(install.primary).toBe(false);
  });

  it("holds a pressed row pressed, its parts in place for its kit row's dip", () => {
    const up = view({}, true).rows.find(({ key }) => key === "muted")!;
    const down = view({ pressed: { key: "muted", kind: "switch" } }, true).rows.find(
      ({ key }) => key === "muted",
    )!;
    expect([up.pressed, down.pressed]).toEqual([false, true]);
    expect([down.icon, down.texts]).toEqual([up.icon, up.texts]);
  });

  it.each([
    [false, "45%"],
    [true, gameData.menuText.settings.muted],
  ])("draws a slider muted %s at its step with %s", (muted, value) => {
    const music = view({ settings: { ...DEFAULT_SETTINGS, musicVolume: 0.45, muted } }, true)
      .rows[1];
    expect([music?.slider?.step, music?.slider?.disabled, music?.texts[1]?.lines]).toEqual([
      9,
      muted,
      [value],
    ]);
  });

  it.each([
    ["chromiumAndroid", undefined],
    ["chromiumDesktop", undefined],
    ["firefoxAndroid", undefined],
    ["firefoxDesktop", undefined],
    ["ios", "icon-share"],
    ["other", undefined],
    ["safariMac", undefined],
    ["samsungInternet", undefined],
  ] as const)("leads the %s install steps with the art %s", (kind, key) => {
    const steps = { ...installStepsLayout(overlayRegion("home"), 1), kind };
    expect(view({ focus: 2, steps }, true).steps?.icon?.key).toBe(key);
  });

  it("draws only art the HTML interface ships", () => {
    expect(SETTINGS_ART_KEYS.filter((key) => !DOM_ART_KEYS.has(key))).toEqual([]);
  });
});
