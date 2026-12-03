import { itemAt } from "@andornaut/game-kit/runtime/arrays";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { expect, it, vi } from "vitest";

import { gameData } from "../../data/index.ts";
import { createNativeHomeView } from "../../home/dom/screen.ts";
import { HOME_LAYOUT } from "../../home/homeLayout.ts";
import { walkerSays } from "../../home/homeLines.ts";
import { homeSections } from "../../home/sections.ts";
import { homeSelectionViews } from "../../home/selectionView.ts";
import { slotSign } from "../../home/slotSign.ts";
import { homeSpeechView } from "../../home/speechView.ts";
import { FakeDocument, type FakeElement } from "../../testing/fakeDom.ts";
import { documentTabOrder, inReadingOrder } from "../../testing/focusOrder.ts";
import { gameFont } from "../../testing/fontInk.ts";
import { ownArtFrames } from "../../testing/ownArtFrames.ts";
import { newPlayerSave } from "../../testing/saves.ts";
import {
  dogFace,
  dogTiles,
  gearIds,
  gearSlots,
  pocketTile,
  rosterOrder,
  type Target,
  targetId,
  walkerFace,
  walkerIds,
  walkerTiles,
} from "./targets.ts";

it("takes native Tab through the Start screen's controls in reading order", () => {
  const doc = new FakeDocument();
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
    { activate: vi.fn(), hold: vi.fn(), pillColours: () => undefined },
    {
      bonus: null,
      bubbleInteractive: true,
      focus: undefined,
      gearBadge: undefined,
      sections: homeSections(gameData, save.owned, { loadout, walker: save.walker }),
      selections,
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
  const rects = new Map<string, Rect>([
    ["bubble", speech.rect],
    ["slotSign", HOME_LAYOUT.slotSign.hit],
    ["start", HOME_LAYOUT.startButton],
    ...selections.map(({ hit, id }) => [id, hit] as const),
  ]);
  const ids = new Map([...view.controls].map(([id, control]) => [control, id]));
  const order = documentTabOrder(view.element as unknown as FakeElement).map((control) =>
    ids.get(control as unknown as HTMLButtonElement),
  );
  expect(order).toHaveLength(view.controls.size);
  expect(order.slice(0, 2)).toEqual(["bubble", "slotSign"]);
  expect(order.at(-1)).toBe("start");
  expect(inReadingOrder(order.map((id) => rects.get(id!)!))).toBe(true);
  view.dispose();
});
