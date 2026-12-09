import "@andornaut/game-kit/runtime/web/ui/dom/slider.css";

import { fontMetrics } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { createFormRows } from "@andornaut/game-kit/runtime/web/ui/dom/formRow";
import { bindScroller } from "@andornaut/game-kit/runtime/web/ui/dom/scroller";

import { type DomPage, showPage } from "../../home/dom/index.ts";
import { settingsFormRows } from "../../home/index.ts";
import { listScroll, scrollToShow } from "../../input/index.ts";
import {
  addTapBurst,
  createContentSeparator,
  createTextLine,
  cutFrameProperties,
  type DomPart,
  type DomQuestionPanel,
  placeFormRows,
  placeRingRoom,
  ringOuter,
  switchFrames,
  type UiLayer,
} from "../../ui/dom/index.ts";
import { artPixel, deviceY, gridX, gridY } from "../../ui/index.ts";
import { placeSettingsFields } from "./settingsFields.ts";
import { settingsGraphics } from "./settingsGraphics.ts";
import { installPart, showSteps } from "./settingsInstall.ts";
import { rowPart, SLIDER_FRAMES } from "./settingsRow.ts";
import type { DomSettings, DomSettingsInput } from "./settingsTypes.ts";

export type { DomSettings, DomSettingsInput } from "./settingsTypes.ts";

// The Settings page in HTML over the canvas, on the page template (showPage): its title, its
// form rows fitted in the page body, then the fixed version, graphics diagnostics and footer
// actions. A switch row is Game Kit's form
// row and a volume row its slider, in one kit form row list
// that places every row and its icon, switch, face and lane on the art-pixel grid; the kit owns
// their roles, activation, slider keys (the arrows, Home and End) and drags, and draws the
// switch's and slider's frames by their state. The game draws each row's face and text.
// Activations, volumes and a held switch's press go to the scene, which keeps the settings and the
// keyboard's focus; every other key goes through to it, which moves its focus and the page's with
// it. The install steps' card opens over the page as a modal.

