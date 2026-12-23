import { clampFromMinimum } from "@andornaut/game-kit/runtime/numbers";
import { containsPoint, type Point, type Rect } from "@andornaut/game-kit/runtime/rect";
import { keepPressesFromCanvas } from "@andornaut/game-kit/runtime/web/input/dom/canvasPresses";
import {
  type ControlGlyph,
  createControlGlyph,
} from "@andornaut/game-kit/runtime/web/ui/dom/controlGlyph";
import type { NavigationMode } from "@andornaut/game-kit/runtime/web/ui/dom/navigationControl";

import { BUTTON_SIZE } from "../../data/index.ts";
import { isConfirmKey } from "../../input/index.ts";
import {
  type DomScale,
  gridRect,
  gridX,
  gridY,
  TOP_BAR_FACE,
  topBarGlyphRect,
  type TopSectionButton,
} from "../index.ts";
import { containGameButtonClicks } from "./actionBinding.ts";
import type { imageArt } from "./artElements.ts";
import { createGameButton, createGameNavigationButton } from "./gameButton.ts";
import { placeBox, setBox } from "./pixelLine.ts";

export interface NativeTopSectionPress {
  readonly completedAt: number;
  readonly startedAt: number | undefined;
  readonly via: "keyboard" | "pointer";
}

interface BarControl {
  readonly active: () => boolean;
  readonly button: HTMLButtonElement;
  readonly cancel: () => void;
  readonly down: (event: PointerEvent) => void;
  readonly observeClick: (event: MouseEvent) => void;
  readonly clearMetadata: () => void;
  readonly contains: (event: PointerEvent) => boolean;
  readonly setPressed: (pressed: boolean) => void;
}

interface ControlContext {
  readonly image: (key: string) => ReturnType<typeof imageArt>;
  readonly inputBottom: () => number | undefined;
  readonly label: (id: TopSectionButton) => string;
  readonly menu: () => boolean;
  readonly muted: () => boolean;
  readonly origin: Point;
  readonly readScale: () => DomScale;
  readonly root: HTMLElement;
}

