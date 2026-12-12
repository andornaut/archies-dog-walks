import { readFileSync } from "node:fs";

import { afterEach, expect, it, vi } from "vitest";

import { gameData } from "../../data/index.ts";
import { BUTTON_SIZE } from "../../data/layout.ts";
import { helpPicture } from "../../help/helpPictures.ts";
import { SCREEN_LAYOUT } from "../../layout/screen.ts";
import { CARD_LAYOUT, cardRowIn } from "../../presentation/cardLayout.ts";
import { cardFor, MAX_CARD_OPTIONS } from "../../rules/cardViews.ts";
import { formatDollars } from "../../rules/effectText.ts";
import { read } from "../../rules/units.ts";
import { FakeDocument, type FakeElement, fakeLayer } from "../../testing/fakeDom.ts";
import { fakeKeyboard, keyboardOf } from "../../testing/fakeKeyboard.ts";
import { gameFont } from "../../testing/fontInk.ts";
import { ownArtFrames } from "../../testing/ownArtFrames.ts";
import type { NativeGesture } from "../../ui/dom/modalLifecycle.ts";
import { REFUSAL_RED } from "../../ui/dom/refusal.ts";
import { domScale } from "../../ui/domScale.ts";
import { REFUSE } from "../../ui/refuse.ts";
import { TEXT_SCALE } from "../../ui/textFit.ts";
import { showChoiceCards } from "./choiceCards.ts";

afterEach(() => vi.useRealTimers());

async function mount(
  kind: "cards" | "zones",
  {
    canvasWidth = SCREEN_LAYOUT.screen.width,
    gesture,
    hallPass = false,
    picture = false,
    refused = 1,
  }: {
    canvasWidth?: number;
    gesture?: NativeGesture;
    hallPass?: boolean;
    picture?: boolean;
    refused?: number;
  } = {},
) {
  vi.useFakeTimers();
  const help = helpPicture(gameData, kind);
  const source = help.card!.source;
  const original =
    hallPass && source.kind === "encounter"
      ? cardFor(
          gameData,
          { ...help.walk.run, skipPass: { gear: "hallPass", kind: "gear" } },
          source,
        )
      : help.card!;
  // The first refused options are ones the walk cannot afford.
  const view = {
    ...original,
    options: original.options.map((option, index) =>
      index < refused
        ? {
            ...option,
            availability: { enabled: false as const, reason: "not enough money" as const },
          }
        : option,
    ),
  };
  const doc = new FakeDocument();
  Object.assign(doc.defaultView, {
    clearTimeout: globalThis.clearTimeout,
    performance: { now: () => Date.now() },
    setTimeout: globalThis.setTimeout,
  });
  fakeKeyboard(doc);
  const { element, layer } = fakeLayer(
    doc,
    domScale(1, { ...SCREEN_LAYOUT.screen, width: canvasWidth }),
  );
  const choose = vi.fn();
  const accepts = vi.fn(() => true);
  const requests = new Map<string, Promise<unknown>>();
  const shown = showChoiceCards(layer, {
    accepts,
    artUrl: (path) => path,
    choose,
    closeLabel: gameData.menuText.common,
    data: gameData,
    entries: [
      ...view.options.map((option) => ({
        choice: option.index,
        enabled: option.availability.enabled,
        option,
      })),
      ...(view.skip ? [{ choice: "skip" as const, enabled: true }] : []),
    ],
    everyFrame: () => () => {},
    fonts: {
      body: gameFont("font-body"),
      display: gameFont("font-display"),
      title: gameFont("font-title"),
    },
    ...(gesture === undefined ? {} : { gesture }),
    headHome: kind === "zones" ? vi.fn() : null,
    imageSize: (key) => {
      const png = readFileSync(new URL(`../../../public/art/images/${key}.png`, import.meta.url));
      return { height: png.readUInt32BE(20), width: png.readUInt32BE(16) };
    },
    keyed: true,
    loadSheet: (path) => {
      let request = requests.get(path);
      if (request === undefined) {
        request = Promise.resolve(ownArtFrames(path));
        requests.set(path, request);
      }
      return request;
    },
    now: () => 0,
    picture,
    pillColours: () => undefined,
    reduced: true,
    reducedMotion: () => true,
    subtitle: gameData.runText.card.pickOne,
    toGame: (point) => point,
    view,
  });
  await vi.runAllTimersAsync();
  const groups = element.all().filter((node) => node.className === "adw-choice-group");
  const options = groups.map((group) => group.children.at(-1)!);
  const dialog = element.all().find((node) => node.getAttribute("role") === "dialog")!;
  return { accepts, choose, dialog, doc, element, groups, layer, options, requests, shown, view };
}