// The Settings page in layer, shown and its dialog focused.
export function showSettings(layer: UiLayer, input: DomSettingsInput): DomSettings {
  const doc = layer.element.ownerDocument;
  let source = input.view;
  let current = placeSettingsFields({ fonts: input.fonts, scale: layer.scale() }, source);
  const burst = (event: PointerEvent) =>
    addTapBurst(layer, input.toGame({ x: event.clientX, y: event.clientY }));
  const viewport = doc.createElement("div");
  viewport.className = "adw-settings-rows adw-framed";
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", input.view.page.title.map(({ text }) => text).join(" "));
  Object.assign(viewport.style, { scrollbarWidth: "none" });
  // Game Kit marks the list while it overflows, so a row the focus scrolls to keeps its ring.
  const scroller = bindScroller({}, viewport);
  const content = doc.createElement("div");
  content.className = "adw-framed";
  viewport.append(content);
  const rows = current.rows.map((_, i) =>
    rowPart(
      layer,
      input,
      () => current,
      () => page,
      i,
      burst,
    ),
  );
  // One kit list places every row: a switch row at its own height, a slider row at its
  // slider's.
  const rowList = createFormRows(
    doc,
    settingsFormRows(fontMetrics(input.fonts.title), current.rows[0]!.rect.height),
    { className: "adw-framed adw-form-rows" },
  );
  rowList.element.append(...rows.map((row) => row.element));
  const art = Promise.all([
    switchFrames(doc, input, rowList.element),
    cutFrameProperties(doc, input, content, SLIDER_FRAMES),
  ]);
  const separators = current.separators.map(() => createContentSeparator(doc));
  const build = createTextLine(doc, current.build);
  content.append(rowList.element, ...separators);
  const revealRow = (index: number | undefined) => {
    const row = index === undefined ? undefined : current.rows[index];
    if (row === undefined) {
      return;
    }
    // The row with its focus ring, inside the list's clip grown to hold the ring.
    const scale = layer.scale();
    const ring = ringOuter(row.rect);
    const outer = ringOuter(current.rowsViewport);
    const top = gridY(scale, ring.y) - gridY(scale, outer.y);
    const bottom = gridY(scale, ring.y + ring.height) - gridY(scale, outer.y);
    const height = gridY(scale, outer.y + outer.height) - gridY(scale, outer.y);
    // The browser clamps scrollTop to the body's own scroll range.
    const scroll = listScroll(Number.POSITIVE_INFINITY, viewport.scrollTop || 0);
    viewport.scrollTop = scrollToShow({ height, y: 0 }, { height: bottom - top, y: top }, scroll).y;
  };
  const list: DomPart = {
    controls: rows.map((row) => row.element),
    element: viewport,
    place: (scale) => {
      current = placeSettingsFields({ fonts: input.fonts, scale }, source);
      placeRingRoom(
        scale,
        { clip: viewport, content },
        current.rowsViewport,
        gridY(scale, current.rowsViewport.y + current.rowsContentHeight) -
          gridY(scale, current.rowsViewport.y),
      );
      const { placed } = placeFormRows(scale, current.rowsViewport, rowList, {
        rect: current.rows[0]!.rect,
        rows: current.rows.map((row, i) => ({
          element: rows[i]!.element,
          ...(i === 0
            ? {}
            : {
                gap: row.rect.y - current.rows[i - 1]!.rect.y - current.rows[i - 1]!.rect.height,
              }),
          height: row.rect.height,
        })),
      });
      rows.forEach((row, index) => row.place(scale, placed.rows[index]!));
      separators.forEach((element, index) => {
        const rect = current.separators[index];
        if (rect !== undefined) {
          Object.assign(element.style, {
            height: `${artPixel(scale)}px`,
            left: `${gridX(scale, rect.x) - gridX(scale, current.rowsViewport.x)}px`,
            top: `${deviceY(scale, rect.y) - gridY(scale, current.rowsViewport.y)}px`,
            width: `${gridX(scale, rect.x + rect.width) - gridX(scale, rect.x)}px`,
          });
        }
      });
      scroller.fit();
    },
    ready: Promise.all([...rows.map((row) => row.ready), art]).then((urls) => urls.flat(2)),
  };
  const graphics = settingsGraphics(doc, input.graphics, () => current.graphicsViewport, {
    build,
    font: input.fonts.body,
    text: () => current.build,
  });
  const install =
    current.install === undefined
      ? undefined
      : installPart(layer, input, () => page, burst, current.install);
  const footerControls = () => [...graphics.controls, ...(install?.controls ?? [])];
  const page: DomPage = showPage(layer, {
    back: input.close,
    chrome: current.page,
    fonts: input.fonts,
    ...(install === undefined ? {} : { footerPart: install }),
    list: {
      clip: viewport,
      part: list,
      scroll: () => ({
        contentHeight: current.rowsContentHeight,
        viewport: current.rowsViewport,
      }),
    },
    onFocus: (index) => {
      revealRow(index);
      input.onFocus(index ?? null);
    },
    overlays: [graphics],
    toGame: input.toGame,
  });
  let steps: DomQuestionPanel | undefined;
  let shown = true;
  let enabled = true;
  let inert = false;
  let dimmed = false;
  return {
    accepts: () => (steps ?? page).accepts(),
    activateFooter(index) {
      if (!page.accepts()) {
        return;
      }
      const controls = footerControls();
      if (index === controls.length) {
        input.close();
      } else if (controls[index]?.tagName.toLowerCase() === "button") {
        controls[index].click();
      }
    },
    capture: () => (steps ?? page).capture(),
    destroy() {
      for (const row of rows) {
        row.destroy();
      }
      steps?.destroy();
      graphics.dispose();
      install?.dispose();
      scroller.dispose();
      page.destroy();
    },
    footerControlCount: () => footerControls().length + 1,
    installFocusIndex: () =>
      install === undefined ? undefined : current.rows.length + graphics.controls.length,
    refuse(index, reducedMotion) {
      rows[index]?.refuse(reducedMotion);
    },
    setDimmed(value) {
      dimmed = value;
      page.setDimmed(value || steps !== undefined);
      steps?.setDimmed(value);
    },
    setEnabled(value) {
      enabled = value;
      page.setEnabled(value);
      steps?.setEnabled(value);
    },
    setInert(value) {
      inert = value;
      page.setInert(value);
      steps?.setInert(value);
    },
    setShown(show) {
      shown = show;
      page.setShown(show);
      steps?.setShown(show);
    },
    update(view, focus) {
      source = view;
      const scale = layer.scale();
      list.place(scale);
      graphics.place(scale);
      page.follow();
      page.setDimmed(dimmed || view.steps !== undefined);
      if (view.steps !== undefined && steps === undefined) {
        steps = showSteps(layer, input, view.steps);
        steps.setEnabled(enabled);
        steps.setInert(inert);
        steps.setDimmed(dimmed);
        steps.setShown(shown);
      } else if (view.steps === undefined && steps !== undefined) {
        steps.destroy();
        steps = undefined;
        page.setShown(shown);
        page.setDimmed(dimmed);
      }
      if (steps === undefined) {
        revealRow(focus ?? undefined);
        page.focusControl(focus ?? undefined);
      }
    },
  };
}
