import {
  bindForegroundInput,
  type ForegroundAction,
  type ForegroundInput,
  type ForegroundInputBinding,
  type ForegroundSurface,
} from "@andornaut/game-kit/runtime/web/input/dom/foregroundInput";
import type {
  HoldAction,
  HoldActionBinding,
} from "@andornaut/game-kit/runtime/web/input/dom/holdActions";
import {
  type ActionRoot,
  actionRootOf,
  type ActionView,
  bindHoldAction,
  createActionRoot,
} from "@andornaut/game-kit/runtime/web/ui/dom/actionRoot";
import type { PressGuard } from "@andornaut/game-kit/runtime/web/ui/dom/domPress";
import { focusTarget } from "@andornaut/game-kit/runtime/web/ui/dom/focusModality";

import { gameData } from "../../data/index.ts";
import {
  holdRule,
  isConfirmKey,
  isForegroundConfirmKey,
  nativeButtonKeyAllowed,
  sceneKeyAllowed,
  TILE_SLOP_PX,
} from "../../input/index.ts";

const isForegroundAlias = (code: string) => isForegroundConfirmKey(code) && !isConfirmKey(code);

// The shared classifier owns physical aliases. Keep the browser's native confirmations and
// the game's navigation routes on their existing keys even when code and key disagree.
function usesForegroundConfirm({ code, key }: KeyboardEvent): boolean {
  switch (key.toLowerCase()) {
    case "enter":
      return code === "Enter" || code === "NumpadEnter";
    case " ":
    case "spacebar":
      return code === "Space";
    default:
      return (
        isForegroundAlias(code) && key !== "Escape" && key !== "Tab" && !key.startsWith("Arrow")
      );
  }
}

// One Kit router owns admitted confirmations; scene directions and close routes remain caller-owned.
const foregrounds = new WeakMap<Document, ForegroundInputBinding>();

// Main installs this before scene input and retains it across native surface transitions.
export function bindGameForegroundInput(doc: Document): () => void {
  if (foregrounds.has(doc)) {
    throw new Error("A document must have one foreground router");
  }
  const router = bindForegroundInput(
    { classifySemanticKey: ({ code }) => (isForegroundAlias(code) ? "press" : undefined) },
    doc,
  );
  foregrounds.set(doc, router);
  return () => {
    if (foregrounds.get(doc) === router) {
      foregrounds.delete(doc);
      router.dispose();
    }
  };
}

// The document's router for a surface that installs before main binds it, such as the crash
// screen: each registration goes to the router bound at that moment, and a surface registered
// with none keeps its native keys. Disposal stays with the router's owner.
export function gameForegroundInput(doc: Document): ForegroundInput {
  return {
    dispose: () => undefined,
    register: (surface) => foregrounds.get(doc)?.register(surface) ?? (() => undefined),
  };
}

// The foreground action of the owned-feedback Kit control at target, as the action root that owns
// it admits it.
function ownedForeground(
  root: ActionRoot | undefined,
  target: EventTarget,
): ForegroundAction | null {
  const action = root?.resolveForeground(target) ?? null;
  return action?.element.getAttribute("data-ui-press-feedback") === "owned" ? action : null;
}

const foregroundAt = (target: EventTarget) =>
  ownedForeground(actionRootOf(target as HTMLElement), target);

// The router leaves every key but an admitted confirmation of a focused owned-feedback control
// to the control's native handling and the existing routes.
function preservesKey(
  resolve: (target: EventTarget) => ForegroundAction | null,
  event: KeyboardEvent,
): boolean {
  const { target } = event;
  return (
    !usesForegroundConfirm(event) ||
    !nativeButtonKeyAllowed(event) ||
    target !== (target as Node | null)?.ownerDocument?.activeElement ||
    target === null ||
    resolve(target)?.beginPressFeedback === undefined
  );
}

// The root's owned-feedback confirmations on the Kit router while focus is under it.
function registerRootForeground(
  subscribe: ((listener: () => void) => () => void) | undefined,
  root: ActionRoot,
): () => void {
  const { element } = root;
  const doc = element.ownerDocument;
  const router = foregrounds.get(doc);
  // Isolated callers without the game startup retain the existing native adapter.
  if (router === undefined) {
    return () => undefined;
  }
  const accepts = () => root.guard.gate.accepts();
  const resolve = (target: EventTarget) => ownedForeground(root, target);
  const unregister = router.register({
    active: () => {
      const focused = doc.activeElement as HTMLElement | null;
      return (
        element.isConnected &&
        focused !== null &&
        actionRootOf(focused)?.element === element &&
        accepts()
      );
    },
    guard: root.guard,
    preserveKey: (event) => preservesKey(resolve, event),
    ready: accepts,
    resolveKey: resolve,
    root: element,
  });
  const stopChanges = subscribe?.(() => router.refresh());
  return () => {
    stopChanges?.();
    unregister();
  };
}

