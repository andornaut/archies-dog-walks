import "@andornaut/game-kit/runtime/web/ui/dom/controls.css";
import "./buttonReset.css";
import "./gameButton.css";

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
import { gameButtonAccepts, registerGameButton } from "./actionBinding.ts";

export type GameButtonOptions = Omit<ButtonOptions, "appearance" | "pressFeedback" | "rule"> & {
  readonly appearance?: Omit<NonNullable<ButtonOptions["appearance"]>, "layout">;
  // A caller with authored art supplies the complete face and content; Kit focus still applies.
  readonly skin?: "authored";
  readonly pressFeedback?: "manual" | "owned";
};

// The game's admission and hold rule around a Kit button's action and refusal callbacks.
type GameAdmission = Pick<ButtonOptions, "getAction" | "onPointerRefusal" | "onUnavailable">;

function admitted(view: () => Pick<ButtonView, "element">, options: GameAdmission) {
  return {
    getAction: (element: HTMLButtonElement) =>
      gameButtonAccepts(element) ? options.getAction(element) : null,
    ...(options.onPointerRefusal === undefined
      ? {}
      : {
          onPointerRefusal: () => {
            if (gameButtonAccepts(view().element)) {
              options.onPointerRefusal!();
            }
          },
        }),
    ...(options.onUnavailable === undefined
      ? {}
      : {
          onUnavailable: (reason: string) => {
            if (gameButtonAccepts(view().element)) {
              options.onUnavailable!(reason);
            }
          },
        }),
    rule: holdRule(gameData.tuning, TILE_SLOP_PX),
  };
}

// Registers a Kit button built with the game's admission, so its root dispatches its holds.
function registered<View extends Parameters<typeof registerGameButton>[0] & { dispose(): void }>(
  view: View,
): View {
  const unregister = registerGameButton(view);
  return {
    ...view,
    dispose() {
      unregister();
      view.dispose();
    },
  };
}

// The game's skin, admission and registration around a Kit button that create builds.
function gameButton<View extends ButtonView>(
  create: (options: Omit<ButtonOptions, "content">) => View,
  options: Omit<GameButtonOptions, "content">,
): View {
  const { pressFeedback, skin, ...button } = options;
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
    ...admitted(() => view, options),
  });
  return registered(view);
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
    shape: "square",
    ...admitted(() => view, options),
  });
  setButtonRole("navigation", view.element);
  return registered(view);
}

// A form row (one kit button) in the game's reset skin, admitted and held as a standard button
// is: the game places its parts and draws its art; the kit owns its role, state and activation.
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
    ...admitted(() => view, options),
  });
  return registered(view);
}