it("paints small and held cost plaques and larger type at fractional fit", async () => {
  const canvasWidth = 575;
  const { element, groups, options, shown, view } = await mount("cards", { canvasWidth });
  const cost = formatDollars(view.options[0]!.cost);
  const isCost = (node: FakeElement) => node.style.backgroundImage?.includes("/card-cost");
  const px = (node: FakeElement, property: string) =>
    Number.parseFloat(node.style.getPropertyValue(property));
  const group = groups[0]!;
  const small = group.children.find((node) => node.children.some(isCost))!;
  const parts = small.children.filter(isCost);
  expect(parts).toHaveLength(9);
  const partsRight = Math.max(...parts.map((part) => px(part, "left") + px(part, "width")));
  const partsBottom = Math.max(...parts.map((part) => px(part, "top") + px(part, "height")));
  expect(partsRight).toBe(px(small, "width"));
  expect(partsBottom).toBe(px(small, "height"));
  shown.setLarge(0);
  const heldGroup = element
    .all()
    .find((node) => !node.hidden && node.classList.contains("adw-choice-held"))!;
  const held = heldGroup.children.find(isCost)!;
  const { backgroundSize, height, width } = held.style;
  expect(backgroundSize).toBe(`${width} ${height}`);
  expect(px(small, "width")).toBeGreaterThan(CARD_LAYOUT.badge.width);
  expect(px(held, "width")).toBeGreaterThan(CARD_LAYOUT.large.badge.width);
  expect(options[0]!.getAttribute("aria-label")).toContain(cost);
  for (const card of [group, heldGroup]) {
    const label = card
      .all()
      .find((child) => child.classList.contains("adw-font-body") && child.textContent === cost)!;
    expect(px(label, "font-size")).toBeCloseTo(
      (8 * canvasWidth * TEXT_SCALE) / SCREEN_LAYOUT.screen.width,
    );
  }
  shown.destroy();
});

it.each(["cards", "zones"] as const)(
  "mounts %s with original metadata, Kit options and a reversible held view",
  async (kind) => {
    const { choose, element, groups, layer, options, requests, shown, view } = await mount(kind);
    expect(groups.length).toBe(view.options.length + (view.skip ? 1 : 0));
    expect(options.every((option) => option.tagName === "button")).toBe(true);
    expect(options.map((option) => option.getAttribute("aria-disabled"))).toEqual(
      options.map((_, index) => (index === 0 ? "true" : null)),
    );
    expect(layer.input.accepts()).toBe(false);
    const pressed = groups[1]!;
    expect(
      pressed.children.some((part) => part.classList.contains("adw-choice-refusal-band")),
    ).toBe(true);
    shown.setPressed(1);
    expect(groups.filter((group) => group.classList.contains("adw-choice-pressed"))).toEqual([
      pressed,
    ]);
    shown.setPressed(undefined);
    expect(groups.some((group) => group.classList.contains("adw-choice-pressed"))).toBe(false);
    shown.setLarge(0);
    expect(groups.every((group) => group.hidden)).toBe(true);
    // The held view takes no focus, so it has no control to outline or press.
    const held = element
      .all()
      .find((node) => node.classList.contains("adw-choice-held") && !node.hidden)!;
    expect(held.all().some((node) => node.tagName === "button")).toBe(false);
    shown.setLarge(undefined);
    expect(groups.every((group) => !group.hidden)).toBe(true);
    options[1]!.fire("click", { detail: 0 });
    expect(choose).toHaveBeenCalledExactlyOnceWith(1);
    expect([...requests.keys()].some((path) => path.includes("-grey.json"))).toBe(false);
    shown.destroy();
    expect(layer.input.accepts()).toBe(true);
  },
);

