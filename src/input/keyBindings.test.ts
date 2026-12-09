import { describe, expect, it } from "vitest";

import { FakeDocument } from "../testing/fakeDom.ts";
import type { GestureAction } from "./gestures.ts";
import {
  cardNumberForKey,
  focusDirectionForKey,
  isConfirmKey,
  isExitKey,
  isForegroundConfirmKey,
  isHelpKey,
  isMuteKey,
  isPauseKey,
  laneDirectionForKey,
  menuKeyActs,
  nativeButtonKeyAllowed,
  sceneKeyAllowed,
  walkKeyAction,
} from "./keyBindings.ts";

describe("key bindings", () => {
  // Each binding read over every KeyboardEvent.code listed; undefined or false for one it ignores.
  it("binds each key by its physical position", () => {
    for (const { expected, read } of [
      {
        expected: {
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: undefined,
          Digit1: undefined,
          KeyA: -1,
          KeyD: 1,
          KeyE: undefined,
          KeyH: -1,
          KeyL: 1,
          KeyW: undefined,
          Space: undefined,
        },
        name: "laneDirectionForKey moves left on Left, A and H, right on Right, D and L",
        read: laneDirectionForKey,
      },
      {
        expected: {
          Digit0: undefined,
          Digit1: 1,
          Digit3: 3,
          Digit4: undefined,
          Enter: undefined,
          KeyE: undefined,
          Numpad2: 2,
          Numpad4: undefined,
          Space: undefined,
        },
        name: "cardNumberForKey picks the card numbered by a digit, up to the 3 on offer",
        read: (code) => cardNumberForKey(3, code),
      },
      {
        expected: { Escape: false, KeyM: false, KeyQ: true },
        name: "isExitKey is Q",
        read: isExitKey,
      },
      {
        expected: { KeyM: true, KeyN: false },
        name: "isMuteKey is M",
        read: isMuteKey,
      },
      {
        expected: {
          ArrowLeft: false,
          Digit1: false,
          Enter: false,
          Escape: true,
          KeyA: false,
          KeyP: true,
        },
        name: "isPauseKey is Escape or P",
        read: isPauseKey,
      },
      {
        expected: { Enter: true, KeyE: false, NumpadEnter: true, Space: true },
        name: "isConfirmKey is Enter or Space only",
        read: isConfirmKey,
      },
      {
        expected: { Backslash: false, Period: false, Slash: true },
        name: "isHelpKey is ? (Shift and /)",
        read: (code) => isHelpKey(true, code),
      },
      {
        expected: { Slash: false },
        name: "isHelpKey ignores / without Shift",
        read: (code) => isHelpKey(false, code),
      },
    ] satisfies readonly {
      expected: Record<string, boolean | number | undefined>;
      name: string;
      read: (code: string) => unknown;
    }[]) {
      for (const [code, value] of Object.entries(expected)) {
        expect(read(code), code).toBe(value);
      }
    }
  });
});

describe("walkKeyAction", () => {
  // A key going down during a walk, first pressed or auto-repeated.
  it("acts on each key, repeat or not", () => {
    for (const { action, code, repeat } of [
      { action: { direction: -1, kind: "move" }, code: "ArrowLeft", repeat: false },
      { action: { direction: 1, kind: "move" }, code: "KeyD", repeat: false },
      { action: undefined, code: "Digit2", repeat: false },
      { action: undefined, code: "KeyW", repeat: false },
      { action: undefined, code: "ArrowLeft", repeat: true },
      { action: undefined, code: "KeyD", repeat: true },
      { action: undefined, code: "Digit2", repeat: true },
    ] satisfies readonly { action: GestureAction | undefined; code: string; repeat: boolean }[]) {
      expect(walkKeyAction(code, repeat)).toEqual(action);
    }
  });
});

describe("menuKeyActs", () => {
  // A key going down on a menu or page, first pressed or auto-repeated.
  it.each([
    { acts: true, code: "Enter", repeat: false },
    { acts: true, code: "Digit1", repeat: false },
    { acts: true, code: "ArrowDown", repeat: true },
    { acts: true, code: "ArrowLeft", repeat: true },
    { acts: false, code: "Enter", repeat: true },
    { acts: false, code: "Escape", repeat: true },
    { acts: false, code: "Digit1", repeat: true },
  ])("$code, repeat $repeat: acts $acts", ({ acts, code, repeat }) => {
    expect(menuKeyActs(repeat, code)).toBe(acts);
  });
});

