import "../../ui/dom/buttonReset.css";

import type { Rect } from "@andornaut/game-kit/runtime/rect";
import type { BitmapFont } from "@andornaut/game-kit/runtime/text/bitmapFont";

import { SCREEN_CONFIG } from "../../data/index.ts";
import {
  createGameButton,
  createTextLine,
  type DomArtSource,
  fillPart,
  placeText,
  setBox,
  setFocusRingBox,
  spokenText,
} from "../../ui/dom/index.ts";
import {
  deviceX,
  deviceY,
  type DomScale,
  gridRect,
  gridTransform,
  gridX,
  gridY,
  PALETTE,
} from "../../ui/index.ts";
import {
  type GearPictureFallback,
  HOME_LAYOUT,
  type HomeSelectionView,
  type HomeSpeechView,
  type Sections,
  type slotSign,
} from "../index.ts";
import { createGearBadge } from "./gearBadge.ts";
import { createHomeSections } from "./sections.ts";
import {
  createHomeSelection,
  type NativeHomeSelection,
  type SelectionMotion,
} from "./selections.ts";
import { createSlotSign } from "./slotSign.ts";
import { createHomeSpeech } from "./speech.ts";
import { createStartControl, type NativeStartControl } from "./startControl.ts";
export interface NativeHomeSource extends DomArtSource {
  readonly hasArt: (key: string) => boolean;
  readonly imageSize: (key: string) => {
    readonly width: number;
    readonly height: number;
  };
  readonly isSheet: (key: string) => boolean;
  readonly disabledKey: (key: string) => string;
}
export interface NativeHomeView {
  readonly element: HTMLElement;
  readonly controls: ReadonlyMap<string, HTMLButtonElement>;
  readonly selections: ReadonlyMap<string, NativeHomeSelection>;
  readonly start: NativeStartControl;
  readonly speech: ReturnType<typeof createHomeSpeech>;
  readonly slot: ReturnType<typeof createSlotSign> | undefined;
  readonly gearBadge: ReturnType<typeof createGearBadge> | undefined;
  readonly ready: Promise<readonly string[]>;
  readonly usesNativeShopBoard: boolean;
  place(scale: DomScale, motion: (id: string) => SelectionMotion): void;
  // Places the Pet shop's face and focus ring, boardY rows from rest.
  placeShopBoard(scale: DomScale, boardY: number, pressed?: boolean): void;
  dispose(): void;
}
// The home picker is drawn from its immutable view, independently of world actors and cameras.
export function createNativeHomeView(
  doc: Document,
  source: NativeHomeSource,
  fonts: {
    readonly body: BitmapFont;
    readonly title: BitmapFont;
  },
  context: {
    readonly activate: (id: string) => void;
    readonly hold: (id: string) => void;
    readonly pillColours: (index: number) =>
      | {
          readonly name: number;
          readonly pill: number;
        }
      | undefined;
  },
  snapshot: {
    readonly sections: Sections;
    readonly bonus: string | null;
    readonly selections: readonly HomeSelectionView[];
    readonly speech: HomeSpeechView;
    readonly bubbleInteractive: boolean;
    readonly shopName: string;
    readonly boardFrames?: readonly [HTMLCanvasElement, HTMLCanvasElement];
    readonly streetSign: string;
    readonly slot:
      | {
          readonly sign: NonNullable<ReturnType<typeof slotSign>>;
          readonly crop: Rect;
        }
      | undefined;
    readonly gearBadge:
      | {
          readonly rect: Rect;
          readonly key: string;
          readonly scale: number;
          readonly fallback: GearPictureFallback;
        }
      | undefined;
    readonly start: {
      readonly label: string;
      readonly loading: string;
      readonly unavailable: string | undefined;
      readonly waitingAlpha: number;
    };
  },
): NativeHomeView {
  const element = doc.createElement("div");
  element.className = "adw-dialog adw-picker-surface";
  const divider = fillPart(doc, {
    colour: PALETTE.plum,
    rect: {
      height: 1,
      width: SCREEN_CONFIG.width,
      x: 0,
      y: HOME_LAYOUT.gateBar.y + HOME_LAYOUT.gateBar.height - 1,
    },
  });
  element.append(divider.element);
  const sections = createHomeSections(doc, source, fonts.title, snapshot);
  element.append(sections.element);
  // Controls in reading order, which is their focus order: the yard's speech bubble, the Pet shop
  // right of it and the dog slot sign hung from the shop, then the tiles row by row, then Start.
  // Only the Pet shop's control overlaps others, and it takes no taps.
  const controls = new Map<string, HTMLButtonElement>();
  const speech = createHomeSpeech(doc, source, fonts, context.pillColours, snapshot.speech);
  const speechName = snapshot.speech.lines.map(spokenText).join(" ");
  const speechButton = snapshot.bubbleInteractive ? interactiveSpeech() : undefined;
  function interactiveSpeech() {
    const spoken = doc.createElement("span");
    spoken.className = "ui-visually-hidden";
    spoken.textContent = speechName;
    speech.element.setAttribute("aria-hidden", "true");
    return createGameButton(doc, {
      admitNativeClick: (event) => event.detail === 0,
      appearance: { className: "adw-button adw-start-speech" },
      content: { children: [speech.element, spoken], kind: "compound" },
      getAction: () => ({ activate: () => context.activate("bubble") }),
      skin: "authored",
    });
  }
  const speechControl = speechButton?.element ?? doc.createElement("div");
  if (speechButton === undefined) {
    speechControl.className = "adw-button adw-reset-button";
    speechControl.setAttribute("aria-label", speechName);
    speechControl.append(speech.element);
  } else {
    controls.set("bubble", speechButton.element);
  }
  speechControl.style.pointerEvents = speechButton === undefined ? "none" : "auto";
  element.append(speechControl);
  const boardFrames = snapshot.boardFrames;
  const boardArt = boardFrames === undefined ? undefined : doc.createElement("canvas");
  const boardContext = boardArt?.getContext("2d") ?? undefined;
  if (boardArt !== undefined) {
    boardArt.style.position = "absolute";
  }
  // The yard owns pointer gestures. The face carries the board art when its frames are ready.
  const shopButton = createGameButton(doc, {
    admitNativeClick: (event) => event.detail === 0,
    appearance: { className: "adw-button adw-pet-shop-sign" },
    content: {
      ...(boardContext === undefined || boardArt === undefined ? {} : { icon: boardArt }),
      kind: "icon",
      name: snapshot.shopName,
    },
    ...(boardContext === undefined ? {} : { pointer: "caller" as const }),
    getAction: () => ({ activate: () => context.activate("petShop") }),
    skin: "authored",
  });
  const shopControl = shopButton.element;
  shopControl.style.pointerEvents = "none";
  Object.assign(shopButton.face.style, {
    ...(boardContext === undefined ? { inset: "0" } : {}),
    pointerEvents: "none",
    position: "absolute",
  });
  let shopRingKey = "";
  element.append(shopControl);
  controls.set("petShop", shopControl);
  const slot =
    snapshot.slot === undefined
      ? undefined
      : createSlotSign(
          doc,
          source,
          fonts.body,
          () => context.activate("slotSign"),
          { crop: snapshot.slot.crop },
          snapshot.slot.sign,
        );
  if (slot !== undefined) {
    element.append(slot.element);
    controls.set("slotSign", slot.element);
  }
  const selections = new Map(
    snapshot.selections.map((tile) => [
      tile.id,
      createHomeSelection(
        doc,
        source,
        fonts,
        {
          activate: () => context.activate(tile.id),
          hold: () => context.hold(tile.id),
        },
        tile,
      ),
    ]),
  );
  for (const [id, view] of selections) {
    element.append(view.element);
    controls.set(id, view.element);
  }
  const start = createStartControl(doc, fonts.title, {
    ...snapshot.start,
    activate: () => context.activate("start"),
  });
  element.append(start.element);
  controls.set("start", start.element);
  const gearBadge =
    snapshot.gearBadge === undefined
      ? undefined
      : createGearBadge(doc, source, fonts.title, snapshot.gearBadge);
  if (gearBadge !== undefined) {
    element.append(gearBadge.element);
  }
  const signLine = {
    capTop: HOME_LAYOUT.streetSign.y,
    centre: "ink",
    centreX: HOME_LAYOUT.streetSign.x,
    colour: PALETTE.white,
    font: "title",
    scale: HOME_LAYOUT.streetSign.scale,
    text: snapshot.streetSign,
  } as const;
  const sign = createTextLine(doc, signLine);
  element.append(sign);
  let frameKey = "";
  return {
    controls,
    dispose: () => {
      speechButton?.dispose();
      shopButton.dispose();
      start.dispose();
      slot?.dispose();
      selections.forEach((selection) => selection.dispose());
      element.remove();
    },
    element,
    gearBadge,
    place: (scale, motion) => {
      const key = [scale.unit, scale.dpr, scale.origin.x, scale.origin.y].join(":");
      if (key !== frameKey) {
        frameKey = key;
        element.style.width = `${deviceX(scale, SCREEN_CONFIG.width)}px`;
        element.style.height = `${deviceY(scale, SCREEN_CONFIG.height)}px`;
        element.style.transform = gridTransform(scale);
        divider.place(scale);
        sections.place(scale);
        placeText(fonts.title, scale, { x: 0, y: 0 }, sign, signLine);
        setBox(speechControl, gridRect(scale, snapshot.speech.rect));
        setBox(shopControl, gridRect(scale, HOME_LAYOUT.petShop.hit));
        const speechX = gridX(scale, snapshot.speech.rect.x);
        const speechY = gridY(scale, snapshot.speech.rect.y);
        speech.element.style.transform = `translate(${-speechX}px,${-speechY}px)`;
      }
      speech.place(scale);
      for (const [id, control] of selections) {
        control.place(scale, motion(id));
      }
    },
    placeShopBoard: (scale, boardY, pressed = false) => {
      const key = [scale.unit, scale.dpr, scale.origin.x, scale.origin.y, boardY, pressed].join(
        ":",
      );
      if (key === shopRingKey) {
        return;
      }
      shopRingKey = key;
      const hit = gridRect(scale, HOME_LAYOUT.petShop.hit);
      const board = gridRect(scale, {
        ...HOME_LAYOUT.petShop.board,
        y: HOME_LAYOUT.petShop.board.y + boardY,
      });
      const face = { ...board, left: board.left - hit.left, top: board.top - hit.top };
      if (boardContext === undefined || boardArt === undefined || boardFrames === undefined) {
        setFocusRingBox(hit, face, shopControl);
      } else {
        // The skin supplies the face box; the Kit rings that face within the original hit button.
        setBox(shopButton.face, face);
        paintShopBoard(
          scale,
          { x: board.left, y: board.top },
          boardY,
          boardContext,
          boardFrames[pressed ? 1 : 0],
        );
        shopButton.setPressed(pressed);
      }
    },
    ready: Promise.all([
      sections.ready,
      speech.ready,
      ...(slot === undefined ? [] : [slot.ready]),
      ...(gearBadge === undefined ? [] : [gearBadge.ready]),
      ...[...selections.values()].map(({ ready }) => ready),
    ]).then((groups) => [...new Set(groups.flat())]),
    selections,
    slot,
    speech,
    start,
    usesNativeShopBoard: boardContext !== undefined,
  };
}

