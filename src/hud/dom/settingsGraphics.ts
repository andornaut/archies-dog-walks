import type { BitmapFont } from "@andornaut/game-kit/runtime/text/bitmapFont";
import { mountGraphicsStatus } from "@andornaut/game-kit/runtime/web/view/graphicsStatus";

import { MIN_PRESS, SCREEN_CONFIG } from "../../data/index.ts";
import {
  bindPanelFeedback,
  createGameButton,
  type DomPart,
  type DomTextLine,
  type PanelPress,
  placeBox,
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

export function settingsGraphics(
  doc: Document,
  { accepts, burst }: Omit<PanelPress, "press">,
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
  let copyButton: HTMLButtonElement | undefined;
  let copyLabel: HTMLElement | undefined;
  let lastScale: Parameters<DomPart["place"]>[0] | undefined;
  const status = mountGraphicsStatus(
    {
      createCopyAction: (action) => {
        const view = createGameButton(doc, {
          appearance: { className: "adw-settings-copy", role: "secondary" },
          content: { kind: "text", label: action.label },
          getAction: () => (accepts() ? { activate: action.activate } : null),
          skin: "authored",
        });
        copyButton = view.element;
        copyLabel = view.face.querySelector<HTMLElement>(".ui-control-label") ?? undefined;
        const stopFeedback = bindPanelFeedback(view, { accepts, burst });
        return {
          dispose() {
            stopFeedback();
            view.dispose();
          },
          element: view.element,
        };
      },
      getContext: graphics.getContext,
    },
    element,
  );
  const row = status.element.querySelector<HTMLElement>(".game-kit-graphics-row")!;
  const summary = [...row.children].find(
    (child) => child.getAttribute("role") === "status",
  ) as HTMLElement;
  row.prepend(version.build);
  const manual = status.element.querySelector("textarea");
  const feedback = status.element.children[1] as HTMLElement;
  const restore = () => {
    if (manual !== null) {
      manual.hidden = true;
    }
    feedback.textContent = "";
  };
  manual?.addEventListener("blur", restore);
  const place = (scale: Parameters<DomPart["place"]>[0]) => {
    lastScale = scale;
    const rect = viewport();
    placeBox(scale, { x: 0, y: 0 }, element, rect);
    const box = gridRect(scale, rect);
    const pixel = fontPixel(scale, TEXT_SCALE);
    if (manual !== null) {
      manual.style.height = `${gridY(scale, MIN_PRESS)}px`;
    }
    const ink = {
      build: graphicsTextInk(version.font, pixel, version.text().text),
      copy: graphicsTextInk(version.font, pixel, copyLabel?.textContent ?? ""),
      summary: graphicsTextInk(version.font, pixel, summary.textContent ?? ""),
    };
    const foot =
      gridY(scale, SCREEN_CONFIG.height) -
      gridY(scale, PAGE_LAYOUT.back.y + PAGE_LAYOUT.back.height);
    const placed = graphicsFooterPlacement(
      {
        bottom: box.height,
        foot,
        gap: deviceY(scale, ROWS_PAGE_LAYOUT.bodyFoot),
        target: gridY(scale, MIN_PRESS),
        underline: 2 * pixel,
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
    if (copyButton !== undefined && copyLabel !== undefined) {
      const width = Math.max(
        gridY(scale, MIN_PRESS),
        ink.copy.width + 2 * MODAL.pad * artPixel(scale),
      );
      const left = (box.width - width) / 2;
      Object.assign(copyButton.style, {
        height: `${placed.copyTarget.height}px`,
        left: `${left}px`,
        position: "absolute",
        top: `${placed.copyTarget.top}px`,
        width: `${width}px`,
      });
      Object.assign(copyLabel.style, {
        left: `${placed.copy.left - left}px`,
        position: "absolute",
        top: `${placed.copy.top - placed.copyTarget.top}px`,
        whiteSpace: "pre",
      });
      copyLabel.style.setProperty("--adw-copy-underline-top", `${ink.copy.bottom + pixel}px`);
      copyLabel.style.setProperty("--adw-copy-underline-left", `${ink.copy.left}px`);
      copyLabel.style.setProperty("--adw-copy-underline-width", `${ink.copy.width}px`);
      copyLabel.style.setProperty("--adw-copy-underline-height", `${pixel}px`);
    }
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
      return [manual?.hidden === false ? manual : copyButton].filter(
        (control) => control !== undefined,
      );
    },
    dispose() {
      for (const event of events) {
        graphics.canvas.removeEventListener(event, refresh);
      }
      manual?.removeEventListener("blur", restore);
      status.dispose();
    },
    element,
    place,
  };
}
