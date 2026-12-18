import type { Point } from "@andornaut/game-kit/runtime/rect";
import { foregroundKeyAction } from "@andornaut/game-kit/runtime/ui/focusKeys";
import { cssImageUrls } from "@andornaut/game-kit/runtime/web/ui/dom/imageReady";

import { SCREEN_CONFIG } from "../../data/index.ts";
import { isConfirmKey, nativeButtonKeyAllowed } from "../../input/index.ts";
import { artPixel, deviceX, deviceY, type DomScale, gridTransform } from "../index.ts";
import { registerGameDialog } from "./actionBinding.ts";
import { setBox } from "./pixelLine.ts";
import type { UiLayer } from "./uiLayer.ts";

// art: fx-tap's side.
const BURST_SIDE = 16;

// fx-tap's burst over every panel (burstHost), centred on a game point where a press landed.
export function addTapBurst(layer: UiLayer, at: Point): void {
  const element = layer.element.ownerDocument.createElement("span");
  element.className = "adw-burst";
  const scale = layer.scale();
  const side = BURST_SIDE * artPixel(scale);
  setBox(element, {
    height: side,
    left: deviceX(scale, at.x) - side / 2,
    top: deviceY(scale, at.y) - side / 2,
    width: side,
  });
  element.style.setProperty("--adw-burst", `${side}px`);
  element.addEventListener("animationend", () => element.remove());
  burstHost(layer, scale).append(element);
}

// Each layer's root for tap bursts: over every panel, laid out in device pixels as a panel is,
// so a burst plays on while a panel under it is drawn again, as the canvas's burst scene does.
const burstHosts = new WeakMap<HTMLElement, HTMLElement>();

function burstHost(layer: UiLayer, scale: DomScale): HTMLElement {
  let host = burstHosts.get(layer.element);
  if (host === undefined) {
    host = layer.element.ownerDocument.createElement("div");
    host.className = "adw-dialog adw-passive adw-bursts";
    host.setAttribute("aria-hidden", "true");
    burstHosts.set(layer.element, host);
  }
  host.style.width = `${deviceX(scale, SCREEN_CONFIG.width)}px`;
  host.style.height = `${deviceY(scale, SCREEN_CONFIG.height)}px`;
  host.style.transform = gridTransform(scale);
  // Last, so over every panel.
  layer.element.append(host);
  return host;
}

// The dialog's keys on the Kit foreground router, over the page surfaces while it owns the
// keyboard: the arrows, W/A/S/D and H/J/K/L move the focus among the visible focusables in order,
// round from the last to the first, Tab and Shift+Tab do so too and stay in the dialog, and
// Escape clicks its dismiss control. Enter and Space press the focused button natively, and the
// scene under never hears them. Keys while the focus is in another root stay with that root.
export function bindDialogKeys(
  input: {
    readonly accepts: () => boolean;
    readonly directionKeys?: boolean;
    readonly dismissControl?: () => HTMLElement | undefined;
    readonly focusables: () => readonly HTMLElement[];
    readonly ownsKeyboard?: () => boolean;
  },
  dialog: HTMLElement,
): () => void {
  const doc = dialog.ownerDocument;
  const { accepts, focusables } = input;
  const visible = () =>
    focusables().filter(
      (control) =>
        !control.hidden &&
        control.closest?.("[hidden]") == null &&
        (control.tagName.toLowerCase() !== "button" || control.tabIndex >= 0),
    );
  const elsewhere = () => {
    const focused = doc.activeElement;
    return focused !== null && focused !== doc.body && !dialog.contains(focused);
  };
  const dismissControl = () => {
    const control = input.dismissControl?.();
    return control?.isConnected === true ? control : undefined;
  };
  const unregister = registerGameDialog(
    {
      active: () => input.ownsKeyboard?.() ?? accepts(),
      dismiss: () => {
        const control = dismissControl();
        return control === undefined
          ? null
          : { activate: () => control.click(), available: accepts, element: control };
      },
      // A dismiss control outside the dialog, such as a page's Back, still belongs to it.
      get live() {
        const control = dismissControl();
        return control === undefined || dialog.contains(control) ? [] : [control];
      },
      preserveKey: (event) => {
        if (event.key === "Escape") {
          return false;
        }
        const step = foregroundKeyAction(event.key, event.shiftKey);
        return (
          elsewhere() ||
          (input.directionKeys !== true &&
            event.key !== "Tab" &&
            (step === "next" || step === "previous"))
        );
      },
      ready: accepts,
      tabTargets: visible,
      targets: () => visible().filter((control) => control.getAttribute("role") !== "region"),
    },
    dialog,
  );
  // Preserve the complete native confirmation. In particular, Space clicks on keyup.
  const nativeConfirm = (event: KeyboardEvent) => {
    if (
      accepts() &&
      isConfirmKey(event.code) &&
      nativeButtonKeyAllowed(event) &&
      focusables().some(
        (control) =>
          control.tagName.toLowerCase() === "button" && control.contains(event.target as Node),
      )
    ) {
      if (event.type === "keydown" && event.repeat) {
        event.preventDefault();
      }
      event.stopPropagation();
    }
  };
  for (const type of ["keydown", "keypress", "keyup"] as const) {
    dialog.addEventListener(type, nativeConfirm);
  }
  return unregister;
}

// The art URLs every element in root draws as a background image, so its reveal waits for them.
export function artUrls(root: HTMLElement): string[] {
  return cssImageUrls({}, root).map(({ url }) => url);
}
