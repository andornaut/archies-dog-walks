import { FORM_ROW_MIN_TARGET_CSS_PX } from "@andornaut/game-kit/runtime/ui/formRow";
import { FPS_COUNTER_TEXT } from "@andornaut/game-kit/runtime/ui/fpsCounter";
import type { InstallStepsKind } from "@andornaut/game-kit/runtime/web/pwa/installState";
import { INSTALL_STEPS_TEXT } from "@andornaut/game-kit/runtime/web/pwa/installSteps";
import { SCROLL_RING_ROOM_ATTRIBUTE } from "@andornaut/game-kit/runtime/web/ui/dom/scroller";
import { GRAPHICS_STATUS_CLASSES } from "@andornaut/game-kit/runtime/web/view/dom/graphicsStatus";
import { expect, it, vi } from "vitest";

import { BUILD_LABEL } from "../../buildLabel.ts";
import { gameData, ICON_LABEL_GAP, ROWS_PAGE, SETTINGS_CARD } from "../../data/index.ts";
import { overlayRegion } from "../../home/homeBar.ts";
import {
  installStepsLayout,
  SETTINGS_FIELD_CLEARANCE,
  SETTINGS_NOTE_GAP,
  SETTINGS_ROW,
  SETTINGS_SWITCH_GAP,
  settingsLayout,
} from "../../home/settings.ts";
import { SETTINGS_ICON_INK } from "../../home/settingsFieldFlow.ts";
import {
  SETTING_ROWS,
  type SettingsMeasure,
  settingsNoteLines,
  settingsView,
  settingsWords,
} from "../../home/settingsView.ts";
import { SCREEN_LAYOUT } from "../../layout/screen.ts";
import { DEFAULT_SETTINGS } from "../../save/settings.ts";
import { FakeDocument, type FakeElement, fakeLayer, layerViews } from "../../testing/fakeDom.ts";
import {
  fitInFont,
  fontFileMetrics,
  fontInk,
  fontInkRows,
  gameFont,
} from "../../testing/fontInk.ts";
import { capRows, shownText, WEB_FONT_EM } from "../../ui/dom/pixelLine.ts";
import { REFUSAL_RED } from "../../ui/dom/refusal.ts";
import {
  artPixel,
  deviceX,
  deviceY,
  domScale,
  fontPixel,
  gridRect,
  gridX,
  gridY,
} from "../../ui/domScale.ts";
import { lineInk } from "../../ui/lineInk.ts";
import { modalTitleInk } from "../../ui/modal/titleRole.ts";
import { type DomSettingsInput, showSettings } from "./settings.ts";
import { placeSettingsFields } from "./settingsFields.ts";

vi.mock("../../ui/dom/domCuts.ts", () => ({
  cutDomArt: vi.fn(() => Promise.resolve("blob:cut")),
  cutDomFrames: vi.fn(() => Promise.resolve({ dimmed: {}, lit: {}, urls: ["blob:frame"] })),
}));

const WORDS = settingsWords(gameData.menuText.settings);

function fixture(install = false, width = 360, dpr = 1) {
  const configuredRows = SETTING_ROWS;
  const fonts = { body: fontFileMetrics("font-body"), title: fontFileMetrics("font-title") };
  const measure: SettingsMeasure = {
    ...fonts,
    fitBody: (lines, room, text) => fitInFont("font-body", { lines, scale: 2 }, room, text).lines,
    ink: (_font, scale, text) => ({ left: scale, right: text.length * 6 * scale }),
    inkWidth: (_font, text) => {
      const ink = fontInk("font-title", { scale: 2 }, text.toUpperCase());
      return ink.right - ink.left;
    },
    titleInk: (line: string) => modalTitleInk(gameFont("font-title"), line),
    wrapNote: (_width, text) => [text],
  };
  const layout = settingsLayout(
    fonts,
    configuredRows.map((row) =>
      row.kind === "slider"
        ? { icon: row.icon, kind: "slider" }
        : {
            icon: row.icon,
            kind: row.kind,
            noteLines: settingsNoteLines(measure, WORDS, row).length,
          },
    ),
  );
  const rawView = (steps = false, kind: InstallStepsKind = "ios", settings = DEFAULT_SETTINGS) =>
    settingsView(
      measure,
      {
        art: () => ({ height: 16, width: 16 }),
        buildLabel: BUILD_LABEL,
        installable: install,
        layout,
        rows: configuredRows,
        words: WORDS,
      },
      {
        dim: SCREEN_LAYOUT.screen,
        focus: null,
        pressed: undefined,
        settings,
        steps: steps ? { ...installStepsLayout(overlayRegion("home"), 1), kind } : undefined,
      },
    );
  const doc = new FakeDocument();
  const scale = domScale(dpr, { ...SCREEN_LAYOUT.screen, height: (width * 560) / 360, width });
  const view = (...args: Parameters<typeof rawView>) =>
    placeSettingsFields(
      { fonts: { body: gameFont("font-body"), title: gameFont("font-title") }, scale },
      rawView(...args),
    );
  const { element, layer } = fakeLayer(doc, scale);
  const slide = {
    change: vi.fn<DomSettingsInput["slide"]["change"]>(),
    commit: vi.fn<DomSettingsInput["slide"]["commit"]>(),
  };
  const press = {
    activate: vi.fn<DomSettingsInput["press"]["activate"]>(),
    hold: vi.fn<DomSettingsInput["press"]["hold"]>(),
  };
  const close = vi.fn();
  const graphics = { canvas: new EventTarget(), getContext: vi.fn(() => null) };
  const shown = showSettings(layer, {
    artUrl: (path) => path,
    close,
    closeLabel: gameData.menuText.common,
    closeSteps: vi.fn(),
    fonts: { body: gameFont("font-body"), title: gameFont("font-title") },
    graphics,
    loadSheet: () =>
      Promise.resolve({
        frames: { first: { frame: { h: 16, w: 16, x: 0, y: 0 } } },
        meta: {
          frameTags: ["normal", "disabled", "idle", "off", "on"].map((name) => ({ from: 0, name })),
          size: { h: 16, w: 16 },
        },
      }),
    onFocus: vi.fn(),
    press,
    reducedMotion: () => true,
    slide,
    toGame: (point) => point,
    view: view(),
  });
  return { close, doc, element, graphics, layer, press, scale, shown, slide, view };
}

