import { createModalInputGate } from "@andornaut/game-kit/runtime/input/modalInput";
import { KEY_PRESS_CUE_MS } from "@andornaut/game-kit/runtime/web/input/dom/foregroundInput";
import { bindAction } from "@andornaut/game-kit/runtime/web/ui/dom/actionRoot";
import { afterEach, expect, it, vi } from "vitest";

import { gameData } from "../../data/index.ts";
import { FakeDocument } from "../../testing/fakeDom.ts";
import { bindGameActionRoot, bindGameForegroundInput } from "./actionBinding.ts";
import { createGameButton, setFocusRingBox } from "./gameButton.ts";
import { guardNativeInput } from "./modalLifecycle.ts";
import { bindPanelFeedback } from "./panelButton.ts";

const duration = gameData.tuning.seconds.holdSeconds * 1000;
afterEach(() => vi.useRealTimers());

function fixture(override = false, unavailable: boolean | "pointer" = false, foreground = false) {
  vi.useFakeTimers();
  const doc = new FakeDocument();
  Object.assign(doc.defaultView, {
    clearTimeout: globalThis.clearTimeout,
    performance: { now: () => Date.now() },
    setTimeout: globalThis.setTimeout,
  });
  const stopForeground = foreground
    ? bindGameForegroundInput(doc as unknown as Document)
    : () => undefined;
  const root = doc.createElement("div");
  doc.body.append(root);
  const gate = createModalInputGate();
  const activate = vi.fn();
  const hold = vi.fn();
  const cancelPress = vi.fn();
  const refuse = vi.fn();
  const view = createGameButton(doc as unknown as Document, {
    content: { kind: "text", label: gameData.menuText.pause.resume },
    getAction: () => ({ activate, ...(override ? { hold } : {}) }),
    ...(unavailable === "pointer"
      ? {
          getState: () => ({ availability: { kind: "pointer-refusal" as const } }),
          onPointerRefusal: refuse,
        }
      : unavailable
        ? {
            getState: () => ({
              availability: { kind: "unavailable" as const, reason: "Not ready" },
            }),
            onUnavailable: refuse,
          }
        : {}),
  });
  const button = view.element as unknown as ReturnType<FakeDocument["createElement"]>;
  root.append(button);
  const bind = (contactGuard = false) =>
    contactGuard
      ? guardNativeInput(
          { cancel: cancelPress, gate, subscribe: gate.subscribe },
          root as unknown as HTMLElement,
        )
      : bindGameActionRoot(
          { beforeHold: cancelPress, guard: { gate }, subscribe: gate.subscribe, unit: () => 2 },
          root as unknown as HTMLElement,
        );
  const pointer = (type: string) => ({
    button: 0,
    buttons: type === "pointerdown" ? 1 : 0,
    clientX: 10,
    clientY: 10,
    detail: 1,
    isPrimary: true,
    pointerId: 7,
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
    stopPropagation: vi.fn(),
    target: button,
    timeStamp: Date.now(),
    type,
  });
  const click = (detail = 0) => {
    const event = { ...pointer("click"), detail };
    root.fire("click", event);
    if (event.stopImmediatePropagation.mock.calls.length === 0) {
      button.fire("click", event);
    }
  };
  Object.assign(button, { click });
  return {
    activate,
    bind,
    button,
    cancelPress,
    click,
    doc,
    gate,
    hold,
    pointer,
    refuse,
    root,
    stopForeground,
    view,
  };
}

it("acts through the readiness of the action root above it, bound before or after it", () => {
  const current = fixture();
  const stop = current.bind();
  current.click();
  expect(current.activate).toHaveBeenCalledOnce();
  const modal = current.gate.open();
  current.click();
  expect(current.activate).toHaveBeenCalledOnce();
  modal.close();
  current.click();
  expect(current.activate).toHaveBeenCalledTimes(2);
  stop();
  // A root-free control under no live root acts on its own, as the Kit's bindings do.
  current.click();
  expect(current.activate).toHaveBeenCalledTimes(3);
});

