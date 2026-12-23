// The layer's stylesheet, served by the generated stylesheet module plugin (vite.config.ts) and
// linked as a file, since the page's CSP blocks a <style> a script adds.
import "@andornaut/game-kit/runtime/web/ui/dom/ui.css";
import "virtual:adw-ui.css";

import { cssHex } from "@andornaut/game-kit/runtime/colour";
import {
  createModalInputGate,
  type ModalInputGate,
} from "@andornaut/game-kit/runtime/input/modalInput";
import { requiredFontFace } from "@andornaut/game-kit/runtime/load/dom/requiredFonts";
import type { RequiredLoadingResource } from "@andornaut/game-kit/runtime/load/loadingAttempts";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import {
  createImageCache,
  type ImageCache,
  type Reveal,
  revealWhenDecoded,
} from "@andornaut/game-kit/runtime/web/ui/dom/imageReady";
import { writeLayoutProperties } from "@andornaut/game-kit/runtime/web/ui/dom/layoutProperties";
import {
  createModalLayer,
  type ModalLayer,
} from "@andornaut/game-kit/runtime/web/ui/dom/modalLayer";
import { setNineSlice } from "@andornaut/game-kit/runtime/web/ui/dom/sheetFrames";
import { setFocusRing } from "@andornaut/game-kit/runtime/web/ui/dom/uiTheme";

import { artUrl, domArtUrl } from "../../assets/files/index.ts";
import { DOM_STYLE_ART } from "../../assets/index.ts";
import { SLICES } from "../../data/index.ts";
import { createPressAdmission, type PressAdmission } from "../../pressAdmission.ts";
import { artPixel, type DomScale, domScale, PALETTE, sliceLengths } from "../index.ts";
import { cutDomArt } from "./domCuts.ts";
import { FOCUS_RING_ART_PIXELS } from "./focusRing.ts";
import { type RequiredAsset, requiredAssets, type RequiredAssetStatus } from "./requiredAssets.ts";
import { loadSheet, onSheetReady } from "./sheetFrames.ts";

// The HTML interface's layer: #ui in pages/play/index.html, over the canvas's box, its parts
// placed in game pixels by domScale. Only its controls take presses; everywhere else a press
// goes through to the canvas, unless a modal's backdrop covers the layer.

export const UI_LAYER_ID = "ui";

// The web fonts the layer's text draws in, by role, as the art manifest lists them.
export const WEB_FONTS = {
  body: { family: "ADW Body", path: "fonts/font-body.woff2" },
  display: { family: "ADW Display", path: "fonts/font-display.woff2" },
  title: { family: "ADW Title", path: "fonts/font-title.woff2" },
} as const;

// A browser lays a CSS length out in steps of 1/64 px.
const LAYOUT_STEP = 64;

export interface UiLayer {
  readonly element: HTMLElement;
  readonly input: ModalInputGate;
  readonly modal: ModalLayer;
  readonly press: PressAdmission;
  // The web fonts, one required-loading resource each, in WEB_FONTS order.
  readonly fonts: readonly RequiredLoadingResource[];
  assetStatus(): RequiredAssetStatus;
  failedAssets(): readonly string[];
  requireAssets(assets: readonly RequiredAsset[]): void;
  retryAssets(): void;
  // Resource changes only: subscribe, then read ready(). Repeated cached reveals do not notify.
  onReady(listener: () => void): () => void;
  // Asset settlement does not validate asset success; each view keeps its authored fallback.
  reveal(urls: readonly string[] | Promise<readonly string[]>, element: HTMLElement): Reveal;
  dispose(): void;
  // Calls listener after each change of scale, until the returned function is called.
  onScale(listener: (scale: DomScale) => void): () => void;
  // Whether every web font has loaded, so text never draws in a fallback face.
  ready(): boolean;
  scale(): DomScale;
  // Follows the canvas's box and the device pixel ratio: call before each frame draws. Writes
  // only on a change.
  update(): void;
}

// The canvas's box from its offsets up to body, which the layer is placed in: offsets ignore the
// page frame's turn, which turns body and the layer with it. Phaser sets the canvas's CSS size
// and, centring it, its left margin, which offsetLeft would round to a whole pixel. The corner is
// a step the browser lays out exactly, so the layer is where domScale takes it to be.
function canvasBox(canvas: HTMLCanvasElement): Rect {
  const margin = parseFloat(canvas.style.marginLeft);
  let x = Number.isFinite(margin) ? margin - canvas.offsetLeft : 0;
  let y = 0;
  for (
    let node: HTMLElement | null = canvas;
    node !== null && node !== document.body;
    node = node.offsetParent as HTMLElement | null
  ) {
    x += node.offsetLeft + (node === canvas ? 0 : node.clientLeft);
    y += node.offsetTop + (node === canvas ? 0 : node.clientTop);
  }
  const width = parseFloat(canvas.style.width) || canvas.offsetWidth;
  const height = parseFloat(canvas.style.height) || canvas.offsetHeight;
  const step = (value: number) => Math.round(value * LAYOUT_STEP) / LAYOUT_STEP;
  return { height, width, x: step(x), y: step(y) };
}

// The layer's art, from its DOM sheets.
const SOURCE = { artUrl: domArtUrl, loadSheet };

// The art cut from its sheets for CSS: the stylesheet's art.
const CUTS: RequiredAsset = { kind: "cuts", url: "dom-cuts" };