const pointer = (target: unknown, pointerId: number, x: number, y: number, type: string) => ({
  button: 0,
  clientX: x,
  clientY: y,
  detail: 1,
  pointerId,
  pointerType: "mouse",
  preventDefault: vi.fn(),
  stopImmediatePropagation: vi.fn(),
  target,
  timeStamp: 10,
  type,
});

it("sets a volume through the kit slider's keys and drags, and drops a drag that install steps take over", () => {
  const { doc, element, layer, shown, slide, view } = fixture();
  const row = element.all().find((part) => part.getAttribute("role") === "slider")!;
  expect(row.getAttribute("aria-valuenow")).toBe("9");
  row.fire("keydown", { key: "ArrowRight" });
  expect(slide.change).toHaveBeenCalledExactlyOnceWith("musicVolume", 10);
  slide.change.mockClear();
  row.fire("pointerdown", pointer(row, 1, 10, 10, "pointerdown"));
  expect(slide.change).toHaveBeenCalledExactlyOnceWith("musicVolume", 0);
  shown.update(view(true), null);
  expect(layerViews(element)[0]?.inert).toBe(true);
  doc.fire("pointermove", pointer(row, 1, 300, 10, "pointermove"));
  doc.fire("pointerup", pointer(row, 1, 300, 10, "pointerup"));
  expect(slide.change).toHaveBeenCalledOnce();
  expect(slide.commit).not.toHaveBeenCalled();
  shown.setEnabled(false);
  expect(shown.accepts()).toBe(false);
  shown.update(view(), null);
  expect(shown.accepts()).toBe(false);
  shown.setEnabled(true);
  expect(shown.accepts()).toBe(true);
  shown.destroy();
  expect(layer.input.accepts()).toBe(true);
});

// The words a screen reader reads in node: its text and its children's, in order, but none
// under aria-hidden.
const spokenWords = (node: FakeElement): string =>
  node.getAttribute("aria-hidden") === "true"
    ? ""
    : node.children.length === 0
      ? node.textContent
      : node.children.map(spokenWords).join("");

it.each(
  Object.entries(INSTALL_STEPS_TEXT) as [InstallStepsKind, { steps: string; title: string }][],
)("names the %s install steps' dialog by its title and reads its steps in order", (kind, text) => {
  const { element, shown, view } = fixture(true);
  const current = view(true, kind);
  // The steps wrapped onto two lines, which a screen reader reads as the one sentence.
  const words = text.steps.split(" ");
  const half = Math.ceil(words.length / 2);
  const lines = [words.slice(0, half).join(" "), words.slice(half).join(" ")];
  const steps = { ...current.steps!, steps: { ...current.steps!.steps, lines } };
  shown.update({ ...current, steps }, null);
  // The card's dialog, over the page's.
  const dialog = element
    .all()
    .filter((node) => node.getAttribute("role") === "dialog")
    .at(-1)!;
  const nodes = dialog.all();
  const title = nodes.find((node) => node.id === dialog.getAttribute("aria-labelledby"));
  expect(title?.getAttribute("aria-label")).toBe(text.title);
  const described = nodes.find((node) => node.id === dialog.getAttribute("aria-describedby"));
  expect(described?.tagName).toBe("p");
  expect(spokenWords(described!).trim()).toBe(text.steps);
  shown.destroy();
});