it("uses the focused button's action once for a foreground key without intercepting native Enter", () => {
  const current = fixture();
  const stop = current.bind();
  const preventDefault = vi.fn();
  const send = (code: string, repeat = false) =>
    current.button.fire("keydown", { code, preventDefault, repeat, target: current.button });
  send("KeyE");
  expect(current.activate).not.toHaveBeenCalled();
  current.button.focus();
  send("Enter");
  expect(preventDefault).not.toHaveBeenCalled();
  send("Enter", true);
  expect(preventDefault).toHaveBeenCalledOnce();
  expect(current.activate).not.toHaveBeenCalled();
  send("KeyE");
  send("KeyE", true);
  expect(current.activate).toHaveBeenCalledOnce();
  const modal = current.gate.open();
  send("KeyF");
  expect(current.activate).toHaveBeenCalledOnce();
  modal.close();
  send("KeyF");
  expect(current.activate).toHaveBeenCalledTimes(2);
  stop();
  current.view.dispose();
});

it("reserves the secondary menu and invokes an available button only on release", () => {
  const active = fixture();
  const denied = fixture(false, true);
  const stopActive = active.bind();
  const stopDenied = denied.bind();
  const send = (current: ReturnType<typeof fixture>, type: string) => {
    const event = {
      ...current.pointer(type),
      button: 2,
      buttons: type === "pointerup" ? 0 : 2,
      cancelable: true,
      composedPath: () => [current.button],
      pointerType: "mouse",
    };
    current.doc.defaultView.fire(type, event);
    return event.preventDefault;
  };
  for (const current of [active, denied]) {
    Object.assign(current.doc.defaultView, { PointerEvent: class {} });
    send(current, "pointerdown");
    const menu = send(current, "contextmenu");
    expect(current.activate).not.toHaveBeenCalled();
    const release = send(current, "pointerup");
    if (current === active) {
      expect(menu).toHaveBeenCalledOnce();
      expect(release).toHaveBeenCalledOnce();
      expect(current.activate).toHaveBeenCalledOnce();
      expect(current.doc.activeElement).toBe(current.button);
    } else {
      expect(menu).not.toHaveBeenCalled();
      expect(release).not.toHaveBeenCalled();
      expect(current.activate).not.toHaveBeenCalled();
      expect(current.refuse).not.toHaveBeenCalled();
    }
  }
  const modal = active.gate.open();
  send(active, "pointerdown");
  expect(send(active, "contextmenu")).not.toHaveBeenCalled();
  expect(send(active, "pointerup")).not.toHaveBeenCalled();
  expect(active.activate).toHaveBeenCalledOnce();
  modal.close();
  stopActive();
  stopDenied();
  active.view.dispose();
  denied.view.dispose();
});

it("supplies the actual button to action and state resolvers through native admission", () => {
  const doc = new FakeDocument();
  const root = doc.createElement("div");
  doc.body.append(root);
  const activate = vi.fn();
  const getAction = vi.fn((element: HTMLButtonElement) =>
    element.getAttribute("aria-pressed") === "true" ? { activate } : null,
  );
  const getState = vi.fn((element: HTMLButtonElement) => ({
    toggled: element.getAttribute("data-ready") === "true",
  }));
  const view = createGameButton(doc as unknown as Document, {
    content: { kind: "text", label: gameData.menuText.pause.resume },
    getAction,
    getState,
  });
  const button = view.element as unknown as ReturnType<FakeDocument["createElement"]>;
  root.append(button);
  expect(getState).toHaveBeenCalledWith(view.element);
  const stop = bindGameActionRoot(
    { guard: { gate: createModalInputGate() }, unit: () => 1 },
    root as unknown as HTMLElement,
  );
  button.fire("click", { detail: 0 });
  expect(getAction).toHaveBeenCalledWith(view.element);
  expect(activate).not.toHaveBeenCalled();
  button.setAttribute("data-ready", "true");
  button.fire("click", { detail: 0 });
  expect(activate).toHaveBeenCalledOnce();
  expect(button.getAttribute("aria-pressed")).toBe("true");
  stop();
  view.dispose();
});

