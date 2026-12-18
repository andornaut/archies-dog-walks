import { itemAt } from "@andornaut/game-kit/runtime/arrays";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { expect, it, vi } from "vitest";

import { gameData } from "../../data/index.ts";
import { createNativeHomeView } from "../../home/dom/screen.ts";
import { createNativeHomeSession } from "../../home/dom/session.ts";
import { HOME_LAYOUT } from "../../home/homeLayout.ts";
import { walkerSays } from "../../home/homeLines.ts";
import { homeSections } from "../../home/sections.ts";
import { homeSelectionViews } from "../../home/selectionView.ts";
import { slotSign } from "../../home/slotSign.ts";
import { homeSpeechView } from "../../home/speechView.ts";
import { FakeDocument, type FakeElement, fakeLayer } from "../../testing/fakeDom.ts";
import { documentTabOrder, inReadingOrder } from "../../testing/focusOrder.ts";
import { gameFont } from "../../testing/fontInk.ts";
import { ownArtFrames } from "../../testing/ownArtFrames.ts";
import { newPlayerSave } from "../../testing/saves.ts";
import { spokenText } from "../../ui/dom/index.ts";
import { domScale } from "../../ui/domScale.ts";
import {
  dogFace,
  dogTiles,
  gearIds,
  gearSlots,
  homeTargetAt,
  nativeTarget,
  pocketTile,
  rosterOrder,
  type Target,
  targetId,
  walkerFace,
  walkerIds,
  walkerTiles,
} from "./targets.ts";

// The Start screen's native view on a first visit, with the dog slot sign and a bubble to tap.
function startView(
  doc: FakeDocument,
  {
    activate,
    bubbleInteractive = false,
  }: {
    readonly activate: (id: string) => void;
    readonly bubbleInteractive?: boolean;
  } = { activate: vi.fn() },
) {
  const fonts = { body: gameFont("font-body"), title: gameFont("font-title") };
  const save = newPlayerSave;
  const loadout = save.lastLoadout;
  const cells = <Id>(
    ids: readonly Id[],
    rects: Rect[],
    face: (rect: Rect) => Rect,
    target: (id: Id) => Target,
  ) =>
    ids.map((id, index) => {
      const hit = itemAt(rects, index);
      return { feedbackId: targetId(target(id)), hit, id, rect: face(hit) };
    });
  const selections = homeSelectionViews(gameData, fonts.body, true, {
    dogs: cells(rosterOrder(), dogTiles(), dogFace, (dog) => ({ dog, kind: "dog" })),
    gear: cells(gearIds(), gearSlots(), pocketTile, (gear) => ({ gear, kind: "gear" })),
    loadout,
    save,
    walkers: cells(walkerIds(), walkerTiles(), walkerFace, (walker) => ({
      kind: "walker",
      walker,
    })),
  });
  const speech = homeSpeechView(gameData, fonts.body, undefined, {
    owner: null,
    paragraphs: [walkerSays(gameData, "firstVisit", null)],
  });
  const sign = slotSign(gameData, save.owned, save.bankCents);
  const view = createNativeHomeView(
    doc as unknown as Document,
    {
      artUrl: (path) => path,
      disabledKey: (key) => key,
      hasArt: () => false,
      imageSize: () => ({ height: 16, width: 16 }),
      isSheet: (key) => key.startsWith("face-"),
      loadSheet: async (path) => ownArtFrames(path),
    },
    fonts,
    { activate, hold: vi.fn(), pillColours: () => undefined },
    {
      bonus: null,
      bubbleInteractive,
      gearBadge: undefined,
      sections: homeSections(gameData, save.owned, { loadout, walker: save.walker }),
      selections,
      shopName: gameData.homeText.shop.title,
      slot: { crop: HOME_LAYOUT.slotSign.hit, sign: sign! },
      speech,
      start: {
        label: gameData.homeText.startWalk,
        loading: gameData.homeText.startLoading,
        unavailable: undefined,
        waitingAlpha: 1,
      },
      streetSign: gameData.homeText.gateSign,
    },
  );
  return { selections, speech, view };
}

it("takes native Tab through the Start screen's controls in reading order", () => {
  const doc = new FakeDocument();
  const { selections, speech, view } = startView(doc, {
    activate: vi.fn(),
    bubbleInteractive: true,
  });
  const rects = new Map<string, Rect>([
    ["bubble", speech.rect],
    ["petShop", HOME_LAYOUT.petShop.hit],
    ["slotSign", HOME_LAYOUT.slotSign.hit],
    ["start", HOME_LAYOUT.startButton],
    ...selections.map(({ hit, id }) => [id, hit] as const),
  ]);
  const ids = new Map([...view.controls].map(([id, control]) => [control, id]));
  const order = documentTabOrder(view.element as unknown as FakeElement).map((control) =>
    ids.get(control as unknown as HTMLButtonElement),
  );
  expect(order).toHaveLength(view.controls.size);
  // The Pet shop's press area starts right of the bubble and above the dog slot sign it holds, so
  // it reads between them; the rest share no area and read in order.
  expect(order.slice(0, 3)).toEqual(["bubble", "petShop", "slotSign"]);
  expect(order.at(-1)).toBe("start");
  const shop = HOME_LAYOUT.petShop.hit;
  expect(speech.rect.y < shop.y && shop.y < HOME_LAYOUT.slotSign.hit.y).toBe(true);
  expect(speech.rect.x < shop.x).toBe(true);
  const apart = order.filter((id) => id !== "petShop");
  expect(inReadingOrder(apart.map((id) => rects.get(id!)!))).toBe(true);
  view.dispose();
});