it.each([
  [
    "a muted slider's press",
    "slider",
    (row: FakeElement) => row.fire("pointerdown", pointer(row, 2, 10, 10, "pointerdown")),
  ],
  [
    "a muted slider's step key",
    "slider",
    (row: FakeElement) => row.fire("keydown", { key: "ArrowRight" }),
  ],
  ["a switch row the scene refuses", "switch", undefined],
] as const)(
  "refuses %s with the game's cue on the whole row, leaving its volume",
  (_what, role, act) => {
    const { element, shown, slide, view } = fixture();
    const muted = view();
    shown.update(
      {
        ...muted,
        rows: muted.rows.map((row) =>
          row.slider === undefined ? row : { ...row, slider: { ...row.slider, disabled: true } },
        ),
      },
      null,
    );
    const row = element.all().find((part) => part.getAttribute("role") === role)!;
    if (act === undefined) {
      shown.refuse(
        muted.rows.findIndex(({ kind }) => kind === role),
        true,
      );
    } else {
      expect(row.getAttribute("aria-disabled")).toBe("true");
      act(row);
    }
    expect(slide.change).not.toHaveBeenCalled();
    expect(row.hasAttribute(REFUSAL_RED)).toBe(true);
    expect(row.classList.contains("adw-refusing-still")).toBe(true);
    expect(row.hasAttribute("data-ui-refusal-red")).toBe(false);
    expect(row.children[0]?.className).toBe("adw-framed adw-row-face");
    shown.destroy();
  },
);

it("holds a Settings switch through a touch lost to hiding and flips it once by the kit's click", () => {
  const { close, doc, element, layer, press, shown } = fixture();
  const root = layerViews(element)[0]!;
  const row = element.all().find((part) => part.getAttribute("role") === "switch")!;
  expect([row.tagName, row.getAttribute("aria-checked")]).toEqual(["button", "true"]);
  const target = { key: "muted", kind: "switch" };
  const lost = pointer(row, 31, 10, 10, "pointerdown");
  root.fire("pointerdown", lost);
  row.fire("pointerdown", lost);
  expect(press.hold).toHaveBeenLastCalledWith(target);
  expect(layer.press.canvasAllowed()).toBe(false);
  Object.assign(doc, { hidden: true });
  doc.fire("visibilitychange");
  expect(layer.press.canvasAllowed()).toBe(true);
  expect(press.hold).toHaveBeenLastCalledWith(undefined);
  expect(press.activate).not.toHaveBeenCalled();

  Object.assign(doc, { hidden: false });
  doc.fire("visibilitychange");
  doc.defaultView.fire("focus");
  const fresh = pointer(row, 32, 10, 10, "pointerdown");
  root.fire("pointerdown", fresh);
  row.fire("pointerdown", fresh);
  doc.fire("pointerup", pointer(row, 32, 10, 10, "pointerup"));
  expect(press.hold).toHaveBeenLastCalledWith(undefined);
  row.fire("click", pointer(row, 32, 10, 10, "click"));
  expect(press.activate).toHaveBeenCalledExactlyOnceWith(target);
  const controls = root
    .all()
    .filter(
      (part) =>
        part.tagName === "button" && part.getAttribute("aria-label") === gameData.menuText.pageBack,
    );
  // Back is the page's one leave: no X.
  expect(controls).toHaveLength(1);
  controls.forEach((control, index) => {
    root.fire("pointerdown", pointer(control, 40 + index, 10, 10, "pointerdown"));
    doc.fire("pointerup", pointer(control, 40 + index, 10, 10, "pointerup"));
    const click = pointer(control, 40 + index, 10, 10, "click");
    root.fire("click", click);
    expect(click.stopImmediatePropagation).not.toHaveBeenCalled();
    control.fire("click", click);
    expect(close).toHaveBeenCalledTimes(index + 1);
  });
  shown.destroy();
  expect(layer.press.canvasAllowed()).toBe(true);
});

