import { admitsShortcutEvent } from "@andornaut/game-kit/runtime/input/shortcutKeys";
import { focusDefault } from "@andornaut/game-kit/runtime/web/ui/dom/focusModality";

import { isConfirmKey } from "../../input/index.ts";
import {
  followModalUnderlay,
  guardNativeInput,
  revealPaint,
  type UiLayer,
} from "../../ui/dom/index.ts";
import type { NativeHomeView } from "./screen.ts";
// A home visit keeps one input owner while immutable content is replaced.
export function createNativeHomeSession(
  layer: UiLayer,
  context: {
    readonly accepts: () => boolean;
    readonly down: (event: PointerEvent) => void;
    readonly move: (event: PointerEvent) => void;
    readonly up: (event: PointerEvent, cancelled: boolean) => boolean | void;
    readonly cancel: () => void;
    readonly painted: () => void;
    readonly focused?: (id: string) => void;
    readonly scaled?: () => void;
  },
) {
  const doc = layer.element.ownerDocument;
  const element = doc.createElement("div");
  element.className = "adw-dialog";
  element.tabIndex = -1;
  const content = doc.createElement("div");
  element.append(content);
  layer.element.append(element);
  let alive = true;
  let revision = 0;
  let shown = true;
  let view: NativeHomeView | undefined;
  // The replaced view whose control holds the focus, kept under its hidden successor until the
  // successor paints and takes the focus, so the focus never passes through the page.
  let focusHolder: NativeHomeView | undefined;
  const releaseHolder = () => {
    focusHolder?.dispose();
    focusHolder = undefined;
  };
  let paint: ReturnType<typeof revealPaint> | undefined;
  // The control focused as the screen paused under an overlay, kept through the redraws while it
  // is paused until a paint that takes input focuses it again.
  let held: string | undefined;
  const focusedControl = () =>
    [...(view?.controls ?? [])].find(([, control]) => control === doc.activeElement)?.[0];
  const accepts = () =>
    alive && shown && paint?.painted() === true && context.accepts() && layer.input.accepts();
  const gate = {
    accepts,
    capture: () => {
      const started = revision;
      const admitted = accepts();
      const captured = layer.input.capture();
      return () => admitted && started === revision && captured() && accepts();
    },
  };
  const stopInput = guardNativeInput(
    {
      cancel: context.cancel,
      claim: layer.press.claim,
      down: context.down,
      gate,
      holdUnit: () => layer.scale().unit,
      move: context.move,
      subscribe: layer.input.subscribe,
      up: context.up,
    },
    element,
  );
  const key = (event: KeyboardEvent) => {
    if (
      admitsShortcutEvent({}, event) &&
      isConfirmKey(event.code) &&
      [...(view?.controls.values() ?? [])].some((control) => control === doc.activeElement)
    ) {
      event.stopPropagation();
      if (event.repeat) {
        event.preventDefault();
      }
    }
  };
  element.addEventListener("keydown", key);
  const focused = () => {
    const id = focusedControl();
    if (id !== undefined) {
      context.focused?.(id);
    }
  };
  element.addEventListener("focusin", focused);
  const stopUnderlay = followModalUnderlay(layer.input, element);
  const scaled = () => context.scaled?.();
  const stopScale = layer.onScale(scaled);
  scaled();
  return {
    accepts,
    dispose: () => {
      alive = false;
      revision++;
      paint?.destroy();
      releaseHolder();
      stopInput();
      stopUnderlay();
      stopScale();
      view?.dispose();
      element.removeEventListener("keydown", key);
      element.removeEventListener("focusin", focused);
      element.remove();
    },
    element,
    holdFocus: () => {
      held = focusedControl();
    },
    replace: (
      next: NativeHomeView,
      ready: Promise<unknown> = Promise.resolve(),
      restoreFocus?: string,
    ) => {
      revision++;
      context.cancel();
      paint?.destroy();
      const previousFocus = doc.activeElement;
      const focused = restoreFocus ?? held ?? focusedControl();
      const holder = [focusHolder, view].find((old) => old?.element.contains(previousFocus));
      [focusHolder, view].forEach((old) => {
        if (old !== holder) {
          old?.dispose();
        }
      });
      focusHolder = holder;
      view = next;
      if (holder === undefined) {
        content.replaceChildren(next.element);
      } else {
        content.append(next.element);
      }
      stopUnderlay.refresh();
      const reveal = layer.reveal(
        Promise.all([next.ready, ready]).then(([urls]) => urls),
        next.element,
      );
      paint = revealPaint(
        reveal,
        () => {
          if (alive && view === next) {
            stopUnderlay.refresh();
            context.painted();
            if (accepts()) {
              held = undefined;
              if (
                focused !== undefined &&
                (doc.activeElement === previousFocus ||
                  doc.activeElement === doc.body ||
                  focusHolder?.element.contains(doc.activeElement) === true)
              ) {
                const control = next.controls.get(focused);
                if (control !== undefined) {
                  focusDefault(control);
                }
              }
            }
            releaseHolder();
          }
        },
        next.element,
      );
    },
    setShown: (value: boolean) => {
      if (shown !== value) {
        shown = value;
        revision++;
        context.cancel();
        element.hidden = !value;
      }
    },
  };
}
