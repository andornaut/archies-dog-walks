import { mountGraphicsStatus } from "@andornaut/game-kit/runtime/web/view/graphicsStatus";

import { MIN_PRESS } from "../../data/index.ts";
import {
  bindPanelFeedback,
  createGameButton,
  type DomPart,
  type PanelPress,
  placeBox,
  WEB_FONT_EM,
} from "../../ui/dom/index.ts";
import {
  ACTION_LABEL_SCALE,
  artPixel,
  fontPixel,
  gridY,
  MODAL,
  TEXT_SCALE,
} from "../../ui/index.ts";
import type { DomSettingsInput } from "./settingsTypes.ts";

export function settingsGraphics(
  doc: Document,
  { accepts, burst }: Omit<PanelPress, "press">,
  graphics: DomSettingsInput["graphics"],
  viewport: () => DomSettingsInput["view"]["graphicsViewport"],
): DomPart & { readonly controls: readonly HTMLElement[]; activate(): void; dispose(): void } {
  const element = doc.createElement("div");
  element.className = "adw-settings-graphics adw-framed adw-font-body";
  let copyButton: HTMLButtonElement | undefined;
  const status = mountGraphicsStatus(
    {
      createCopyAction: (action) => {
        const view = createGameButton(doc, {
          appearance: { className: "adw-settings-copy", role: "secondary" },
          content: { kind: "text", label: action.label },
          getAction: () => (accepts() ? { activate: action.activate } : null),
        });
        copyButton = view.element;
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
  const manual = status.element.querySelector("textarea");
  const events = ["webglcontextlost", "webglcontextrestored"];
  for (const event of events) {
    graphics.canvas.addEventListener(event, status.refresh);
  }
  return {
    activate: () => copyButton?.click(),
    get controls() {
      return [copyButton, manual?.hidden === false ? manual : undefined].filter(
        (control) => control !== undefined,
      );
    },
    dispose() {
      for (const event of events) {
        graphics.canvas.removeEventListener(event, status.refresh);
      }
      status.dispose();
    },
    element,
    place(scale) {
      placeBox(scale, { x: 0, y: 0 }, element, viewport());
      element.style.fontSize = `${WEB_FONT_EM * fontPixel(scale, TEXT_SCALE)}px`;
      element.style.setProperty(
        "--adw-settings-copy-font",
        `${WEB_FONT_EM * fontPixel(scale, ACTION_LABEL_SCALE)}px`,
      );
      element.style.setProperty("--adw-settings-copy-height", `${gridY(scale, MIN_PRESS)}px`);
      element.style.setProperty("--adw-settings-copy-pad", `${MODAL.pad * artPixel(scale)}px`);
    },
  };
}
