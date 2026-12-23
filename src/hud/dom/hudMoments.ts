import { removeItem } from "@andornaut/game-kit/runtime/arrays";
import { frameAtMs, tagMs } from "@andornaut/game-kit/runtime/art/aseprite";
import type { Point, Rect } from "@andornaut/game-kit/runtime/rect";
import type { BitmapFont } from "@andornaut/game-kit/runtime/text/bitmapFont";

import { domArtPath } from "../../assets/index.ts";
import {
  boundsAdvance,
  type DomArtSource,
  type DomTextBlock,
  imageArt,
  imageNineSlice,
  placeBox,
  ringPart,
  sheetArt,
  type SheetArtPlace,
  sheetNineSlice,
  sheetTagFrames,
  shownText,
  type TagFrame,
  textBlock,
  type UiLayer,
} from "../../ui/dom/index.ts";
import {
  artPixel,
  cssHex,
  type DomScale,
  gridTransform,
  gridX,
  gridY,
  lineInk,
  PALETTE,
} from "../../ui/index.ts";
import { type HudArtDescriptor, prepareHudArt } from "./prepareHudArt.ts";
export interface HudMomentState {
  x: number;
  y: number;
  alpha: number;
  scale: number;
  visible: boolean;
}
export type HudMomentClock = "now" | "momentNow" | "firingNow";
export interface HudMomentTime {
  now: number;
  momentNow: number;
  firingNow: number;
}
export interface MomentArt {
  readonly projection?: NonNullable<SheetArtPlace["projection"]>;
  key: string;
  clock?: HudMomentClock;
  // A fixed frame within the selected tag, zero-based, used only with still.
  frameIndex?: number;
  at: Point;
  tags?: readonly string[];
  scale?: number;
  origin?: Point;
  loop?: boolean;
  still?: boolean;
  last?: boolean;
  image?: {
    width: number;
    height: number;
  };
  onFrame?: (index: number) => void;
  onComplete?: () => void;
}
export interface HudArtPlayback {
  readonly ready: Promise<readonly TagFrame[]>;
  dispose(): void;
}
export type HudPanelArt =
  | {
      readonly kind: "image";
      readonly key: string;
      readonly native: { readonly height: number; readonly width: number };
      readonly slices: {
        readonly bottom: number;
        readonly left: number;
        readonly right: number;
        readonly top: number;
      };
    }
  | {
      readonly kind: "sheet";
      readonly key: string;
      readonly tag?: string;
      readonly slices: {
        readonly bottom: number;
        readonly left: number;
        readonly right: number;
        readonly top: number;
      };
    };
