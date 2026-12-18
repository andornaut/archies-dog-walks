// The page's crash screen (the kit's web/crash/dom/crashScreen), in the kit's shared words
// (CRASH_TEXT) and the game's palette, with the message, stack and build label under dev=1. It
// writes nothing to the save, whose in-memory state may be corrupt; the walk's last checkpoint is
// already saved, and the next launch resumes or banks it. A checkpoint the walk writes after the
// crash, as the page hides, keeps no resume point (stopResuming in src/main.ts), so that launch
// banks it.
// src/crash/index.ts imports this module before any other game module.
import "@andornaut/game-kit/runtime/web/crash/dom/crash.css";
import "./crash.css";

import { installCrashScreen } from "@andornaut/game-kit/runtime/web/crash/dom/crashScreen";
import { setFocusRing } from "@andornaut/game-kit/runtime/web/ui/dom/uiTheme";
import crashArt from "virtual:adw-crash-art";

import palette from "../../shared/palette.json" with { type: "json" };
import { BUILD_LABEL } from "../buildLabel.ts";
import { pageSearch } from "../cheats/dom/index.ts";
import { devInSearch } from "../cheats/index.ts";
import { pageDeviceSettings } from "../save/dom/index.ts";
import { bindGameHoldAction, gameForegroundInput, mountMuteControl } from "../ui/dom/index.ts";

const colour = (name: keyof typeof palette) => `#${palette[name].hex}`;

// The panel is the modal paper public/controls.css draws (src/ui/paperPanel.ts). Archie's upset
// portrait is a static decorative CSS crop, inlined, so it shows without Phaser, the canvas or a
// sheet.
document.documentElement.style.setProperty(
  "--crash-pose-image",
  `url(${JSON.stringify(crashArt.pose)})`,
);

// Keyboard focus on Copy, Reload, Sound and the Error details row is Game Kit's focus ring, cyan
// and 2px thick, as on the game's controls.
setFocusRing([{ colour: colour("cyan"), width: 2 }], document.documentElement);

// Reload uses the same green primary face and forest lip as canvas actions. The screen installs
// before main binds the document's foreground router, so it reaches the router through
// gameForegroundInput when it opens, for the Enter and Space press face.
export const CRASH_SCREEN = installCrashScreen(
  {
    bindHoldAction: bindGameHoldAction,
    buildLabel: BUILD_LABEL,
    colours: {
      background: colour("ink"),
      buttonFace: colour("green"),
      buttonLip: colour("forest"),
      ink: colour("ink"),
      text: colour("cream"),
    },
    dev: devInSearch(pageSearch()),
    foregroundInput: gameForegroundInput(document),
  },
  window,
);

// The crash dialog owns the control so the existing inert barrier still blocks the game.
// Observe only its insertion; the renderer and profile do not participate in this endpoint.
export function observeCrashMute(doc: Document): () => void {
  if (!doc.body || typeof MutationObserver === "undefined") {
    return () => undefined;
  }
  let remove: (() => void) | undefined;
  const observer = new MutationObserver(() => {
    const dialog = doc.body.querySelector<HTMLElement>(".crash");
    if (dialog !== null) {
      observer.disconnect();
      try {
        remove = mountMuteControl(pageDeviceSettings(), dialog);
      } catch (error) {
        console.warn("The crash sound control could not open.", error);
      }
    }
  });
  observer.observe(doc.body, { childList: true });
  return () => {
    observer.disconnect();
    remove?.();
  };
}

observeCrashMute(document);
