import type { BitmapFont } from "@andornaut/game-kit/runtime/text/bitmapFont";
import {
  GRAPHICS_STATUS_CLASSES,
  mountGraphicsStatus,
} from "@andornaut/game-kit/runtime/web/view/dom/graphicsStatus";

import { MIN_PRESS, SCREEN_CONFIG } from "../../data/index.ts";
import {
  bindGameHoldAction,
  type DomPart,
  type DomTextLine,
  placeBox,
  setFocusRingBox,
  WEB_FONT_EM,
} from "../../ui/dom/index.ts";
import {
  artPixel,
  deviceY,
  fontPixel,
  gridRect,
  gridY,
  MODAL,
  PAGE_LAYOUT,
  ROWS_PAGE_LAYOUT,
  TEXT_SCALE,
} from "../../ui/index.ts";
import { graphicsFooterPlacement, graphicsTextInk } from "./settingsGraphicsLayout.ts";
import type { DomSettingsInput } from "./settingsTypes.ts";

// The footer's build label, graphics status and Copy diagnostics, the kit's underlined text action,
// placed over the full copy target with its label's ink where the footer's layout puts it. Copy
// is bound root-free, so it acts only while the page's action root admits it.
export function settingsGraphics(
  doc: Document,
  graphics: DomSettingsInput["graphics"],
  viewport: () => DomSettingsInput["view"]["graphicsViewport"],
  version: {
    readonly build: HTMLElement;
    readonly font: BitmapFont;
    readonly text: () => DomTextLine;
  },
): DomPart & { readonly controls: readonly HTMLElement[]; dispose(): void } {
  const element = doc.createElement("div");
  element.className = "adw-settings-graphics adw-framed adw-font-body";
  let lastScale: Parameters<DomPart["place"]>[0] | undefined;
  const status = mountGraphicsStatus(
    {
      bindHoldAction: bindGameHoldAction,
      build: version.build,
      getContext: graphics.getContext,
    },
    element,
  );
  const { copy, feedback, manual, summary } = status;
  const row = status.element.querySelector<HTMLElement>(`.${GRAPHICS_STATUS_CLASSES.row}`)!;
  const restore = () => {
    manual.hidden = true;
    feedback.textContent = "";
  };
  manual.addEventListener("blur", restore);
  const place = (scale: Parameters<DomPart["place"]>[0]) => {
    lastScale = scale;
    const rect = viewport();
    placeBox(scale, { x: 0, y: 0 }, element, rect);
    const box = gridRect(scale, rect);
    const pixel = fontPixel(scale, TEXT_SCALE);
    manual.style.height = `${gridY(scale, MIN_PRESS)}px`;
    const ink = {
      build: graphicsTextInk(version.font, pixel, version.text().text),
      copy: graphicsTextInk(version.font, pixel, copy.textContent ?? ""),
      summary: graphicsTextInk(version.font, pixel, summary.textContent ?? ""),
    };
    const foot =
      gridY(scale, SCREEN_CONFIG.height) -
      gridY(scale, PAGE_LAYOUT.back.y + PAGE_LAYOUT.back.height);
    const underline = 2 * pixel;
    const placed = graphicsFooterPlacement(
      {
        bottom: box.height,
        foot,
        gap: deviceY(scale, ROWS_PAGE_LAYOUT.bodyFoot),
        target: gridY(scale, MIN_PRESS),
        underline,
        width: box.width,
      },
      ink,
    );
    element.style.fontSize = `${WEB_FONT_EM * pixel}px`;
    element.style.lineHeight = `${version.font.lineHeight * pixel}px`;
    row.style.height = `${box.height}px`;
    for (const [part, at] of [
      [version.build, placed.build],
      [summary, placed.summary],
    ] as const) {
      Object.assign(part.style, {
        fontSize: "inherit",
        left: `${at.left}px`,
        lineHeight: "inherit",
        position: "absolute",
        top: `${at.top}px`,
      });
    }
    const width = Math.max(
      gridY(scale, MIN_PRESS),
      ink.copy.width + 2 * MODAL.pad * artPixel(scale),
    );
    const left = (box.width - width) / 2;
    Object.assign(copy.style, {
      height: `${placed.copyTarget.height}px`,
      left: `${left}px`,
      paddingLeft: `${placed.copy.left - left}px`,
      paddingTop: `${placed.copy.top - placed.copyTarget.top}px`,
      position: "absolute",
      top: `${placed.copyTarget.top}px`,
      width: `${width}px`,
    });
    // The focus ring rings the link's ink and underline, an art pixel clear of them on every
    // side, not its taller press area.
    const clear = artPixel(scale);
    setFocusRingBox(
      { height: placed.copyTarget.height, width },
      {
        height: ink.copy.bottom - ink.copy.top + underline + 2 * clear,
        left: placed.copy.left + ink.copy.left - left - clear,
        top: placed.copy.top + ink.copy.top - placed.copyTarget.top - clear,
        width: ink.copy.width + 2 * clear,
      },
      copy,
    );
  };
  const refresh = () => {
    status.refresh();
    if (lastScale !== undefined) {
      place(lastScale);
    }
  };
  const events = ["webglcontextlost", "webglcontextrestored"];
  for (const event of events) {
    graphics.canvas.addEventListener(event, refresh);
  }
  return {
    get controls() {
      return [manual.hidden ? copy : manual];
    },
    dispose() {
      for (const event of events) {
        graphics.canvas.removeEventListener(event, refresh);
      }
      manual.removeEventListener("blur", restore);
      status.dispose();
    },
    element,
    place,
  };
}