// A dialog outside any action root admits its keys through its own readiness alone.
const OPEN_GUARD: PressGuard = { gate: { accepts: () => true, capture: () => () => true } };

// A dialog's keys on the Kit router, over the page surfaces: its focus moves, Tab trap and Escape,
// and the confirmations of the owned-feedback controls under its action roots. The dialog's action
// root, read at each key, supplies the press guard.
export function registerGameDialog(
  surface: Pick<
    ForegroundSurface,
    "active" | "dismiss" | "live" | "preserveKey" | "ready" | "tabTargets" | "targets"
  >,
  dialog: HTMLElement,
): () => void {
  const router = foregrounds.get(dialog.ownerDocument);
  // Isolated callers without the game startup have no router.
  if (router === undefined) {
    return () => undefined;
  }
  return router.register({
    ...surface,
    get guard(): PressGuard {
      return actionRootOf(dialog)?.guard ?? OPEN_GUARD;
    },
    layer: "modal",
    // Confirmations keep the page surfaces' rule; the dialog's own keys stay with the router.
    preserveKey: (event) =>
      surface.preserveKey?.(event) === true ||
      (usesForegroundConfirm(event) && preservesKey(foregroundAt, event)),
    resolveKey: foregroundAt,
    root: dialog,
  });
}

function executableButton(element: HTMLElement): boolean {
  return !element.matches(":disabled") && element.getAttribute("aria-disabled") !== "true";
}

// Whether element shows and the action root that owns it admits it now. A control under no root
// acts on its own, as the Kit's root-free bindings do.
function admitted(element: HTMLElement): boolean {
  if (element.ownerDocument.hidden || !element.isConnected) {
    return false;
  }
  for (let node: HTMLElement | null = element; node !== null; node = node.parentElement) {
    if (
      node.hidden ||
      node.inert ||
      node.style.display === "none" ||
      node.style.visibility === "hidden"
    ) {
      return false;
    }
  }
  return actionRootOf(element)?.guard.gate.accepts() ?? true;
}

// Secondary admission follows the pointer across live roots, independently of the keyboard's
// focused root. The target's own gate still invalidates the press when a modal covers it.
type SecondaryAction = Pick<HoldAction, "available" | "identity">;

type SecondaryButtons = WeakMap<HTMLElement, () => SecondaryAction | null>;
const secondaryButtons = new WeakMap<Document, SecondaryButtons>();
const retryButtons = new WeakMap<EventTarget, Pick<HoldAction, "available" | "element">>();

function retryForeground(target: EventTarget): ForegroundAction | null {
  const action = retryButtons.get(target);
  if (action === undefined) {
    return null;
  }
  const { element } = action;
  const available = () =>
    retryButtons.get(element) === action &&
    element.ownerDocument.activeElement === element &&
    admitted(element) &&
    executableButton(element) &&
    action.available();
  return { activate: () => element.click(), available, element };
}

function bindSecondary(element: HTMLElement, read: () => SecondaryAction | null): () => void {
  const doc = element.ownerDocument;
  let registered = secondaryButtons.get(doc);
  if (registered === undefined) {
    const buttons: SecondaryButtons = new WeakMap();
    // Keep the router for the document so a scene change during activation cannot drop
    // suppression of the browser events that follow pointerup.
    const router = bindForegroundInput(
      { classifySemanticKey: ({ code }) => (isForegroundAlias(code) ? "press" : undefined) },
      doc,
    );
    router.register({
      preserveKey: (event) =>
        !usesForegroundConfirm(event) ||
        (isConfirmKey(event.code) && !event.repeat) ||
        !nativeButtonKeyAllowed(event) ||
        event.target === null ||
        retryForeground(event.target)?.available() !== true,
      resolve: (target) => {
        const hit = (target as Element).closest?.("button, [role=button]") as HTMLElement | null;
        if (hit == null || !sceneKeyAllowed({ code: "", target })) {
          return null;
        }
        const readAction = buttons.get(hit);
        const action = readAction?.();
        if (action == null) {
          return null;
        }
        const root = actionRootOf(hit);
        const captured = root?.guard.gate.capture();
        const available = () =>
          buttons.get(hit) === readAction &&
          actionRootOf(hit) === root &&
          captured?.() !== false &&
          admitted(hit) &&
          executableButton(hit) &&
          action.available();
        return {
          activate: () => {
            focusTarget(hit);
            if (available()) {
              hit.click();
            }
          },
          available,
          element: hit,
          identity: action.identity ?? readAction,
        };
      },
      resolveKey: retryForeground,
      root: doc.body,
    });
    registered = buttons;
    secondaryButtons.set(doc, registered);
  }
  registered.set(element, read);
  return () => {
    if (registered.get(element) === read) {
      registered.delete(element);
    }
  };
}