it("activates the Pet shop's Tab stop as a tap on the shop, and leaves taps to the yard", async () => {
  const doc = new FakeDocument();
  const { layer } = fakeLayer(doc, domScale(1, { height: 560, width: 360, x: 0, y: 0 }));
  const activate = vi.fn();
  const session = createNativeHomeSession(layer, {
    accepts: () => true,
    cancel: vi.fn(),
    down: vi.fn(),
    move: vi.fn(),
    painted: vi.fn(),
    up: vi.fn(),
  });
  const { view } = startView(doc, { activate, bubbleInteractive: true });
  session.replace(view);
  await vi.waitFor(() => expect(session.accepts()).toBe(true));
  const control = view.controls.get("petShop") as unknown as FakeElement;
  // It draws nothing but the focus ring, so it keeps full opacity.
  expect(control.style.opacity).toBeUndefined();
  expect(control.style.pointerEvents).toBe("none");
  expect(control.getAttribute("aria-label")).toBe(gameData.homeText.shop.title);
  control.fire("click", { detail: 1 });
  expect(activate).not.toHaveBeenCalled();
  const overlay = layer.input.open();
  control.fire("click", { detail: 0 });
  expect(activate).not.toHaveBeenCalled();
  overlay.close();
  control.fire("click", { detail: 0, stopPropagation: () => undefined, timeStamp: 1 });
  expect(activate.mock.calls).toEqual([["petShop"]]);
  const yard = { bubbleHits: [], exit: false, naming: () => false, signShown: () => false };
  const shop = HOME_LAYOUT.petShop.hit;
  const tap = homeTargetAt(yard, shop.x + shop.width / 2, shop.y + shop.height / 2);
  expect(nativeTarget("petShop")).toEqual(tap);
  session.dispose();
});

it("names the interactive speech button and leaves static speech out of Tab order", () => {
  const doc = new FakeDocument();
  const { speech, view } = startView(doc, { activate: vi.fn(), bubbleInteractive: true });
  const control = view.controls.get("bubble") as unknown as FakeElement;
  const decoration = view.speech.element as unknown as FakeElement;
  const name = control
    .all()
    .find((node) => node.className === "ui-visually-hidden" && !decoration.contains(node));
  expect(name?.textContent).toBe(speech.lines.map(spokenText).join(" "));
  expect(decoration.getAttribute("aria-hidden")).toBe("true");
  view.dispose();

  const passive = startView(doc).view;
  expect(passive.controls.has("bubble")).toBe(false);
  expect(passive.speech.element.parentElement?.tagName).toBe("div");
  expect(passive.speech.element.parentElement?.style.pointerEvents).toBe("none");
  passive.dispose();
});

it("dispatches a speech tap through the scene release and a hold through the Kit action once", async () => {
  const doc = new FakeDocument();
  const { layer } = fakeLayer(doc, domScale(1, { height: 560, width: 360, x: 0, y: 0 }));
  const activate = vi.fn();
  const up = vi.fn((_event: PointerEvent, cancelled: boolean) => {
    if (!cancelled) {
      activate("bubble");
    }
    return true;
  });
  const session = createNativeHomeSession(layer, {
    accepts: () => true,
    cancel: vi.fn(),
    down: vi.fn(),
    move: vi.fn(),
    painted: vi.fn(),
    up,
  });
  const { view } = startView(doc, { activate, bubbleInteractive: true });
  session.replace(view);
  await vi.waitFor(() => expect(session.accepts()).toBe(true));
  vi.useFakeTimers();
  try {
    Object.assign(doc.defaultView, {
      clearTimeout,
      performance: { now: () => Date.now() },
      setTimeout,
    });
    const root = session.element as unknown as FakeElement;
    const target = view.controls.get("bubble") as unknown as FakeElement;
    const pointer = (type: string) => ({
      button: 0,
      clientX: 24,
      clientY: 24,
      detail: 1,
      isPrimary: true,
      pointerId: 1,
      stopImmediatePropagation: vi.fn(),
      target,
      type,
    });
    for (const holds of [false, true]) {
      activate.mockClear();
      up.mockClear();
      root.fire("pointerdown", pointer("pointerdown"));
      if (holds) {
        vi.advanceTimersByTime(gameData.tuning.seconds.holdSeconds * 1000);
        expect(activate.mock.calls).toEqual([["bubble"]]);
      }
      doc.fire("pointerup", pointer("pointerup"));
      const click = pointer("click");
      root.fire("click", click);
      expect(click.stopImmediatePropagation).toHaveBeenCalled();
      expect(up).toHaveBeenCalledTimes(holds ? 0 : 1);
      expect(activate.mock.calls).toEqual([["bubble"]]);
    }
  } finally {
    session.dispose();
    vi.useRealTimers();
  }
});