it("keeps the page's chrome fixed over its native body, which keeps the focus ring's room", () => {
  const { element, shown, view } = fixture(true);
  const current = view();
  const viewport = element.all().find((part) => part.className.includes("adw-settings-rows"))!;
  const lists = element.all().filter((part) => part.classList.contains("adw-form-rows"));
  const last = current.rows.length - 1;
  const rect = { ...current.rowsViewport, height: current.rows[last]!.rect.height };
  const small = { ...current, rowsViewport: rect };
  const footer = element
    .all()
    .find(
      (part) =>
        part.className.includes("adw-button") &&
        part.getAttribute("aria-label") === gameData.menuText.pageBack,
    )!;
  const footerTop = footer.style.top;
  shown.update(small, last);
  // The body takes the rows' view, and Game Kit grows it outward by the focus ring's room.
  expect(viewport.style.height).toBe(`${rect.height}px`);
  expect(viewport.hasAttribute(SCROLL_RING_ROOM_ATTRIBUTE)).toBe(true);
  const content = viewport.children[0]!;
  expect(content.style.height).toBe(
    `${
      placeSettingsFields(
        {
          fonts: { body: gameFont("font-body"), title: gameFont("font-title") },
          scale: domScale(1, SCREEN_LAYOUT.screen),
        },
        small,
      ).rowsContentHeight
    }px`,
  );
  // The overflowing rows show the pages' scrollbar beside the body, in the scrollbar's room.
  const track = element.all().find((part) => part.className === "adw-scroll-track")!;
  const bar = element.all().find((part) => part.children.includes(track))!;
  expect(bar.hidden).toBe(false);
  expect(parseFloat(track.style.left ?? "")).toBeGreaterThan(
    parseFloat(viewport.style.left ?? "") + parseFloat(viewport.style.width ?? ""),
  );
  expect(lists[0]!.style.top).toBe("0px");
  expect(footer.style.top).toBe(footerTop);
  shown.destroy();
});

it("orders Copy, Install and Back and blocks the footer under install steps", async () => {
  const { close, doc, element, graphics, press, shown, view } = fixture(true, 390, 2.625);
  const writeText = vi.fn(() => Promise.resolve());
  Object.assign(doc.defaultView, { navigator: { clipboard: { writeText } } });
  const { rows } = view();
  const elements = element.all();
  const build = elements.find((node) => node.textContent === BUILD_LABEL)!;
  const summary = elements
    .find((node) => node.classList.contains("game-kit-graphics-row"))!
    .children.find((node) => node.getAttribute("role") === "status")!;
  const copy = elements.find((node) => node.classList.contains(GRAPHICS_STATUS_CLASSES.copy))!;
  expect(elements.indexOf(build)).toBeLessThan(elements.indexOf(summary));
  expect(elements.indexOf(summary)).toBeLessThan(elements.indexOf(copy));
  expect(copy.tagName.toLowerCase()).toBe("button");
  expect(copy.classList.contains("adw-standard-button")).toBe(false);
  const back = element
    .all()
    .find((node) => node.getAttribute("aria-label") === gameData.menuText.pageBack)!;
  await vi.waitFor(() => expect(shown.accepts()).toBe(true));
  shown.update(view(), rows.length);
  expect(doc.activeElement).toBe(copy);
  shown.update(view(), rows.length + 1);
  const install = element
    .all()
    .find((node) => node.getAttribute("aria-label") === gameData.menuText.settings.install)!;
  expect(doc.activeElement).toBe(install);
  expect(install.closest(".ui-modal-footer")).toBe(back.closest(".ui-modal-footer"));
  expect(install.closest(".ui-modal-footer")).not.toBeNull();
  install.fire("click", { detail: 0, target: install });
  expect(press.activate).toHaveBeenCalledExactlyOnceWith({ kind: "install" });
  expect(close).not.toHaveBeenCalled();
  shown.update(view(), rows.length + 2);
  expect(doc.activeElement).toBe(back);
  shown.update(view(true), null);
  copy.fire("click", { detail: 0, target: copy });
  install.fire("click", { detail: 0, target: install });
  expect(press.activate).toHaveBeenCalledTimes(1);
  expect(writeText).not.toHaveBeenCalled();
  shown.update(view(), rows.length);
  expect(doc.activeElement).toBe(copy);
  copy.fire("click", { detail: 0, target: copy });
  await vi.waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
  graphics.getContext.mockClear();
  graphics.canvas.dispatchEvent(new Event("webglcontextlost"));
  graphics.canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(graphics.getContext).toHaveBeenCalledTimes(2);
  shown.destroy();
  graphics.canvas.dispatchEvent(new Event("webglcontextrestored"));
  expect(graphics.getContext).toHaveBeenCalledTimes(2);
});