export interface HudMoment {
  readonly state: HudMomentState;
  readonly element: HTMLElement;
  art(art: MomentArt): HudArtPlayback;
  panel(
    rect: Rect,
    art?: HudPanelArt,
    colours?: {
      border: number;
      fill: number;
    },
  ): void;
  ring(rect: Rect, colour: number, width: number): void;
  text(text: DomTextBlock): void;
  dispose(): void;
}
export interface HudMomentPainter {
  readonly element: HTMLElement;
  readonly fonts: Readonly<Record<"body" | "title" | "display", BitmapFont>>;
  hasArt(key: string): boolean;
  prepare(assets: readonly HudArtDescriptor[]): Promise<readonly string[]>;
  width(scale: number, text: string): number;
  inkWidth(scale: number, text: string): number;
  group(depth: number, clock?: HudMomentClock): HudMoment;
  update(time: HudMomentTime): void;
  dispose(): void;
}
const ORIGIN = { x: 0, y: 0 };
// Each group and part remembers what it last drew from (the layer's scale, which changes
// identity when the canvas does, its state and its frame) and writes to the DOM only when one
// of them differs, so a frame that changes nothing writes nothing.
// Scene clocks own lifetimes and tweens. This painter owns only native pixels and asset readiness.
export function createHudMoments(
  layer: UiLayer,
  source: DomArtSource,
  fonts: HudMomentPainter["fonts"],
  hasArt: (key: string) => boolean,
  pillColours: (index: number) =>
    | {
        name: number;
        pill: number;
      }
    | undefined,
): HudMomentPainter {
  const doc = layer.element.ownerDocument;
  const surface = doc.createElement("div");
  surface.className = "adw-dialog";
  surface.style.pointerEvents = "none";
  surface.style.isolation = "isolate";
  layer.element.append(surface);
  const roots = new Set<() => void>();
  const views = new Set<(scale: DomScale) => void>();
  let time: HudMomentTime = { firingNow: 0, momentNow: 0, now: 0 };
  let alive = true;
  const paint = () => views.forEach((draw) => draw(layer.scale()));
  const offScale = layer.onScale(paint);
  const offReady = layer.onReady(paint);
  const group = (depth: number, clock: HudMomentClock = "momentNow"): HudMoment => {
    const element = doc.createElement("div");
    element.className = "adw-lines";
    element.style.pointerEvents = "none";
    element.style.zIndex = String(depth);
    surface.append(element);
    const state: HudMomentState = { alpha: 1, scale: 1, visible: true, x: 0, y: 0 };
    const draws: ((scale: DomScale) => void)[] = [];
    const reveals: {
      cancel(): void;
    }[] = [];
    let disposed = false;
    element.style.transformOrigin = "0 0";
    let drawn: (HudMomentState & { readonly on: DomScale }) | undefined;
    const draw = (scale: DomScale) => {
      if (disposed) {
        return;
      }
      const visible = state.visible && alive && layer.ready();
      if (
        drawn?.on !== scale ||
        drawn.visible !== visible ||
        drawn.alpha !== state.alpha ||
        drawn.x !== state.x ||
        drawn.y !== state.y ||
        drawn.scale !== state.scale
      ) {
        drawn = { ...state, on: scale, visible };
        element.style.display = visible ? "" : "none";
        element.style.opacity = String(state.alpha);
        const dx = gridX(scale, state.x) - gridX(scale, 0);
        const dy = gridY(scale, state.y) - gridY(scale, 0);
        const translate = `translate(${dx}px, ${dy}px)`;
        element.style.transform = `${gridTransform(scale)} ${translate} scale(${state.scale})`;
      }
      draws.forEach((part) => part(scale));
    };
    views.add(draw);
    // A part placed from the scale alone: placed again only at another scale.
    const atScale = (place: (scale: DomScale) => void) => {
      let placed: DomScale | undefined;
      return (scale: DomScale) => {
        if (scale !== placed) {
          placed = scale;
          place(scale);
        }
      };
    };
    const mount = (
      node: HTMLElement,
      urls: Promise<readonly string[]>,
      place: (scale: DomScale) => void,
    ) => {
      element.append(node);
      const reveal = layer.reveal(urls, node);
      reveals.push(reveal);
      draws.push(place);
      draw(layer.scale());
      return () => {
        reveal.cancel();
        removeItem(place, draws);
        node.remove();
      };
    };
    const api: HudMoment = {
      art(art) {
        if (!hasArt(art.key)) {
          return { dispose() {}, ready: Promise.resolve([]) };
        }
        if (art.image !== undefined) {
          const image = imageArt(doc, source, art.key);
          const unmount = mount(
            image.element,
            image.ready,
            atScale((scale) =>
              image.place(scale, ORIGIN, {
                ...art.at,
                ...art.image!,
                projection: art.projection ?? "art",
              }),
            ),
          );
          return { dispose: unmount, ready: Promise.resolve([]) };
        }
        const sheet = sheetArt(doc, source, art.key);
        let frames: readonly TagFrame[] = [];
        let durations: readonly number[] = [];
        let duration = 0;
        let placed: { readonly frame: TagFrame; readonly on: DomScale } | undefined;
        const artClock = art.clock ?? clock;
        const began = time[artClock];
        let completed = false;
        let previousFrame = -1;
        let removed = false;
        const ready = source
          .loadSheet(source.artUrl(domArtPath("sheet", art.key, "json")))
          .then((json) => {
            const tags = sheetTagFrames(json);
            const tag = (art.tags ?? ["idle"]).find((name) => (tags.get(name)?.length ?? 0) > 0);
            if (tag !== undefined) {
              frames = tags.get(tag)!;
              durations = frames.map(({ duration: ms }) => ms);
              duration = tagMs(tags, tag);
            }
            paint();
            return frames;
          });
        const unmount = mount(
          sheet.element,
          ready.then(() => sheet.ready),
          (scale) => {
            if (removed || frames.length === 0) {
              return;
            }
            const elapsed = Math.max(0, time[artClock] - began);
            const index = art.still
              ? (art.frameIndex ?? (art.last ? frames.length - 1 : 0))
              : frameAtMs({ repeat: art.loop ? "loop" : "hold" }, durations, elapsed);
            const frame = frames[index];
            if (frame === undefined) {
              return;
            }
            if (placed?.frame !== frame || placed.on !== scale) {
              placed = { frame, on: scale };
              const size = art.scale ?? 1;
              const origin = art.origin ?? ORIGIN;
              sheet.place(scale, ORIGIN, {
                frame,
                projection: art.projection ?? "art",
                scale: size,
                x: art.at.x - frame.width * size * origin.x,
                y: art.at.y - frame.height * size * origin.y,
              });
            }
            if (index !== previousFrame) {
              previousFrame = index;
              art.onFrame?.(index);
            }
            const fixedFrame = art.still && art.frameIndex !== undefined;
            if (!fixedFrame && !art.loop && !completed && duration > 0 && elapsed >= duration) {
              completed = true;
              art.onComplete?.();
            }
          },
        );
        return {
          dispose() {
            removed = true;
            unmount();
          },
          ready,
        };
      },
      dispose() {
        if (disposed) {
          return;
        }
        disposed = true;
        reveals.forEach((reveal) => reveal.cancel());
        views.delete(draw);
        roots.delete(api.dispose);
        element.remove();
      },
      element,
      panel(rect, art, colours = { border: PALETTE.plum, fill: PALETTE.cream }) {
        if (art !== undefined && hasArt(art.key)) {
          if (art.kind === "image") {
            const panel = imageNineSlice(doc, source, art.key, art.native, art.slices);
            mount(
              panel.element,
              panel.ready,
              atScale((scale) => panel.place(scale, ORIGIN, rect)),
            );
          } else {
            const panel = sheetNineSlice(doc, source, art.key, art.slices);
            mount(
              panel.element,
              panel.ready,
              atScale((scale) =>
                panel.place(scale, ORIGIN, {
                  ...rect,
                  ...(art.tag === undefined ? {} : { tag: art.tag }),
                }),
              ),
            );
          }
          return;
        }
        const fallback = doc.createElement("span");
        fallback.className = "adw-art";
        Object.assign(fallback.style, {
          backgroundColor: cssHex(colours.fill),
          borderColor: cssHex(colours.border),
          borderStyle: "solid",
          boxSizing: "border-box",
        });
        mount(
          fallback,
          Promise.resolve([]),
          atScale((scale) => {
            placeBox(scale, ORIGIN, fallback, rect);
            fallback.style.borderWidth =
              colours.border === colours.fill ? "0px" : `${artPixel(scale)}px`;
          }),
        );
      },
      ring(rect, colour, width) {
        const rim = ringPart(doc, ORIGIN, { colour, rect, width });
        mount(rim.element, Promise.resolve([]), atScale(rim.place));
      },
      state,
      text(text) {
        const part = textBlock(doc, { fonts, pillColours, spoken: true, tag: "div" }, text);
        mount(part.element, part.ready, atScale(part.place));
      },
    };
    roots.add(api.dispose);
    return api;
  };
  return {
    dispose() {
      alive = false;
      offScale();
      offReady();
      [...roots].forEach((dispose) => dispose());
      surface.remove();
    },
    element: surface,
    fonts,
    group,
    hasArt,
    inkWidth: (scale, text) => {
      const { left, right } = lineInk(fonts.body, shownText("body", text), scale);
      return right - left;
    },
    prepare: (assets) => prepareHudArt(source, assets),
    update(next) {
      time = next;
      paint();
    },
    width: (scale, text) => boundsAdvance(fonts.body, shownText("body", text)) * scale,
  };
}
