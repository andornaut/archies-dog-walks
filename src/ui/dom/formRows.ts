import "@andornaut/game-kit/runtime/web/ui/dom/formRow.css";

import type { Point, Rect } from "@andornaut/game-kit/runtime/rect";
import type { BitmapFont } from "@andornaut/game-kit/runtime/text/bitmapFont";
import type { PlacedFormRow } from "@andornaut/game-kit/runtime/ui/formRow";
import type {
  FormRowsView,
  FormRowView,
  PlacedFormRowEntry,
  SwitchStatusCanvasOptions,
} from "@andornaut/game-kit/runtime/web/ui/dom/formRow";
import { writeLayoutProperties } from "@andornaut/game-kit/runtime/web/ui/dom/layoutProperties";

import {
  artPixel,
  cssHex,
  deviceY,
  type DomScale,
  fontPixel,
  gridX,
  gridY,
  lineInk,
} from "../index.ts";
import type { DomArtSource } from "./artElements.ts";
import { decodeDomImage } from "./decodedImages.ts";
import { cutDomFrames } from "./domCuts.ts";
import { capRows, type DomTextLine, shownText, WEB_FONT_EM } from "./pixelLine.ts";

const switchImages = new WeakMap<
  Element,
  { readonly off: HTMLImageElement; readonly on: HTMLImageElement }
>();

export function switchStatusCanvas(doc: Document, face: HTMLElement) {
  const supportsCanvas = doc.defaultView?.HTMLCanvasElement !== undefined;
  let track: HTMLElement | undefined;
  const options: SwitchStatusCanvasOptions = {
    backdrop() {
      const view = face.ownerDocument.defaultView;
      const faceFill = view?.getComputedStyle(face);
      const page = face.closest(".adw-page");
      // Settings and Cheats share showPage's opaque colour box below their rows.
      const pageBox = page?.querySelector(".ui-modal-skin > .adw-lines > .adw-framed");
      const faceColour = faceFill?.backgroundColor;
      const source = faceColour?.endsWith(", 0)") === true ? pageBox : face;
      const fill = source == null ? undefined : view?.getComputedStyle(source);
      const colour =
        fill?.backgroundImage === "none" && fill.backgroundColor.startsWith("rgb(")
          ? fill.backgroundColor
          : undefined;
      return colour;
    },
    trackImage({ checked }) {
      const list = track?.closest(".ui-form-rows");
      const sprites = list == null ? undefined : switchImages.get(list);
      const image = checked ? sprites?.on : sprites?.off;
      return image;
    },
  };
  return {
    ...(supportsCanvas ? { switchStatusCanvas: options } : {}),
    place(
      geometry: {
        readonly font: BitmapFont;
        readonly gap: number;
        readonly placed: PlacedFormRow;
        readonly right: number;
        readonly scale: DomScale;
      },
      line: Pick<DomTextLine, "colour" | "font" | "scale" | "text">,
      view: FormRowView,
    ) {
      const { font, gap, placed, right, scale } = geometry;
      track = view.switch;
      if (track === undefined || placed.switch === undefined) {
        return;
      }
      const face = placed.switch;
      const end = gridX(scale, right);
      const pixel = fontPixel(scale, line.scale);
      const ink = lineInk(font, shownText(line.font, line.text), pixel);
      Object.assign(track.style, {
        left: `${end - face.width - face.x}px`,
        position: "relative",
      });
      view.element.style.setProperty("--ui-unit", String(scale.unit));
      view.state.classList.add("adw-text", "adw-font-title");
      // The page projects device-pixel lengths through 1/DPR. Scale the fallback
      // box so Canvas can read a CSS font size and both renderers draw the same glyph size.
      Object.assign(view.state.style, {
        color: cssHex(line.colour),
        fontSize: `${(WEB_FONT_EM * pixel) / scale.dpr}px`,
        left: `${(end - placed.value.x - ink.right) / scale.dpr}px`,
        lineHeight: `${(font.lineHeight * pixel) / scale.dpr}px`,
        margin: "0",
        top: `${(face.height + deviceY(scale, gap) - capRows(font, line.font) * pixel) / scale.dpr}px`,
        zoom: String(scale.dpr),
      });
      view.refreshSwitchStatusCanvas?.();
    },
  };
}