it("starts on the first displayed option, cycles focus, and leaves confirmation to its button", async () => {
  const { accepts, choose, dialog, doc, options, shown, view } = await mount("cards", {
    hallPass: true,
  });
  expect(view.skip).toBe(true);
  for (const option of options) {
    const matches = option.matches.bind(option);
    vi.spyOn(option, "matches").mockImplementation((selector) =>
      selector === ":focus-visible" ? doc.activeElement === option : matches(selector),
    );
  }
  const key = (code: string, repeat = false, target = doc.activeElement ?? dialog) =>
    keyboardOf(doc).key(dialog, code, { repeat, target });
  expect(doc.activeElement).toBe(dialog);
  accepts.mockReturnValue(false);
  key("ArrowLeft");
  expect(doc.activeElement).toBe(dialog);
  accepts.mockReturnValue(true);
  const editing = doc.createElement("input");
  key("ArrowLeft", false, editing);
  expect(doc.activeElement).toBe(dialog);

  expect(key("ArrowRight").stopPropagation).toHaveBeenCalledOnce();
  expect(doc.activeElement).toBe(options[0]);
  key("ArrowUp", true);
  const skip = options.at(-1)!;
  expect(doc.activeElement).toBe(skip);
  expect(skip.getAttribute("aria-label")).toContain(gameData.runText.card.skip);
  for (const repeat of [false, true]) {
    const escape = key("Escape", repeat);
    expect(escape.preventDefault).toHaveBeenCalledOnce();
    expect(escape.stopImmediatePropagation).toHaveBeenCalledOnce();
  }
  expect(doc.activeElement).toBe(skip);
  expect(choose).not.toHaveBeenCalled();
  key("KeyJ");
  expect(doc.activeElement).toBe(options[0]);
  key("KeyL");
  expect(doc.activeElement).toBe(options[1]);
  shown.setLarge(1);
  key("ArrowRight");
  expect(doc.activeElement).toBe(options[1]);
  shown.setLarge(undefined);
  expect(choose).not.toHaveBeenCalled();
  const focused = options[1]!;
  Object.assign(focused, { click: () => focused.fire("click", { detail: 0 }) });
  focused.fire("keydown", { code: "KeyE", repeat: true, target: focused });
  expect(choose).not.toHaveBeenCalled();
  focused.fire("keydown", { code: "KeyF", repeat: false, target: focused });
  expect(choose).toHaveBeenCalledExactlyOnceWith(view.options[1]!.index);
  shown.destroy();
});

it("shows only the inert choices in a Help illustration", async () => {
  const { choose, dialog, doc, element, options, shown } = await mount("zones", { picture: true });
  expect(options.every((option) => option.tagName === "span")).toBe(true);
  expect(element.all().some((node) => node.style.backgroundImage?.includes("ui-strip-well"))).toBe(
    false,
  );
  const active = doc.activeElement;
  dialog.fire("keydown", { code: "ArrowLeft", target: dialog });
  expect(doc.activeElement).toBe(active);
  expect(choose).not.toHaveBeenCalled();
  expect(element.all().some((node) => node.classList.contains("adw-choice-held"))).toBe(false);
  shown.destroy();
});

// The two outer pixels hold the focus outline, on a pressed card too.
it("fits two outer pixels around each choice at every supported card count", () => {
  for (let count = 1; count <= MAX_CARD_OPTIONS; count += 1) {
    const rects = cardRowIn(SCREEN_LAYOUT.walkView, MAX_CARD_OPTIONS, count);
    for (const [index, rect] of rects.entries()) {
      expect(rect.x - 2).toBeGreaterThanOrEqual(0);
      expect(rect.y - 2).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width + 2).toBeLessThanOrEqual(SCREEN_LAYOUT.screen.width);
      expect(rect.y + rect.height + BUTTON_SIZE.press + 2).toBeLessThanOrEqual(
        SCREEN_LAYOUT.screen.height,
      );
      if (index > 0) {
        const previous = rects[index - 1]!;
        expect(previous.x + previous.width + 2).toBeLessThan(rect.x - 2);
      }
    }
  }
});

it("keeps a refused option focusable and silent, and refuses its keys one card at a time", async () => {
  const { accepts, choose, groups, options, shown } = await mount("cards", { refused: 2 });
  const refused = options[0] as FakeElement;
  expect(options[1]!.getAttribute("aria-disabled")).toBe("true");
  expect(refused.tabIndex).toBe(0);
  expect(refused.getAttribute("aria-description")).toBeNull();
  refused.removeAttribute("aria-disabled");
  accepts.mockReturnValueOnce(false);
  refused.fire("click", { detail: 0 });
  expect(refused.getAttribute("aria-disabled")).toBe("true");
  expect(groups[0]!.hasAttribute(REFUSAL_RED)).toBe(false);
  refused.fire("click", { detail: 0 });
  expect(choose).not.toHaveBeenCalled();
  expect(groups[0]!.hasAttribute(REFUSAL_RED)).toBe(true);
  expect(groups[0]!.classList.contains("adw-refusing-still")).toBe(true);
  options[1]!.fire("click", { detail: 0 });
  shown.refuse(1);
  expect(groups[1]!.hasAttribute(REFUSAL_RED)).toBe(false);
  vi.advanceTimersByTime(REFUSE.stepMs * REFUSE.steps);
  expect(groups[0]!.hasAttribute(REFUSAL_RED)).toBe(false);
  expect(groups[0]!.classList.contains("adw-refusing-still")).toBe(false);
  shown.refuse(0);
  expect(groups[0]!.hasAttribute(REFUSAL_RED)).toBe(true);
  shown.destroy();
});

