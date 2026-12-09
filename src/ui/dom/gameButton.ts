import "@andornaut/game-kit/runtime/web/ui/dom/controls.css";
import "./buttonReset.css";
import "./gameButton.css";

import { type ActionView, bindActionView } from "@andornaut/game-kit/runtime/web/ui/dom/actionRoot";
import {
  type ButtonOptions,
  type ButtonView,
  createButton,
} from "@andornaut/game-kit/runtime/web/ui/dom/button";
import { setButtonRole } from "@andornaut/game-kit/runtime/web/ui/dom/buttonLayout";
import {
  type CloseButtonOptions,
  createCloseButton,
} from "@andornaut/game-kit/runtime/web/ui/dom/closeButton";
import {
  createFormRow,
  type FormRowOptions,
  type FormRowView,
} from "@andornaut/game-kit/runtime/web/ui/dom/formRow";
import {
  createNavigationButton,
  type NavigationButtonOptions,
  type NavigationButtonView,
} from "@andornaut/game-kit/runtime/web/ui/dom/navigationControl";

import { gameData } from "../../data/index.ts";
import { holdRule, TILE_SLOP_PX } from "../../input/index.ts";
import { bindViewAlternates } from "./actionBinding.ts";

// Who takes a control's pointer taps and holds: its nearest action root (the default) or the
// caller's own gesture, as the Kit's bindActionView options say. Keys stay the control's.
interface PointerOwner {
  readonly pointer?: "caller";
}

export type GameButtonOptions = Omit<ButtonOptions, "appearance" | "pressFeedback" | "rule"> &
  PointerOwner & {
    readonly appearance?: Omit<NonNullable<ButtonOptions["appearance"]>, "layout">;
    // A caller with authored art supplies the complete face and content; Kit focus still applies.
    readonly skin?: "authored";
    readonly pressFeedback?: "manual" | "owned";
  };

// Binds a Kit control root-free: at each press the nearest live action root above it admits it
// and dispatches its holds and keys.
function bound<View extends ActionView & { dispose(): void }>(
  owner: PointerOwner,
  view: View,
): View {
  const unbind =
    owner.pointer === undefined
      ? bindActionView(view)
      : bindActionView({ pointer: owner.pointer }, view);
  const stopAlternates = bindViewAlternates(view);
  return {
    ...view,
    dispose() {
      stopAlternates();
      unbind();
      view.dispose();
    },
  };
}

// The game's skin and binding around a Kit button that create builds.
function gameButton<View extends ButtonView>(
  create: (options: Omit<ButtonOptions, "content">) => View,
  options: Omit<GameButtonOptions, "content">,
): View {
  const { pointer, pressFeedback, skin, ...button } = options;
  const standard = skin !== "authored";
  const view: View = create({
    ...button,
    ...(pressFeedback === "owned" || (pressFeedback === undefined && standard)
      ? { pressFeedback: "owned" as const }
      : {}),
    appearance: {
      ...options.appearance,
      className: [
        "adw-reset-button",
        standard && "adw-standard-button",
        options.appearance?.className,
      ]
        .filter(Boolean)
        .join(" "),
      contentClassName: [
        standard && "adw-standard-button-content",
        options.appearance?.contentClassName,
      ]
        .filter(Boolean)
        .join(" "),
      face: {
        className: [standard && "adw-standard-button-face", options.appearance?.face?.className]
          .filter(Boolean)
          .join(" "),
      },
      layout: "caller",
    },
    rule: holdRule(gameData.tuning, TILE_SLOP_PX),
  });
  return bound(pointer === undefined ? {} : { pointer }, view);
}

// The game supplies its skin and placement; the kit owns construction and native activation.
export function createGameButton(document: Document, options: GameButtonOptions): ButtonView {
  const { content, ...button } = options;
  return gameButton((kit) => createButton(document, { ...kit, content }), button);
}

// The screen's entry control (Pause, Menu or Exit) as a game button with one look per mode.
export function createGameNavigationButton(
  document: Document,
  options: Omit<GameButtonOptions, "content"> & Pick<NavigationButtonOptions, "looks" | "mode">,
): NavigationButtonView {
  const { looks, mode, ...button } = options;
  return gameButton((kit) => createNavigationButton(document, { ...kit, looks, mode }), button);
}

// The Kit close control in the game's standard navigation skin: the skin, not closeButton.css,
// paints its focus and press, so the face keeps the standard button's states and press dip.
export function createGameCloseButton(
  document: Document,
  options: Omit<CloseButtonOptions, "pressFeedback" | "rule" | "shape">,
): ButtonView {
  const view: ButtonView = createCloseButton(document, {
    ...options,
    className: ["adw-reset-button adw-standard-button", options.className]
      .filter(Boolean)
      .join(" "),
    faceClassName: ["adw-standard-button-face", options.faceClassName].filter(Boolean).join(" "),
    pressFeedback: "owned",
    rule: holdRule(gameData.tuning, TILE_SLOP_PX),
    shape: "square",
  });
  setButtonRole("navigation", view.element);
  return bound({}, view);
}

// A form row (one kit button) in the game's reset skin, bound as a standard button is: the game
// places its parts and draws its art; the kit owns its role, state and activation.
export function createGameFormRow(
  document: Document,
  options: Omit<FormRowOptions, "pressFeedback" | "rule"> & {
    readonly pressFeedback?: "manual" | "owned";
  },
): FormRowView {
  const { pressFeedback, ...row } = options;
  const view: FormRowView = createFormRow(document, {
    ...row,
    ...(pressFeedback === "manual" ? {} : { pressFeedback: "owned" as const }),
    className: ["adw-reset-button", options.className].filter(Boolean).join(" "),
    rule: holdRule(gameData.tuning, TILE_SLOP_PX),
  });
  return bound({}, view);
}

// Rings a control's visible face, not its whole press area, for a control whose face is smaller
// than its press area: face is the face's box in the control's own coordinates and area the
// control's size, both in the layer's pixels. The stylesheet moves Game Kit's focus ring onto it.
export function setFocusRingBox(
  area: { readonly height: number; readonly width: number },
  face: {
    readonly height: number;
    readonly left: number;
    readonly top: number;
    readonly width: number;
  },
  element: HTMLElement,
): void {
  element.classList.add("adw-focus-ring-box");
  element.style.setProperty("--adw-focus-ring-top", `${face.top}px`);
  element.style.setProperty("--adw-focus-ring-left", `${face.left}px`);
  element.style.setProperty("--adw-focus-ring-bottom", `${area.height - face.top - face.height}px`);
  element.style.setProperty("--adw-focus-ring-right", `${area.width - face.left - face.width}px`);
}