it.each([false, true])(
  "uses one hold dispatcher and suppresses release (contact guard: %s)",
  (contactGuard) => {
    const current = fixture();
    const stop = current.bind(contactGuard);
    current.root.fire("pointerdown", current.pointer("pointerdown"));
    vi.advanceTimersByTime(duration);
    expect(current.activate).toHaveBeenCalledOnce();
    expect(current.cancelPress).toHaveBeenCalledOnce();
    current.doc.fire("pointerup", current.pointer("pointerup"));
    current.click(1);
    expect(current.activate).toHaveBeenCalledOnce();
    stop();
  },
);

it("keeps an explicit hold override and unregisters it when disposed", () => {
  const current = fixture(true);
  const stop = current.bind();
  current.root.fire("pointerdown", current.pointer("pointerdown"));
  vi.advanceTimersByTime(duration);
  expect(current.hold).toHaveBeenCalledOnce();
  expect(current.activate).not.toHaveBeenCalled();
  current.view.dispose();
  current.click();
  expect(current.activate).not.toHaveBeenCalled();
  stop();
});

it("rejects a second action binding on a standard button", () => {
  const current = fixture();
  expect(() =>
    bindAction({ activate: vi.fn(), available: () => true }, current.view.element),
  ).toThrow("A control must have one action binding");
  current.view.dispose();
});

it("keeps the Kit action host and caller classes on an authored face", () => {
  const doc = new FakeDocument();
  const view = createGameButton(doc as unknown as Document, {
    appearance: { className: "board", face: { className: "paint" } },
    content: { kind: "icon", name: gameData.homeText.slotSign },
    getAction: () => ({ activate: vi.fn() }),
    skin: "authored",
  });
  expect(view.element.classList.contains("board")).toBe(true);
  expect(view.element.classList.contains("ui-standard-button")).toBe(true);
  expect(view.element.classList.contains("adw-standard-button")).toBe(false);
  expect(view.face.classList.contains("paint")).toBe(true);
  expect(view.face.classList.contains("ui-button-face")).toBe(true);
  expect(view.face.classList.contains("adw-standard-button-face")).toBe(false);
  view.dispose();
});

it("keeps refusal feedback behind the same readiness guard as successful actions", () => {
  const current = fixture(false, true);
  const stop = current.bind();
  current.click();
  expect(current.refuse).toHaveBeenCalledOnce();
  const modal = current.gate.open();
  current.click();
  expect(current.refuse).toHaveBeenCalledOnce();
  expect(current.activate).not.toHaveBeenCalled();
  modal.close();
  stop();
});

it("keeps pointer-only refusal out of keyboard activation and covered input", () => {
  const current = fixture(false, "pointer");
  const stop = current.bind(true);
  expect(current.button.tabIndex).toBe(-1);
  expect(current.button.getAttribute("aria-describedby")).toBeNull();
  expect(current.button.getAttribute("aria-description")).toBeNull();
  current.click();
  expect(current.refuse).not.toHaveBeenCalled();
  current.root.fire("pointerdown", current.pointer("pointerdown"));
  vi.advanceTimersByTime(duration - 1);
  current.doc.fire("pointerup", current.pointer("pointerup"));
  current.click(1);
  expect(current.refuse).toHaveBeenCalledOnce();
  const modal = current.gate.open();
  current.click(1);
  expect(current.refuse).toHaveBeenCalledOnce();
  expect(current.activate).not.toHaveBeenCalled();
  modal.close();
  stop();
});

it("accepts a completed short tap and keyboard click outside the hold contact", () => {
  const current = fixture();
  const stop = current.bind(true);
  current.root.fire("pointerdown", current.pointer("pointerdown"));
  vi.advanceTimersByTime(duration - 1);
  current.doc.fire("pointerup", current.pointer("pointerup"));
  current.click(1);
  expect(current.activate).toHaveBeenCalledOnce();
  current.click();
  expect(current.activate).toHaveBeenCalledTimes(2);
  stop();
});

it("rejects a release invalidated by modal coverage before accepting a fresh keyboard action", () => {
  const current = fixture();
  const stop = current.bind(true);
  current.root.fire("pointerdown", current.pointer("pointerdown"));
  const covering = current.gate.open();
  covering.close();
  current.doc.fire("pointerup", current.pointer("pointerup"));
  current.click(1);
  expect(current.activate).not.toHaveBeenCalled();
  current.click();
  expect(current.activate).toHaveBeenCalledOnce();
  stop();
});