it("gives secondary activation only to an available option without a primary contact", async () => {
  const gesture = { down: vi.fn(), up: vi.fn(() => true) };
  const { choose, dialog, doc, options, shown } = await mount("cards", { gesture });
  const refused = options[0]!;
  const available = options[1]!;
  for (const option of [refused, available]) {
    Object.assign(option, { click: () => option.fire("click", { detail: 0 }) });
  }
  Object.assign(doc.defaultView, { PointerEvent: class {} });
  const send = (target: FakeElement, type: "pointerdown" | "contextmenu" | "pointerup") => {
    const event = {
      button: 2,
      buttons: type === "pointerup" ? 0 : 2,
      cancelable: true,
      clientX: 10,
      clientY: 10,
      composedPath: () => [target],
      isPrimary: true,
      pointerId: 7,
      pointerType: "mouse",
      preventDefault: vi.fn(),
      stopImmediatePropagation: vi.fn(),
      target,
      timeStamp: Date.now(),
      type,
    };
    doc.defaultView.fire(type, event);
    // An unclaimed contact can reach the choice surface's primary gesture listeners.
    if (event.stopImmediatePropagation.mock.calls.length === 0) {
      if (type === "pointerdown") {
        dialog.fire(type, event);
      } else if (type === "pointerup") {
        doc.fire(type, event);
      }
    }
    return event.preventDefault;
  };
  for (const target of [dialog, refused]) {
    send(target, "pointerdown");
    expect(send(target, "contextmenu")).not.toHaveBeenCalled();
    expect(send(target, "pointerup")).not.toHaveBeenCalled();
  }
  send(available, "pointerdown");
  expect(send(available, "contextmenu")).toHaveBeenCalledOnce();
  expect(choose).not.toHaveBeenCalled();
  expect(send(available, "pointerup")).toHaveBeenCalledOnce();
  expect(choose).toHaveBeenCalledExactlyOnceWith(1);
  expect(doc.activeElement).toBe(available);
  expect(gesture.down).not.toHaveBeenCalled();
  expect(gesture.up).not.toHaveBeenCalled();
  shown.destroy();
});

it("suppresses compatibility mouse input only for an admitted touch on a choice", async () => {
  const gesture = { down: vi.fn(), up: vi.fn(() => true) };
  const { dialog, doc, options, shown } = await mount("cards", { gesture });
  const option = options[1]!;
  const press = (pointerType: string, target: FakeElement) => {
    const pointer = {
      button: 0,
      isPrimary: true,
      pointerId: 7,
      pointerType,
      preventDefault: vi.fn(),
      target,
    };
    dialog.fire("pointerdown", { ...pointer, type: "pointerdown" });
    doc.fire("pointerup", { ...pointer, type: "pointerup" });
    return pointer;
  };
  expect(press("touch", option).preventDefault).toHaveBeenCalledOnce();
  expect(gesture.up).toHaveBeenLastCalledWith(
    expect.objectContaining({ pointerType: "touch", target: option }),
    false,
  );
  expect(press("mouse", option).preventDefault).not.toHaveBeenCalled();
  expect(press("touch", dialog).preventDefault).not.toHaveBeenCalled();
  shown.destroy();
});

it.each([false, true])(
  "gives the scene every pointer press that starts on an option (scene handled: %s)",
  async (handled) => {
    const { choose, dialog, doc, options, shown } = await mount("cards", {
      gesture: { up: () => handled },
    });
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
      target: options[1],
      timeStamp: Date.now(),
      type,
    });
    // The shared hold handling claims no hold on the option.
    dialog.fire("pointerdown", pointer("pointerdown"));
    vi.advanceTimersByTime(read(gameData.tuning, "seconds", "holdSeconds") * 1000);
    expect(choose).not.toHaveBeenCalled();
    // Its click reaches no option action, whether or not the scene took the press.
    doc.fire("pointerup", pointer("pointerup"));
    const click = pointer("click");
    dialog.fire("click", click);
    expect(click.stopImmediatePropagation).toHaveBeenCalled();
    shown.destroy();
  },
);