it.each([
  [360, 1, false],
  [360, 1, true],
  [393, 3, false],
  [393, 3, true],
  [575, 1, false],
  [575, 1, true],
  [390, 2.625, false],
  [390, 2.625, true],
] as const)("aligns Settings fields at %i/DPR%f (Install %s)", (width, dpr, install) => {
  for (const alternate of [false, true]) {
    const { element, scale, shown, view: makeView } = fixture(install, width, dpr);
    const view = () =>
      makeView(false, "ios", {
        ...DEFAULT_SETTINGS,
        fpsCounter: alternate,
        muted: alternate,
        reducedMotion: alternate,
      });
    shown.update(view(), null);
    const switches = element.all().filter((part) => part.getAttribute("role") === "switch");
    const views = view().rows.filter(({ kind }) => kind === "switch");
    const pixels = (part: FakeElement, name: string) =>
      Number.parseFloat(part.style.getPropertyValue(name));
    expect(switches).toHaveLength(views.length);
    switches.forEach((row, i) => {
      // These are the dimensions, end margin and stack top consumed by the projected switch CSS.
      const { rect, switch: toggle } = views[i]!;
      expect(row.hasAttribute("data-ui-form-press-dip")).toBe(false);
      const word = shownText("title", toggle!.word);
      const states = row
        .all()
        .filter((part) => part.textContent === word && part.classList.contains("adw-text"));
      expect(states).toHaveLength(1);
      const span = states[0]!;
      expect(span.classList.contains("ui-form-row-state")).toBe(true);
      const switchNode = row.children
        .flatMap((child) => child.all())
        .find((part) => part.classList.contains("ui-switch"))!;
      const right = gridX(scale, rect.x + rect.width - SETTINGS_ROW.pad) - gridX(scale, rect.x);
      const switchRight =
        gridX(scale, rect.x + rect.width - SETTINGS_ROW.pad) -
        gridX(scale, rect.x) -
        pixels(row, "--ui-form-switch-end") +
        Number.parseFloat(switchNode.style.left!);
      const value = row.children.find((part) => part.classList.contains("ui-form-row-value"))!;
      const shift = Number.parseFloat(value.style.top ?? "0");
      const switchBottom =
        pixels(row, "--ui-form-value-offset") + shift + pixels(row, "--ui-switch-height");
      const fontPixel = (Number.parseFloat(span.style.fontSize!) * scale.dpr) / WEB_FONT_EM;
      const capTop =
        switchBottom -
        pixels(row, "--ui-switch-height") +
        Number.parseFloat(span.style.top!) * scale.dpr +
        capRows(gameFont("font-title"), "title") * fontPixel;
      expect(switchRight).toBe(right);
      expect(capTop - switchBottom).toBeCloseTo(deviceY(scale, SETTINGS_SWITCH_GAP));
    });
    const sliders = element.all().filter((part) => part.getAttribute("role") === "slider");
    const sliderViews = view().rows.filter(({ kind }) => kind === "slider");
    sliders.forEach((row, i) => {
      const { rect } = sliderViews[i]!;
      const icon = row.all().find((part) => part.style.backgroundImage === "var(--adw-art-image)")!;
      const track = row.all().find((part) => part.classList.contains("ui-slider-track"))!;
      expect(gridX(scale, rect.x) + pixels(row, "--ui-slider-inset-left")).toBe(gridX(scale, 46));
      const knobInkBottom =
        pixels(row, "--ui-slider-line") +
        pixels(row, "--ui-slider-gap") +
        pixels(row, "--ui-slider-track-top") +
        pixels(row, "--ui-slider-thumb-top") +
        pixels(row, "--ui-slider-thumb-height") +
        Number.parseFloat(track.style.translate!.split(" ")[1]!);
      const valueWord = shownText("title", sliderViews[i]!.texts[1]!.lines[0]!);
      const valueSpan = row
        .all()
        .find((node) => node.textContent === valueWord && node.style.fontSize !== undefined)!;
      const valuePixel = Number.parseFloat(valueSpan.style.fontSize!) / WEB_FONT_EM;
      const valueInk = fontInk("font-title", { scale: valuePixel }, valueWord);
      expect(Number.parseFloat(valueSpan.style.left!) + valueInk.right).toBe(
        gridX(scale, rect.x + rect.width - SETTINGS_ROW.pad) - gridX(scale, rect.x),
      );
      const placedRow = sliderViews[i]!;
      expect(knobInkBottom).toBe(
        deviceY(scale, placedRow.knobY!) + 16 * artPixel(scale) - gridY(scale, rect.y),
      );
      expect(Number.isFinite(Number.parseFloat(icon.style.top!))).toBe(true);
    });
    const painted = view().rows.map((current, i) => {
      const row = element
        .all()
        .filter((node) => ["switch", "slider"].includes(node.getAttribute("role") ?? ""))[i]!;
      const origin = gridY(scale, current.rect.y);
      const intervals: { top: number; bottom: number }[] = [];
      const blocks = row.children.filter((node) => node.classList.contains("adw-lines"));
      current.texts.forEach((text, index) => {
        if (text.anchor !== "ink") {
          return;
        }
        const span = blocks[index]!.children[0]!;
        const pixel = Number.parseFloat(span.style.fontSize!) / WEB_FONT_EM;
        const ink = lineInk(gameFont(`font-${text.font}`), span.textContent ?? "", pixel);
        expect(gridX(scale, current.rect.x) + Number.parseFloat(span.style.left!) + ink.left).toBe(
          deviceX(scale, 46),
        );
      });

      const authored =
        current.kind === "switch"
          ? current.texts.filter((text) => text.anchor !== "inkRight")
          : current.texts;
      authored.forEach((text, n) =>
        blocks[n]!.children.forEach((span) => {
          const font = gameFont(`font-${text.font}`);
          const pixel = Number.parseFloat(span.style.fontSize!) / WEB_FONT_EM;
          const ink = lineInk(font, span.textContent ?? "", pixel);
          const cap =
            origin + Number.parseFloat(span.style.top!) + capRows(font, text.font) * pixel;
          intervals.push({ bottom: cap + ink.bottom, top: cap + ink.top });
        }),
      );
      if (current.kind === "switch") {
        const state = row.all().find((node) => node.classList.contains("ui-form-row-state"))!;
        const value = row.all().find((node) => node.classList.contains("ui-form-row-value"))!;
        const font = gameFont("font-title");
        const pixel = (Number.parseFloat(state.style.fontSize!) * dpr) / WEB_FONT_EM;
        const ink = lineInk(font, state.textContent ?? "", pixel);
        const cap =
          origin +
          pixels(row, "--ui-form-value-offset") +
          Number.parseFloat(value.style.top ?? "0") +
          Number.parseFloat(state.style.top!) * dpr +
          capRows(font, "title") * pixel;
        intervals.push({ bottom: cap + ink.bottom, top: cap + ink.top });
      }
      const icon = row.all().find((part) => part.style.backgroundImage === "var(--adw-art-image)")!;
      const opaque = SETTINGS_ICON_INK[current.icon!.key]!;
      const iconTop =
        origin +
        pixels(
          row,
          row.hasAttribute("data-ui-form-icon-ink")
            ? "--ui-form-icon-top-px"
            : "--ui-form-icon-offset",
        ) +
        Number.parseFloat(icon.style.top!);
      const size = Number.parseFloat(icon.style.height!);
      intervals.push({
        bottom: iconTop + Math.round((opaque.bottom * size) / 16),
        top: iconTop + Math.round((opaque.top * size) / 16),
      });
      const labelTop = intervals[0]!.top;
      expect(pixels(row, "--ui-form-row-height") / scale.dpr).toBeGreaterThanOrEqual(
        FORM_ROW_MIN_TARGET_CSS_PX,
      );
      const noteIndex = current.texts.findIndex((text) => text.font === "body");
      if (noteIndex >= 0) {
        const note = current.texts[noteIndex]!;
        const span = blocks[noteIndex]!.children[0]!;
        const font = gameFont("font-body");
        const pixel = Number.parseFloat(span.style.fontSize!) / WEB_FONT_EM;
        const noteInk = lineInk(font, span.textContent ?? "", pixel);
        const noteTop =
          origin + Number.parseFloat(span.style.top!) + capRows(font, "body") * pixel + noteInk.top;
        expect(noteTop - intervals[0]!.bottom).toBe(deviceY(scale, SETTINGS_NOTE_GAP));
        const stateLeft =
          gridX(scale, current.rect.x + current.rect.width - SETTINGS_ROW.pad) -
          Math.max(
            ...current.switch!.words.map((word) => {
              const ink = lineInk(
                gameFont("font-title"),
                shownText("title", word),
                fontPixel(scale, 2),
              );
              return ink.right - ink.left;
            }),
          );
        blocks[noteIndex]!.children.forEach((line) => {
          const ink = lineInk(font, line.textContent ?? "", pixel);
          expect(
            gridX(scale, current.rect.x) +
              Number.parseFloat(line.style.left!) +
              ink.right +
              deviceY(scale, ICON_LABEL_GAP),
          ).toBeLessThanOrEqual(stateLeft);
        });
        if (current.key === "fpsCounter") {
          expect(note.lines).toHaveLength(width === 390 && dpr === 2.625 ? 1 : 2);
          expect(row.getAttribute("aria-describedby")).toBeTruthy();
          expect(
            row.all().find((node) => node.classList.contains("ui-form-row-note"))!.textContent,
          ).toBe(FPS_COUNTER_TEXT.note);
        }
        if (current.key === "muted") {
          expect(note.lines).toHaveLength(1);
        }
      }
      if (current.kind === "switch") {
        const value = row.children.find((part) => part.classList.contains("ui-form-row-value"))!;
        const top =
          origin +
          pixels(row, "--ui-form-value-offset") +
          Number.parseFloat(value.style.top ?? "0");
        expect(top).toBe(labelTop);
        intervals.push({ bottom: top + pixels(row, "--ui-switch-height"), top });
      } else {
        const track = row.all().find((part) => part.classList.contains("ui-slider-track"))!;
        const top =
          origin +
          pixels(row, "--ui-slider-line") +
          pixels(row, "--ui-slider-gap") +
          pixels(row, "--ui-slider-track-top") +
          pixels(row, "--ui-slider-thumb-top") +
          Number.parseFloat(track.style.translate!.split(" ")[1]!);
        intervals.push({ bottom: top + pixels(row, "--ui-slider-thumb-height"), top });
        expect(intervals[1]!.top).toBe(labelTop);
      }
      return {
        bottom: Math.max(...intervals.map((box) => box.bottom)),
        top: Math.min(...intervals.map((box) => box.top)),
      };
    });
    const rules = element.all().filter((node) => node.classList.contains("adw-separator"));
    expect(
      element.all().filter((node) => node.classList.contains("ui-form-row-divider")),
    ).toHaveLength(0);
    const clearances = rules.flatMap((rule, i) => {
      const top = gridY(scale, view().rowsViewport.y) + Number.parseFloat(rule.style.top!);
      return [
        top - painted[i]!.bottom,
        painted[i + 1]!.top - top - Number.parseFloat(rule.style.height!),
      ];
    });
    expect(new Set(clearances).size).toBe(1);
    const list = element.all().find((node) => node.classList.contains("adw-form-rows"))!;
    expect(list.style.getPropertyValue("--ui-form-icon-text-gap")).toBe("8");
    expect(list.style.getPropertyValue("--ui-form-row-column-gap")).toBe("4");
    // The preferred clearance, or narrower where the rows need it to fit (settings.test.ts).
    expect(clearances[0]).toBeGreaterThan(0);
    expect(clearances[0]).toBeLessThanOrEqual(deviceY(scale, SETTINGS_FIELD_CLEARANCE));
    expect(view().rowsContentHeight).toBeLessThanOrEqual(view().rowsViewport.height);
    shown.destroy();
  }
});