// The layer in doc over canvas, its web fonts loading. Throws where the page has no #ui, so the
// crash screen shows rather than a game that never finishes loading.
export function mountUiLayer(
  doc: Document,
  canvas: HTMLCanvasElement,
  viewBox?: (canvasBox: Rect) => Rect,
  press: PressAdmission = createPressAdmission(() => false),
): UiLayer {
  const element = doc.getElementById(UI_LAYER_ID);
  if (element === null) {
    throw new Error(`The page has no #${UI_LAYER_ID} element for the game's interface`);
  }
  for (const [name, colour] of Object.entries(PALETTE)) {
    element.style.setProperty(`--adw-${name}`, cssHex(colour));
  }
  const modal = createModalLayer(element);
  let disposed = false;
  const readyListeners = new Set<() => void>();
  const notifyReady = () => {
    if (!disposed) {
      for (const listener of [...readyListeners]) {
        listener();
      }
    }
  };
  // The art the layer's stylesheet names, as custom properties on the layer, each once cut.
  let styleArt: Promise<readonly string[]> | undefined;
  const cutStyleArt = () =>
    (styleArt ??= Promise.all(
      DOM_STYLE_ART.map(async ([kind, key]) => {
        const url = await cutDomArt(doc, SOURCE, kind, key);
        element.style.setProperty(`--adw-${key}`, `url("${url}")`);
        if (key === "ui-detail-card") {
          setNineSlice("adw-ui-detail-card", { slice: SLICES[key], url }, element);
        }
        return url;
      }),
    ).catch((error: unknown) => {
      styleArt = undefined;
      throw error;
    }));
  void cutStyleArt().catch(() => undefined);
  const required = requiredAssets(doc, notifyReady, async () => {
    await cutStyleArt();
  });
  const unsubscribeSheets = onSheetReady(notifyReady);
  const decoded = createImageCache(doc);
  const requested = new Set<string>();
  const cache: ImageCache = {
    decoded(urls) {
      const fresh = urls.some((url) => !requested.has(url));
      urls.forEach((url) => requested.add(url));
      const settled = decoded.decoded(urls);
      if (fresh) {
        void settled.then(notifyReady);
      }
      return settled;
    },
    retain(urls) {
      void cache.decoded(urls);
    },
  };
  const pending = new Set<Reveal>();
  const fonts = Object.values(WEB_FONTS).map(({ family, path }) => {
    const font = requiredFontFace(
      { document: doc, loading: "eager" },
      {
        descriptors: { display: "block" },
        family,
        source: `url("${artUrl(path)}") format("woff2")`,
      },
    );
    if (font === undefined) {
      throw new Error("This browser cannot load web fonts");
    }
    return font;
  });
  const stopFonts = fonts.map((font) => font.onStatus(notifyReady));
  element.hidden = false;

  const listeners = new Set<(scale: DomScale) => void>();
  const readBox = () => {
    const box = canvasBox(canvas);
    return viewBox?.(box) ?? box;
  };
  let current = domScale(1, readBox());
  let applied = "";
  const layer: UiLayer = {
    assetStatus: required.status,
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      modal.dispose();
      resize?.disconnect();
      required.dispose();
      stopFonts.forEach((stop) => stop());
      unsubscribeSheets();
      readyListeners.clear();
      listeners.clear();
      for (const reveal of pending) {
        reveal.cancel();
      }
      pending.clear();
    },
    element,
    failedAssets: required.failed,
    fonts,
    input: createModalInputGate(),
    modal,
    onReady(listener) {
      readyListeners.add(listener);
      return () => readyListeners.delete(listener);
    },
    onScale(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    press,
    ready: () =>
      !disposed &&
      fonts.every((font) => font.status() === "ready") &&
      required.status() === "ready",
    requireAssets(assets) {
      required.add([CUTS, ...assets]);
    },
    retryAssets() {
      if (required.failed().length > 0) {
        required.retry();
      }
    },
    reveal(urls, target) {
      if (disposed) {
        return { cancel: () => undefined, revealed: Promise.resolve(false) };
      }
      const ready = Promise.all([Promise.resolve(urls), cutStyleArt().catch(() => [])]).then(
        ([art, style]) => [...art, ...style],
      );
      const reveal = revealWhenDecoded(cache, ready, target);
      pending.add(reveal);
      void reveal.revealed.then(() => pending.delete(reveal));
      return reveal;
    },
    scale: () => current,
    update() {
      if (disposed) {
        return;
      }
      const box = readBox();
      const dpr = globalThis.devicePixelRatio;
      const key = [box.x, box.y, box.width, box.height, dpr].join();
      if (key === applied || !(box.width > 0)) {
        return;
      }
      applied = key;
      current = domScale(dpr, box);
      Object.assign(element.style, {
        height: `${box.height}px`,
        left: `${box.x}px`,
        top: `${box.y}px`,
        width: `${box.width}px`,
      });
      writeLayoutProperties(Object.fromEntries(sliceLengths(current)), element);
      // The layer's screens lay out in device pixels, where Game Kit's ring widths are base px.
      setFocusRing(
        [{ colour: PALETTE.cyan, width: FOCUS_RING_ART_PIXELS * artPixel(current) }],
        element,
      );
      for (const listener of listeners) {
        listener(current);
      }
    },
  };
  // Canvas layout still changes while a required-loading error pauses Phaser rendering.
  const resize =
    typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => layer.update());
  if (resize !== undefined) {
    for (let frame: HTMLElement | null = canvas; frame !== null; frame = frame.parentElement) {
      resize.observe(frame);
      if (frame === doc.body) {
        break;
      }
    }
  }
  layer.update();
  return layer;
}

let mounted: UiLayer | undefined;

// The page's layer, once main.ts has mounted it.
export function uiLayer(): UiLayer | undefined {
  return mounted;
}

export function setUiLayer(layer: UiLayer | undefined): void {
  if (mounted !== layer) {
    mounted?.dispose();
  }
  mounted = layer;
}