// A foreground alias uses the native click, including its refusal and lifetime guards.
// A repeated confirmation key does nothing.
function bindAlternates(
  available: () => boolean,
  element: HTMLElement,
  read: () => SecondaryAction | null,
): () => void {
  const keydown = (event: KeyboardEvent) => {
    const native = isConfirmKey(event.code);
    if (
      !isForegroundConfirmKey(event.code) ||
      (native && !event.repeat) ||
      !nativeButtonKeyAllowed(event) ||
      element.ownerDocument.activeElement !== element ||
      !admitted(element) ||
      !available()
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (!native && !event.repeat) {
      element.click();
    }
  };
  element.addEventListener("keydown", keydown);
  const stopSecondary = bindSecondary(element, read);
  return () => {
    stopSecondary();
    element.removeEventListener("keydown", keydown);
  };
}

export function bindViewAlternates(view: ActionView): () => void {
  return bindAlternates(
    () => true,
    view.element,
    () => view.holdAction(),
  );
}

// The Kit's root-free hold binding for a control a Kit factory builds before its root.
export const bindGameHoldAction: HoldActionBinding = (action) => {
  const { element } = action;
  const unbind = bindHoldAction(action);
  const stopAlternates =
    element.tagName.toLowerCase() === "button" || element.getAttribute("role") === "button"
      ? bindAlternates(action.available, element, () => action)
      : () => undefined;
  return () => {
    stopAlternates();
    unbind();
  };
};

// Retry uses the shared key router before and after game startup. Keep its native click guards
// and let the document router finish an owned alias even if Retry dismisses the modal.
export const bindRetryHoldAction: HoldActionBinding = (action) => {
  const { element } = action;
  const unbind = bindHoldAction(action);
  retryButtons.set(element, action);
  const stopSecondary = bindSecondary(element, () => action);
  return () => {
    if (retryButtons.get(element) === action) {
      retryButtons.delete(element);
    }
    stopSecondary();
    unbind();
  };
};

// Keep containment on the control through a closing action's target dispatch.
// The listener has the button's lifetime and never dispatches an action.
export function containGameButtonClicks(element: HTMLElement): void {
  element.addEventListener("click", (event) => event.stopPropagation());
}

export interface GameActionRootContext {
  // Runs as a hold fires, before its action, such as to cancel the root's own press.
  readonly beforeHold?: () => void;
  // Captured at pointerdown and held to release: clicks, foreground keys and the root's admission.
  readonly guard: PressGuard;
  // Holds only, where the root admits a contact separately. Defaults to guard.
  readonly holdGuard?: PressGuard;
  readonly subscribe?: (listener: () => void) => () => void;
  // CSS px per game px, which scales the tile slop.
  readonly unit: () => number;
}

// A Kit action root with the game's hold time, read when it is bound, and tile slop, and its
// owned-feedback confirmations on the foreground router. Every control bound under root, by a
// root or root-free, acts through the nearest live root above it at each press.
export function bindGameActionRoot(context: GameActionRootContext, root: HTMLElement): () => void {
  const actionRoot = createActionRoot(
    {
      ...(context.beforeHold === undefined ? {} : { beforeHold: context.beforeHold }),
      // The guard's gate is the root's whole admission.
      current: () => true,
      guard: context.guard,
      ...(context.holdGuard === undefined ? {} : { holdGuard: context.holdGuard }),
      holdMs: holdRule(gameData.tuning, 0).holdMs,
      slopPx: () => TILE_SLOP_PX * context.unit(),
      ...(context.subscribe === undefined ? {} : { subscribe: context.subscribe }),
    },
    root,
  );
  const stopForeground = registerRootForeground(context.subscribe, actionRoot);
  return () => {
    stopForeground();
    actionRoot.dispose();
  };
}