it.each([
  [575, 1],
  [390, 2.625],
  [360, 1],
])("centres each projected metadata line over Back at width %i and DPR %f", (width, dpr) => {
  const { element, scale, shown, view } = fixture(false, width, dpr);
  const current = view();
  const label = element.all().find((node) => node.textContent === current.build.text)!;
  const graphics = element.all().find((node) => node.classList.contains("adw-settings-graphics"))!;
  const summary = element.all().find((node) => node.getAttribute("role") === "status")!;
  const pixel = Number.parseFloat(graphics.style.fontSize!) / 8;
  const bounds = (node: typeof label) => {
    const ink = fontInk("font-body", { scale: 1 }, node.textContent ?? "");
    const left = Number.parseFloat(graphics.style.left!) + Number.parseFloat(node.style.left!);
    return { left: left + ink.left * pixel, right: left + ink.right * pixel };
  };
  const top = (node: typeof label) => Number.parseFloat(node.style.top!);
  const buildRows = fontInkRows("font-body", { scale: pixel }, label.textContent ?? "");
  const summaryRows = fontInkRows("font-body", { scale: pixel }, summary.textContent ?? "");
  expect(top(summary) + summaryRows.top - top(label) - buildRows.bottom).toBe(
    deviceY(scale, ROWS_PAGE.bodyFoot),
  );
  const buildInk = bounds(label);
  const summaryInk = bounds(summary);
  const footer = gridRect(scale, current.page.back.rect);
  for (const ink of [buildInk, summaryInk]) {
    expect(
      Math.abs((ink.left + ink.right) / 2 - footer.left - footer.width / 2),
    ).toBeLessThanOrEqual(artPixel(scale) / 2 + 0.5);
  }
  shown.destroy();
});