export function createTopSectionControl(
  context: ControlContext,
  active: () => boolean,
  press: (metadata: NativeTopSectionPress) => void,
  id: TopSectionButton,
  { face, owned }: { face: Point; owned: Rect },
) {
  const { image, inputBottom, label, menu, muted, origin, readScale, root } = context;
  const doc = root.ownerDocument;
  let startedAt: number | undefined;
  let clickAt: number | undefined;
  let via: NativeTopSectionPress["via"] = "keyboard";
  const glyphIcon = (glyph: ControlGlyph) => {
    const icon = createControlGlyph(doc, glyph);
    // Its box follows the authored layout grid, whose snapped axes can differ by one pixel.
    icon.setAttribute("preserveAspectRatio", "none");
    return icon;
  };
  // Each glyph's box on the face, placed in whole layout pixels.
  const glyphs: HTMLElement[] = [];
  const glyphBox = (glyph: ControlGlyph) => {
    const box = doc.createElement("span");
    box.className = "adw-top-section-glyph";
    box.append(glyphIcon(glyph));
    glyphs.push(box);
    return box;
  };
  const soundGlyph = (): ControlGlyph => (muted() ? "sound-off" : "sound-on");
  // Pause shows Menu while the menu is its action; Menu and Exit have one look.
  const entry = id === "mute" ? undefined : id;
  const navigationMode = (): NavigationMode => (entry === "pause" && menu() ? "menu" : entry!);
  // Sound swaps its one glyph; the navigation controls keep every mode's glyph and show one.
  let drawnSound = id === "mute" ? soundGlyph() : undefined;
  const sound = drawnSound === undefined ? undefined : glyphBox(drawnSound);
  const settings = {
    appearance: {
      className: "adw-top-section-button",
      contentClassName: "adw-top-section-content",
      role: "navigation",
    },
    getAction: () =>
      active()
        ? {
            activate: () => {
              const metadata = {
                completedAt: clickAt ?? doc.defaultView!.performance.now(),
                startedAt: via === "keyboard" ? undefined : startedAt,
                via,
              };
              clickAt = undefined;
              startedAt = undefined;
              press(metadata);
            },
            identity: id === "pause" ? menu() : id,
          }
        : null,
    getState: () => ({ ...(id === "mute" ? { toggled: !muted() } : {}) }),
    // The Kit holds the pressed state while a pointer or Enter or Space press is down.
    pressFeedback: "owned",
    skin: "authored",
  } as const;
  const navigation =
    entry === undefined
      ? undefined
      : createGameNavigationButton(doc, {
          ...settings,
          looks: Object.fromEntries(
            (entry === "pause" ? (["menu", "pause"] as const) : [entry]).map((mode) => [
              mode,
              { glyph: glyphBox(mode), name: label(mode) },
            ]),
          ),
          mode: navigationMode(),
        });
  const view =
    navigation ??
    createGameButton(doc, {
      ...settings,
      content: { icon: sound!, kind: "icon", name: label(id) },
    });
  const button = view.element;
  // The skin sits on the face under the glyph slot.
  const skin = doc.createElement("span");
  skin.className = "adw-top-section-skin";
  view.face.prepend(skin);
  const faces = ["normal", "pressed"].map((tag) => {
    const art = image(`ui-icon-button-${tag}`);
    skin.append(art.element);
    return art;
  });
  // The face's state fill over its art and under its glyph: ink while pressed; in forced
  // colours ButtonFace, Highlight while focused or pressed.
  const fill = doc.createElement("span");
  fill.className = "adw-framed adw-top-section-fill";
  skin.append(fill);
  const place = (scale: DomScale) => {
    const pressed = button.hasAttribute("data-ui-pressed");
    const bottom = inputBottom();
    placeBox(
      scale,
      origin,
      button,
      bottom === undefined
        ? owned
        : {
            ...owned,
            height: clampFromMinimum(0, owned.height, bottom - owned.y),
          },
    );
    placeBox(scale, owned, view.face, {
      ...face,
      height: TOP_BAR_FACE.size,
      width: TOP_BAR_FACE.size,
    });
    for (const [index, art] of faces.entries()) {
      art.element.hidden = index !== Number(pressed);
      art.place(scale, face, {
        ...face,
        height: TOP_BAR_FACE.size,
        projection: "layout",
        width: TOP_BAR_FACE.size,
      });
    }
    // The face inside its tan rim, from its highlight row down to its lip.
    placeBox(scale, face, fill, {
      height: TOP_BAR_FACE.fill.height,
      width: TOP_BAR_FACE.fill.width,
      x: face.x + TOP_BAR_FACE.fill.x,
      y: face.y + TOP_BAR_FACE.fill.y + (pressed ? BUTTON_SIZE.press : 0),
    });
    const glyphRect = gridRect(scale, topBarGlyphRect(face, pressed));
    for (const glyph of glyphs) {
      setBox(glyph, {
        ...glyphRect,
        left: glyphRect.left - gridX(scale, face.x),
        top: glyphRect.top - gridY(scale, face.y),
      });
    }
  };
  // The face, fill and glyph follow the Kit's pressed state, whichever press set it.
  const setPressed = (value: boolean) => {
    view.setPressed(value);
    place(readScale());
  };
  const Observer = doc.defaultView?.MutationObserver;
  const pressWatch = Observer === undefined ? undefined : new Observer(() => place(readScale()));
  pressWatch?.observe(button, { attributeFilter: ["data-ui-pressed"] });
  const record: BarControl = {
    active,
    button,
    cancel: () => setPressed(false),
    clearMetadata: () => {
      startedAt = undefined;
      clickAt = undefined;
      via = "keyboard";
    },
    contains: (event) => {
      const rect = button.getBoundingClientRect();
      return containsPoint(
        { height: rect.height, width: rect.width, x: rect.left, y: rect.top },
        event.clientX,
        event.clientY,
      );
    },
    down: (event) => {
      startedAt = event.timeStamp;
      clickAt = undefined;
      via = "pointer";
      const target = event.target as Element | null;
      if (target?.hasPointerCapture?.(event.pointerId)) {
        target.releasePointerCapture(event.pointerId);
      }
      if (button.hasPointerCapture(event.pointerId)) {
        button.releasePointerCapture(event.pointerId);
      }
    },
    observeClick: (event) => {
      via = event.detail === 0 ? "keyboard" : "pointer";
      clickAt = event.timeStamp;
      if (via === "keyboard") {
        startedAt = undefined;
      }
    },
    setPressed,
  };
  button.addEventListener("blur", () => setPressed(false));
  containGameButtonClicks(button);
  keepPressesFromCanvas(button);
  button.addEventListener("keydown", (event) => {
    if (isConfirmKey(event.code)) {
      event.stopPropagation();
      if (event.repeat) {
        event.preventDefault();
      }
    }
  });
  const updateIcon = () => {
    if (navigation !== undefined) {
      navigation.setMode(navigationMode());
    } else if (soundGlyph() !== drawnSound) {
      drawnSound = soundGlyph();
      sound!.replaceChildren(glyphIcon(drawnSound));
    }
    view.refresh();
    if (id === "mute") {
      button.setAttribute("aria-pressed", String(!muted()));
    }
    place(readScale());
  };
  root.append(button);
  return {
    dispose: () => {
      pressWatch?.disconnect();
      view.dispose();
    },
    place,
    record,
    updateIcon,
  };
}
