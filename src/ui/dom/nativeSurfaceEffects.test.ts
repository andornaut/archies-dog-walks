import { expect, it, vi } from "vitest";

import { FakeDocument, type FakeElement } from "../../testing/fakeDom.ts";
import { fakeKeyboard } from "../../testing/fakeKeyboard.ts";
import { bindDialogKeys } from "./nativeSurfaceEffects.ts";

function fixture(
  options: {
    directionKeys?: boolean;
    dismissControl?: () => HTMLElement | undefined;
  } = {},
) {
  const doc = new FakeDocument();
  const { key, stop: stopRouter } = fakeKeyboard(doc);
  const dialog = doc.createElement("div");
  const controls = Array.from({ length: 3 }, () => doc.createElement("button"));
  dialog.append(...controls);
  doc.body.append(dialog);
  const active = { accepts: true };
  const dispose = bindDialogKeys(
    {
      ...options,
      accepts: () => active.accepts,
      focusables: () => controls as unknown as HTMLElement[],
    },
    dialog as unknown as HTMLElement,
  );
  return {
    active,
    controls,
    dialog,
    dispose,
    doc,
    key: (code: string, extra = {}, type = "keydown") => key(dialog, code, extra, type),
    stopRouter,
  };
}

const DOWN = "ArrowDown";
const ENTER = "Enter";
const ESCAPE = "Escape";
const TAB = "Tab";

it.each([
  ["arrows", [[DOWN], ["ArrowUp"]]],
  ["W/S", [["KeyS"], ["KeyW"]]],
  ["J/K", [["KeyJ"], ["KeyK"]]],
  ["D/A", [["KeyD"], ["KeyA"]]],
  ["L/H", [["KeyL"], ["KeyH"]]],
  ["Tab", [[TAB], [TAB, true]]],
] as const)("moves the focus round the visible controls with %s", (_, [next, previous]) => {
  const { controls, doc, key } = fixture({ directionKeys: true });
  const step = ([code, shiftKey]: readonly [string, boolean?]) =>
    key(code, { shiftKey: shiftKey === true });
  const event = step(next);
  expect(doc.activeElement).toBe(controls[0]);
  expect(event.defaultPrevented).toBe(true);
  expect(event.stopImmediatePropagation).toHaveBeenCalled();
  step(next);
  step(next);
  expect(doc.activeElement).toBe(controls[2]);
  step(next);
  expect(doc.activeElement).toBe(controls[0]);
  step(previous);
  expect(doc.activeElement).toBe(controls[2]);
  controls[1]!.hidden = true;
  step(previous);
  expect(doc.activeElement).toBe(controls[0]);
});

it.each([
  ["held from a first press here", false],
  ["held while the surface opened", true],
] as const)("moves the focus on every repeat of a direction key %s", (_, heldBefore) => {
  for (const code of [DOWN, "KeyS", TAB]) {
    const { controls, doc, key } = fixture({ directionKeys: true });
    if (!heldBefore) {
      key(code);
      expect(doc.activeElement).toBe(controls[0]);
    }
    const repeats = controls.slice(heldBefore ? 0 : 1).map(() => key(code, { repeat: true }));
    expect(
      repeats.every(({ defaultPrevented }) => defaultPrevented),
      code,
    ).toBe(true);
    expect(doc.activeElement, code).toBe(controls[2]);
  }
});

it("leaves native confirmation, slider steps, a composed surface's directions and other roots' keys", () => {
  const { active, controls, dialog, doc, key } = fixture();
  controls[0]!.focus();
  for (const phase of ["keydown", "keypress", "keyup"]) {
    const enter = key(ENTER, {}, phase);
    expect(enter.defaultPrevented).toBe(false);
    expect(enter.stopPropagation).toHaveBeenCalledOnce();
  }
  expect(key(DOWN).defaultPrevented).toBe(false);
  expect(doc.activeElement).toBe(controls[0]);
  key(TAB);
  expect(doc.activeElement).toBe(controls[1]);
  controls[1]!.setAttribute("role", "slider");
  expect(key("ArrowRight").defaultPrevented).toBe(false);
  expect(key("KeyD").defaultPrevented).toBe(false);
  const outside = doc.createElement("button");
  doc.body.append(outside);
  outside.focus();
  expect(key(TAB).defaultPrevented).toBe(false);
  expect(doc.activeElement).toBe(outside);
  dialog.append(outside);
  active.accepts = false;
  controls[0]!.focus();
  expect(key(TAB).defaultPrevented).toBe(false);
  expect(doc.activeElement).toBe(controls[0]);
});

it("clicks the visible dismiss control once on Escape and contains repeats or no-X surfaces", () => {
  let dismissal: FakeElement | undefined;
  const { controls, key } = fixture({
    directionKeys: true,
    dismissControl: () => dismissal as unknown as HTMLElement | undefined,
  });
  const click = vi.fn();
  Object.assign(controls[2]!, { click });
  dismissal = controls[2];
  expect(key(ESCAPE).defaultPrevented).toBe(true);
  expect(click).toHaveBeenCalledOnce();
  key(ESCAPE, { repeat: true });
  expect(click).toHaveBeenCalledOnce();
  controls[2]!.hidden = true;
  expect(key(ESCAPE).defaultPrevented).toBe(true);
  expect(click).toHaveBeenCalledOnce();
  dismissal = undefined;
  expect(key(ESCAPE).defaultPrevented).toBe(true);
  expect(click).toHaveBeenCalledOnce();
});

it("contains Escape while pending, throughout teardown and on repeat without reaching a lower surface", () => {
  const doc = new FakeDocument();
  const { key, stop: stopRouter } = fakeKeyboard(doc);
  const top = doc.createElement("div");
  const lower = doc.createElement("div");
  const x = doc.createElement("button");
  const back = doc.createElement("button");
  top.append(x);
  lower.append(back);
  doc.body.append(top, lower);
  const state = { lowerPainted: false, owner: "top", painted: false };
  const close = vi.fn(() => {
    state.owner = "lower";
  });
  const dismiss = vi.fn();
  Object.assign(x, { click: close });
  Object.assign(back, { click: dismiss });
  const stopTop = bindDialogKeys(
    {
      accepts: () => state.owner === "top" && state.painted,
      directionKeys: true,
      dismissControl: () => x as unknown as HTMLElement,
      focusables: () => [],
      ownsKeyboard: () => state.owner === "top",
    },
    top as unknown as HTMLElement,
  );
  const stopLower = bindDialogKeys(
    {
      accepts: () => state.owner === "lower" && state.lowerPainted,
      directionKeys: true,
      dismissControl: () => back as unknown as HTMLElement,
      focusables: () => [],
      ownsKeyboard: () => state.owner === "lower",
    },
    lower as unknown as HTMLElement,
  );
  const escape = (repeat = false) => {
    expect(key(top, ESCAPE, { repeat }).defaultPrevented).toBe(true);
  };
  escape();
  expect(close).not.toHaveBeenCalled();
  state.painted = true;
  escape();
  expect(close).toHaveBeenCalledOnce();
  expect(dismiss).not.toHaveBeenCalled();
  escape(true);
  expect(dismiss).not.toHaveBeenCalled();
  state.lowerPainted = true;
  escape(true);
  expect(dismiss).not.toHaveBeenCalled();
  escape();
  expect(dismiss).toHaveBeenCalledOnce();
  stopTop();
  stopLower();
  state.owner = "none";
  expect(key(top, ESCAPE).defaultPrevented).toBe(false);
  stopRouter();
});