it("lets the admitted Kit lease alone paint standard pointer presses and clears on drag/cancel", () => {
  const current = fixture();
  const stop = current.bind();
  const burst = vi.fn();
  const feedback = bindPanelFeedback(current.view, { accepts: () => true, burst });
  expect(current.button.getAttribute("data-ui-press-feedback")).toBe("owned");
  current.button.fire("pointerdown", current.pointer("pointerdown"));
  expect(burst).toHaveBeenCalledOnce();
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(false);
  current.root.fire("pointerdown", current.pointer("pointerdown"));
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(true);
  current.doc.fire("pointermove", { ...current.pointer("pointermove"), clientX: 100 });
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(false);
  current.doc.fire("pointercancel", current.pointer("pointercancel"));
  expect(current.activate).not.toHaveBeenCalled();
  feedback();
  stop();
  current.view.dispose();
});

it.each(["Enter", "Space"])(
  "uses Kit native %s feedback without moving browser activation",
  (code) => {
    const current = fixture(false, false, true);
    const stop = current.bind();
    current.button.focus();
    const send = (type: string, repeat = false) => {
      const event = {
        code,
        composedPath: () => [current.button],
        isComposing: false,
        key: code === "Space" ? " " : "Enter",
        preventDefault: vi.fn(),
        repeat,
        stopImmediatePropagation: vi.fn(),
        target: current.button,
        timeStamp: Date.now(),
        type,
      };
      current.doc.defaultView.fire(type, event);
      return event;
    };
    const down = send("keydown");
    expect(down.preventDefault).not.toHaveBeenCalled();
    expect(current.button.hasAttribute("data-ui-pressed")).toBe(true);
    expect(current.activate).not.toHaveBeenCalled();
    if (code === "Enter") {
      current.click();
    }
    const repeat = send("keydown", true);
    expect(repeat.preventDefault).toHaveBeenCalledOnce();
    send("keyup");
    vi.advanceTimersByTime(KEY_PRESS_CUE_MS);
    expect(current.button.hasAttribute("data-ui-pressed")).toBe(false);
    if (code === "Space") {
      current.click();
    }
    expect(current.activate).toHaveBeenCalledOnce();
    stop();
    current.view.dispose();
    current.stopForeground();
  },
);

it("releases native key paint when its modal owner changes and leaves directions on the existing route", () => {
  const current = fixture(false, false, true);
  const stop = current.bind();
  current.button.focus();
  const event = (code: string, key: string) => ({
    code,
    composedPath: () => [current.button],
    key,
    preventDefault: vi.fn(),
    repeat: false,
    stopImmediatePropagation: vi.fn(),
    target: current.button,
    timeStamp: Date.now(),
    type: "keydown",
  });
  const arrow = event("ArrowDown", "ArrowDown");
  current.doc.defaultView.fire("keydown", arrow);
  expect(arrow.preventDefault).not.toHaveBeenCalled();
  expect(arrow.stopImmediatePropagation).not.toHaveBeenCalled();
  const mappedArrow = event("KeyE", "ArrowDown");
  current.doc.defaultView.fire("keydown", mappedArrow);
  expect(mappedArrow.preventDefault).not.toHaveBeenCalled();
  expect(mappedArrow.stopImmediatePropagation).not.toHaveBeenCalled();
  expect(current.activate).not.toHaveBeenCalled();
  const unbound = event("", "Enter");
  current.doc.defaultView.fire("keydown", unbound);
  expect(unbound.preventDefault).not.toHaveBeenCalled();
  current.doc.defaultView.fire("keydown", event("Space", " "));
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(true);
  const modal = current.gate.open();
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(false);
  const up = { ...event("Space", " "), type: "keyup" };
  current.doc.defaultView.fire("keyup", up);
  expect(up.preventDefault).toHaveBeenCalledOnce();
  expect(current.activate).not.toHaveBeenCalled();
  modal.close();
  stop();
  current.view.dispose();
  current.stopForeground();
});