// The yard mask composites a screen-sized texture with rounded outer edges. Sample its
// authored rows at backing pixel centres and retain nearest-neighbour sampling across each row.
function paintShopBoard(
  scale: DomScale,
  face: { readonly x: number; readonly y: number },
  boardY: number,
  context: CanvasRenderingContext2D,
  art: HTMLCanvasElement,
): void {
  const viewWidth = deviceX(scale, SCREEN_CONFIG.width);
  const viewHeight = deviceY(scale, SCREEN_CONFIG.height);
  const unitX = viewWidth / SCREEN_CONFIG.width;
  const boardX = HOME_LAYOUT.petShop.board.x;
  const boardYInView = HOME_LAYOUT.petShop.board.y + boardY;
  const x = boardX * unitX;
  const left = Math.round(x);
  const width = Math.round((boardX + art.width) * unitX) - left;
  const edgeY = (at: number) => Math.ceil((at * viewHeight) / SCREEN_CONFIG.height - 0.5);
  const top = edgeY(boardYInView);
  const height = edgeY(boardYInView + art.height) - top;
  const { canvas } = context;
  canvas.width = width;
  canvas.height = height;
  setBox(canvas, { height, left: left - face.x, top: top - face.y, width });
  context.imageSmoothingEnabled = false;
  for (let row = 0; row < height; row += 1) {
    const sampleY = ((2 * (top + row) + 1) * SCREEN_CONFIG.height) / (2 * viewHeight);
    const sourceY = Math.floor(sampleY) - boardYInView;
    context.drawImage(art, 0, sourceY, art.width, 1, x - left, row, art.width * unitX, 1);
  }
}