it.each([
  [360, 2],
  [412, 2.625],
  [390, 3],
])(
  "places every row through one kit list at its view's place at width %i and DPR %f",
  (width, dpr) => {
    const { element, scale, shown, view } = fixture(true, width, dpr);
    const { rows, rowsViewport } = view();
    const lists = element.all().filter((part) => part.classList.contains("adw-form-rows"));
    const rowElements = element.all().filter((part) => part.classList.contains("adw-row"));
    expect(lists).toHaveLength(1);
    const [list] = lists;
    expect(list!.children.map((row) => rows[rowElements.indexOf(row)]!.key)).toEqual(
      rows.map(({ key }) => key),
    );
    expect(rows.at(-1)?.key).toBe("fpsCounter");
    expect([list!.style.left, list!.style.top]).toEqual([
      `${gridX(scale, rows[0]!.rect.x) - gridX(scale, rowsViewport.x)}px`,
      `${gridY(scale, rows[0]!.rect.y) - gridY(scale, rowsViewport.y)}px`,
    ]);
    // Each row's track is its pitch to the next on the grid, the last its own height.
    expect(list!.style.getPropertyValue("--ui-form-rows")).toBe(
      rows
        .map(({ rect }, i) => {
          const next = rows[i + 1]?.rect.y ?? rect.y + rect.height;
          return `${gridY(scale, next) - gridY(scale, rect.y)}px`;
        })
        .join(" "),
    );
    shown.destroy();
  },
);