it.each([
  ["KeyE", "e", false],
  ["KeyF", "f", false],
  ["KeyE", "É", true],
  ["KeyF", "а", true],
])(
  "lets the Kit own one admitted %s alias producing %s (Shift %s) without a second click",
  (code, key, shiftKey) => {
    const current = fixture(false, false, true);
    const stop = current.bind();
    current.button.focus();
    const event = {
      code,
      composedPath: () => [current.button],
      key,
      preventDefault: vi.fn(),
      repeat: false,
      shiftKey,
      stopImmediatePropagation: vi.fn(),
      target: current.button,
      timeStamp: Date.now(),
      type: "keydown",
    };
    current.doc.defaultView.fire("keydown", event);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(current.activate).toHaveBeenCalledOnce();
    expect(current.button.hasAttribute("data-ui-pressed")).toBe(true);
    current.doc.defaultView.fire("keydown", { ...event, key: "a", repeat: true, shiftKey: false });
    expect(current.activate).toHaveBeenCalledOnce();
    current.doc.defaultView.fire("keyup", { ...event, type: "keyup" });
    vi.advanceTimersByTime(KEY_PRESS_CUE_MS);
    expect(current.button.hasAttribute("data-ui-pressed")).toBe(false);
    stop();
    current.view.dispose();
    current.stopForeground();
  },
);

it("retains the Kit's key ownership across a gap between mounted roots", () => {
  const current = fixture(false, false, true);
  const stop = current.bind();
  current.button.focus();
  const event = {
    code: "Space",
    composedPath: () => [current.button],
    key: " ",
    preventDefault: vi.fn(),
    repeat: false,
    stopImmediatePropagation: vi.fn(),
    target: current.button,
    timeStamp: Date.now(),
    type: "keydown",
  };
  current.doc.defaultView.fire("keydown", event);
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(true);
  stop();
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(false);
  const next = current.bind();
  const up = { ...event, preventDefault: vi.fn(), type: "keyup" };
  current.doc.defaultView.fire("keyup", up);
  expect(up.preventDefault).toHaveBeenCalledOnce();
  expect(current.activate).not.toHaveBeenCalled();
  next();
  current.view.dispose();
  current.stopForeground();
});

it("routes shared keyboard paint through the focused control's nearest ready root", () => {
  const current = fixture(false, false, true);
  const stop = current.bind();
  const sibling = current.doc.createElement("div");
  current.doc.body.append(sibling);
  const other = createGameButton(current.doc as unknown as Document, {
    content: { kind: "text", label: gameData.menuText.pause.settings },
    getAction: () => ({ activate: vi.fn() }),
  });
  sibling.append(other.element as unknown as ReturnType<FakeDocument["createElement"]>);
  const stopSibling = bindGameActionRoot(
    { guard: { gate: current.gate }, unit: () => 1 },
    sibling as unknown as HTMLElement,
  );
  current.button.focus();
  const event = {
    code: "Space",
    composedPath: () => [current.button],
    key: " ",
    preventDefault: vi.fn(),
    repeat: false,
    stopImmediatePropagation: vi.fn(),
    target: current.button,
    timeStamp: Date.now(),
    type: "keydown",
  };
  current.doc.defaultView.fire("keydown", event);
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(true);
  expect(other.element.hasAttribute("data-ui-pressed")).toBe(false);
  current.doc.defaultView.fire("keyup", { ...event, type: "keyup" });
  vi.advanceTimersByTime(KEY_PRESS_CUE_MS);
  expect(current.button.hasAttribute("data-ui-pressed")).toBe(false);
  stopSibling();
  other.dispose();
  stop();
  current.view.dispose();
  current.stopForeground();
});

it.each([
  [
    "inside the press area",
    { height: 40, left: 10, top: 5, width: 70 },
    ["-5px", "-20px", "-15px", "-10px"],
  ],
  [
    "past its top and left",
    { height: 70, left: -3, top: -2, width: 106 },
    ["2px", "3px", "8px", "3px"],
  ],
])("starts Game Kit's ring at a face %s, side by side", (_, face, edges) => {
  const element = new FakeDocument().createElement("button");
  setFocusRingBox({ height: 60, width: 100 }, face, element as unknown as HTMLElement);
  expect(
    ["top", "right", "bottom", "left"].map((side) =>
      element.style.getPropertyValue(`--ui-focus-ring-edge-${side}`),
    ),
  ).toEqual(edges);
});
