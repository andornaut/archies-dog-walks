// The kit's ui.css sets the --ui-edge-offset-* the control keeps clear of.
import "@andornaut/game-kit/runtime/web/ui/dom/ui.css";
import "./nativeTopSection.css";
import "./muteControl.css";

import { viewScale } from "@andornaut/game-kit/runtime/view/playView";
import crashArt from "virtual:adw-crash-art";

import { BUTTON_SIZE, SCREEN_CONFIG } from "../../data/index.ts";
import { MENU_TEXT } from "../../data/menuText.ts";
import { isMuteKey } from "../../input/index.ts";
import { cssHex, PALETTE, TOP_BAR_FACE, topBarGlyphRect, topSectionLayout } from "../index.ts";
import { bindGameActionRoot } from "./actionBinding.ts";
import { createGameButton } from "./gameButton.ts";

// Renderer failure uses the same device preference as Phaser's soundboard.
// The control needs neither a compatible progress save nor loaded game fonts or textures: it
// draws the top bar's Sound from inlined art.
export interface MuteControlSettings {
  readonly current: { readonly muted: boolean };
  setMuted(muted: boolean): void;
  onChange(listener: () => void): () => void;
}

export function mountMuteControl(settings: MuteControlSettings, parent: HTMLElement): () => void {
  const doc = parent.ownerDocument;
  const view = doc.createElement("div");
  view.className = "adw-standalone-mute";
  for (const name of ["cream", "cyan", "darkSlate", "ink"] as const) {
    view.style.setProperty(`--adw-${name}`, cssHex(PALETTE[name]));
  }
  const active = () => !parent.inert && !parent.hidden;
  const toggle = () => {
    if (active()) {
      settings.setMuted(!settings.current.muted);
    }
  };
  // The top bar's face art at rest and pressed, its state fill, and the Sound glyph over them.
  const icon = doc.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  const part = (className: string, image?: string) => {
    const element = doc.createElement("span");
    element.className = `adw-standalone-mute-part ${className}`;
    if (image !== undefined) {
      element.style.backgroundImage = `url("${image}")`;
    }
    icon.append(element);
    return element;
  };
  part("adw-standalone-mute-face adw-standalone-mute-rest", crashArt.face);
  part("adw-standalone-mute-face adw-standalone-mute-pressed", crashArt.facePressed);
  const fill = part("adw-top-section-fill");
  const glyph = part("adw-standalone-mute-glyph", crashArt.sound);
  const controlView = createGameButton(doc, {
    appearance: { className: "adw-top-section-button", role: "navigation" },
    content: { icon, kind: "icon", name: MENU_TEXT.settings.sound },
    getAction: () => ({ activate: toggle }),
    // Pressed means sound on, as the top bar's Sound control reports it.
    getState: () => ({ toggled: !settings.current.muted }),
    // The Kit holds the pressed state while a pointer or Enter or Space press is down.
    pressFeedback: "owned",
    skin: "authored",
  });
  const button = controlView.element;
  button.setAttribute("aria-keyshortcuts", "M");
  view.append(button);
  const [, { face, hit }] = topSectionLayout(["mute", "menu"]).controls[0]!;
  const px = (value: number) => `${value}px`;
  Object.assign(button.style, {
    height: px(hit.height),
    left: px(hit.x),
    top: px(hit.y),
    width: px(hit.width),
  });
  Object.assign(controlView.face.style, {
    height: px(TOP_BAR_FACE.size),
    left: px(face.x - hit.x),
    top: px(face.y - hit.y),
    width: px(TOP_BAR_FACE.size),
  });
  let disposed = false;
  // The face's parts, as the top bar places them: the pressed frame, the fill and the glyph sink
  // with a press (muteControl.css).
  view.style.setProperty("--adw-press-dip", px(BUTTON_SIZE.press));
  Object.assign(fill.style, {
    height: px(TOP_BAR_FACE.fill.height),
    left: px(TOP_BAR_FACE.fill.x),
    top: px(TOP_BAR_FACE.fill.y),
    width: px(TOP_BAR_FACE.fill.width),
  });
  const glyphRect = topBarGlyphRect(face);
  Object.assign(glyph.style, {
    height: px(glyphRect.height),
    left: px(glyphRect.x - face.x),
    top: px(glyphRect.y - face.y),
    width: px(glyphRect.width),
  });
  const show = () => {
    if (disposed) {
      return;
    }
    const { muted } = settings.current;
    controlView.refresh();
    const word = muted ? MENU_TEXT.settings.off : MENU_TEXT.settings.on;
    button.title = `${MENU_TEXT.settings.sound}: ${word}`;
    button.setAttribute("data-muted", String(muted));
  };
  const key = (event: KeyboardEvent) => {
    if (active() && isMuteKey(event.code) && !event.repeat) {
      event.preventDefault();
      event.stopPropagation();
      toggle();
    }
  };
  // The control's root admits it only while it is shown on a visible page.
  const admits = () => active() && !doc.hidden;
  const stopHold = bindGameActionRoot(
    {
      guard: { gate: { accepts: admits, capture: () => admits } },
      unit: () =>
        Math.min(
          parent.clientWidth / SCREEN_CONFIG.width,
          parent.clientHeight / SCREEN_CONFIG.height,
        ),
    },
    view,
  );
  parent.addEventListener("keydown", key);
  doc.defaultView?.addEventListener("keydown", key);
  const stop = settings.onChange(show);
  const place = () => {
    const scale = viewScale(SCREEN_CONFIG, {
      height: parent.clientHeight,
      width: parent.clientWidth,
    });
    const x = (parent.clientWidth - SCREEN_CONFIG.width * scale) / 2;
    view.style.transform = `translateX(${x}px) scale(${scale})`;
  };
  const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(place);
  resize?.observe(parent);
  parent.append(view);
  show();
  place();
  return () => {
    disposed = true;
    stop();
    stopHold();
    controlView.dispose();
    resize?.disconnect();
    parent.removeEventListener("keydown", key);
    doc.defaultView?.removeEventListener("keydown", key);
    view.remove();
  };
}