it.each([
  [575, 1],
  [390, 2.625],
])(
  "matches and centres the projected Install icon and word at width %i and DPR %f",
  async (width, dpr) => {
    const { element, scale, shown, view } = fixture(true, width, dpr);
    await Promise.resolve();
    const { label: word, rect } = view().install!;
    const label = element
      .all()
      .find(
        (part) =>
          part.textContent === shownText("title", word) && part.classList.contains("adw-text"),
      )!;
    const button = element.all().find((part) => part.getAttribute("aria-label") === word)!;
    const face = button.all().find((part) => part.classList.contains("adw-standard-button-face"))!;
    const icon = face.all().find((part) => part.classList.contains("adw-art"))!;
    const font = gameFont("font-title");
    const px = (part: FakeElement, key: string) => Number.parseFloat(part.style[key]!);
    const pixel = px(label, "fontSize") / WEB_FONT_EM;
    const ink = fontInk("font-title", { scale: 1 }, shownText("title", word));
    const start = px(label, "left") + ink.left * pixel;
    const end = px(label, "left") + ink.right * pixel;
    const faceWidth = px(face, "width");
    expect(faceWidth).toBeGreaterThan(end);
    const position = (control: FakeElement, name: string) =>
      Number.parseFloat(control.style.getPropertyValue(`--ui-action-${name}`));
    const back = element
      .all()
      .find((node) => node.getAttribute("aria-label") === gameData.menuText.pageBack)!;
    const backRect = view().page.back.rect;
    expect(position(button, "height")).toBe(
      gridY(scale, rect.y + rect.height) - gridY(scale, rect.y),
    );
    expect(position(back, "x") - position(button, "x") - position(button, "width")).toBe(
      gridX(scale, backRect.x) - gridX(scale, rect.x + rect.width),
    );
    expect(start - px(icon, "left") - px(icon, "width")).toBeCloseTo(
      SETTINGS_CARD.installGap * scale.unit * dpr,
    );
    expect((px(icon, "left") + end) / 2).toBeCloseTo(faceWidth / 2);
    expect(px(icon, "height")).toBeCloseTo(fontFileMetrics("font-title").capHeight * pixel);
    expect(px(icon, "top")).toBeCloseTo(px(label, "top") + capRows(font, "title") * pixel);
    shown.destroy();
  },
);

it("shows the selected manual-copy field in the same footer and restores Copy on blur", async () => {
  const { doc, element, shown, view } = fixture(false, 360, 1);
  Object.assign(doc.defaultView, {
    navigator: { clipboard: { writeText: vi.fn(() => Promise.reject(new Error("Denied"))) } },
  });
  await vi.waitFor(() => expect(shown.accepts()).toBe(true));
  const copy = element.all().find((node) => node.classList.contains(GRAPHICS_STATUS_CLASSES.copy))!;
  shown.update(view(), view().rows.length);
  copy.fire("click", { detail: 0, target: copy });
  const manual = element.all().find((node) => node.tagName.toLowerCase() === "textarea")!;
  await vi.waitFor(() => expect(manual.hidden).toBe(false));
  expect(manual.style.height).toBe("48px");
  shown.update(view(), view().rows.length);
  expect(doc.activeElement).toBe(manual);
  manual.fire("blur", {});
  expect(manual.hidden).toBe(true);
  shown.update(view(), view().rows.length);
  expect(doc.activeElement).toBe(copy);
  shown.destroy();
});

it.each([
  [360, 1],
  [390, 2.625],
  [575, 1],
])(
  "keeps the FPS face and changing state ink on the same fixed right edge at %i/DPR%f",
  async (width, dpr) => {
    const { element, shown, view } = fixture(false, width, dpr);
    await vi.waitFor(() => expect(shown.accepts()).toBe(true));
    const row = element
      .all()
      .filter((node) => node.getAttribute("role") === "switch")
      .at(-1)!;
    const toggle = row.all().find((node) => node.classList.contains("ui-switch"))!;
    const facePositions = [];
    const inkEdges: number[] = [];
    for (const fpsCounter of [false, true, false]) {
      const current = view(false, "ios", { ...DEFAULT_SETTINGS, fpsCounter });
      shown.update(current, null);
      const word = shownText(
        "title",
        fpsCounter ? gameData.menuText.settings.shown : gameData.menuText.settings.hidden,
      );
      const span = row
        .all()
        .find((node) => node.textContent === word && node.style.fontSize !== undefined)!;
      const pixel = (Number.parseFloat(span.style.fontSize!) * dpr) / WEB_FONT_EM;
      const ink = fontInk("font-title", { scale: pixel }, word);
      inkEdges.push(Number.parseFloat(span.style.left!) * dpr + ink.right);
      facePositions.push(toggle.style.left);
    }
    expect(new Set(facePositions).size).toBe(1);
    expect(inkEdges[1]).toBeCloseTo(inkEdges[0]!);
    expect(inkEdges[2]).toBeCloseTo(inkEdges[0]!);
    shown.destroy();
  },
);