describe("focusDirectionForKey", () => {
  it("ignores unrelated physical keys", () => {
    expect(focusDirectionForKey("ArrowUp")).toBe("up");
    expect(focusDirectionForKey("ArrowLeft")).toBe("left");
    expect(focusDirectionForKey("KeyE")).toBeUndefined();
  });
});

describe("UI direction aliases and event ownership", () => {
  it.each([
    ["up", ["ArrowUp", "KeyW", "KeyK"]],
    ["down", ["ArrowDown", "KeyS", "KeyJ"]],
    ["left", ["ArrowLeft", "KeyA", "KeyH"]],
    ["right", ["ArrowRight", "KeyD", "KeyL"]],
  ] as const)("navigates %s with each physical alias", (direction, codes) => {
    for (const code of codes) {
      expect(focusDirectionForKey(code)).toBe(direction);
      expect(menuKeyActs(true, code)).toBe(true);
      expect(sceneKeyAllowed({ code, shiftKey: true })).toBe(true);
    }
  });
  it.each([
    { defaultPrevented: true },
    { isComposing: true },
    { keyCode: 229 },
    { altKey: true },
    { ctrlKey: true },
    { metaKey: true },
  ])("yields to a claimed, composing or shortcut event: %o", (event) => {
    expect(sceneKeyAllowed({ code: "KeyW", ...event })).toBe(false);
    expect(nativeButtonKeyAllowed({ code: "KeyW", ...event })).toBe(false);
  });
});

// Each target: whether a scene route, then a route after a native button's own confirmation, may
// take the listed keys.
describe.each([
  ["a textarea", "textarea", {}, ["KeyW", "Enter"], false, false],
  ["a select", "select", {}, ["KeyW", "ArrowDown"], false, false],
  ["a text field", "input", { type: "text" }, ["KeyW", "Space"], false, false],
  ["an untyped field", "input", {}, ["KeyW"], false, false],
  ["editable content", "div", { contenteditable: "" }, ["KeyW"], false, false],
  ["content editing turned off", "div", { contenteditable: "false" }, ["KeyW"], true, true],
  ["a checkbox", "input", { type: "checkbox" }, ["KeyW", "ArrowDown"], true, true],
  ["a checkbox", "input", { type: "checkbox" }, ["Enter", "Space"], false, true],
  ["a button", "button", {}, ["Enter", "NumpadEnter", "Space"], false, true],
  ["a button", "button", {}, ["ArrowDown", "Escape"], true, true],
  ["a slider", "div", { role: "slider" }, ["ArrowLeft", "End", "Home", "PageDown"], false, false],
  ["a slider", "div", { role: "slider" }, ["ArrowUp", "KeyW", "KeyA"], true, true],
  ["a range input", "input", { type: "range" }, ["ArrowRight", "PageUp"], false, false],
  ["a range input", "input", { type: "range" }, ["ArrowDown", "Enter"], true, true],
] as const)("on %s (%s %o)", (_name, tag, attributes, codes, scene, native) => {
  const doc = new FakeDocument();
  const target = doc.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    target.setAttribute(name, value);
  }
  it.each(codes)("admits %s to a scene and a native route as listed", (code) => {
    expect(sceneKeyAllowed({ code, target })).toBe(scene);
    expect(nativeButtonKeyAllowed({ code, target })).toBe(native);
  });
});

it.each([
  ["a button", "button", {}, "Space", false],
  ["editable content", "div", { contenteditable: "true" }, "KeyW", false],
  ["a slider", "div", { role: "slider" }, "ArrowLeft", true],
] as const)("reads a key inside %s by its ancestors", (_name, tag, attributes, code, admitted) => {
  const doc = new FakeDocument();
  const parent = doc.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    parent.setAttribute(name, value);
  }
  const target = doc.createElement("span");
  parent.append(target);
  expect(sceneKeyAllowed({ code, target })).toBe(admitted);
});

it("keeps foreground aliases distinct from native confirmation", () => {
  for (const code of ["KeyE", "KeyF"]) {
    expect(isForegroundConfirmKey(code)).toBe(true);
    expect(isConfirmKey(code)).toBe(false);
    expect(menuKeyActs(true, code)).toBe(false);
  }
});