// Game Kit form rows on the game's art-pixel grid: a list placed through the grid's projection,
// its art at whole art pixels, and the per-state frames its stylesheets draw, each cut from its
// sheet into a file of its own.

// Places list's rows down from rect's corner, rect's width wide, through the grid, and the list's
// corner there in its container, whose corner is at origin.
export function placeFormRows(
  scale: DomScale,
  origin: Point,
  list: FormRowsView,
  at: { readonly rect: Rect; readonly rows: readonly PlacedFormRowEntry[] },
) {
  const project = { x: (x: number) => gridX(scale, x), y: (y: number) => gridY(scale, y) };
  const { rect, rows } = at;
  const geometry = list.place(
    { artPixel: artPixel(scale), origin: { x: rect.x, y: rect.y }, project, width: rect.width },
    rows,
  );
  list.element.style.left = `${project.x(rect.x) - project.x(origin.x)}px`;
  list.element.style.top = `${project.y(rect.y) - project.y(origin.y)}px`;
  return geometry;
}

// Sets each custom property (--<name>-image) on element to its sheet frame by tag, once the set
// is cut (cutDomFrames): the cuts' URLs, or none, and no property, where any frame fails.
export function cutFrameProperties(
  doc: Document,
  source: DomArtSource,
  element: HTMLElement,
  frames: readonly (readonly [property: `--${string}-image`, key: string, tag: string])[],
): Promise<readonly string[]> {
  const named = frames.map(
    ([property, key, tag]) => [property.slice(2, -"-image".length), key, tag] as const,
  );
  return cutDomFrames(doc, source, named).then(
    (skin) => {
      writeLayoutProperties(skin.lit, element);
      return skin.urls;
    },
    (error: unknown) => {
      const names = named.map(([, key, tag]) => `${key} ${tag}`).join(", ");
      console.error(`The ${names} frames were not cut from their sheets.`, error);
      return [];
    },
  );
}

// A row's icon for the kit's icon slot, which sizes and places it: one frame of key by its tag,
// whole. Its image, size and position are in --adw-art-image, --adw-art-size and
// --adw-art-position, for CSS that masks a silhouette of it.
export function rowIcon(
  doc: Document,
  source: DomArtSource,
  key: string,
  tag = "idle",
): { readonly element: HTMLElement; readonly ready: Promise<readonly string[]> } {
  const element = doc.createElement("span");
  Object.assign(element.style, {
    backgroundImage: "var(--adw-art-image)",
    backgroundRepeat: "no-repeat",
    backgroundSize: "100% 100%",
  });
  element.style.setProperty("--adw-art-position", "0 0");
  element.style.setProperty("--adw-art-size", "100% 100%");
  return {
    element,
    ready: cutFrameProperties(doc, source, element, [["--adw-art-image", key, tag]]),
  };
}

// The ui-switch frames on a list's switches.
export function switchFrames(
  doc: Document,
  source: DomArtSource,
  list: HTMLElement,
): Promise<readonly string[]> {
  return cutFrameProperties(doc, source, list, [
    ["--ui-switch-off-image", "ui-switch", "off"],
    ["--ui-switch-on-image", "ui-switch", "on"],
  ]).then(async (urls) => {
    const [off, on] = urls;
    if (off !== undefined && on !== undefined && doc.defaultView?.HTMLCanvasElement !== undefined) {
      try {
        const [offImage, onImage] = await Promise.all([
          decodeDomImage(doc, off),
          decodeDomImage(doc, on),
        ]);
        switchImages.set(list, { off: offImage, on: onImage });
      } catch {
        // The existing CSS track and state remain available if Canvas cannot use the crops.
      }
    }
    return urls;
  });
}
