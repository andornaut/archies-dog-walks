import type { Scene } from "phaser";

import { domArtUrl } from "../assets/files/index.ts";
import { SETTINGS_ART_KEYS } from "../home/index.ts";
import { type DomSettings, type DomSettingsInput, showSettings } from "../hud/dom/index.ts";
import { loadSheet } from "../ui/dom/index.ts";
import { followScene, htmlPanelInput, htmlPanelPlace } from "./questionPanel.ts";

// The native settings view uses the same model, gesture controller and scene lifecycle.
export function addHtmlSettings(
  scene: Scene,
  input: Omit<
    DomSettingsInput,
    "artUrl" | "closeLabel" | "fonts" | "graphics" | "loadSheet" | "toGame"
  >,
): DomSettings | undefined {
  const place = htmlPanelPlace(scene);
  if (place === undefined || !SETTINGS_ART_KEYS.every((key) => scene.textures.exists(key))) {
    return undefined;
  }
  const settings = showSettings(place.layer, {
    ...htmlPanelInput(place),
    ...input,
    artUrl: domArtUrl,
    graphics: { canvas: scene.game.canvas, getContext: () => scene.game.context },
    loadSheet,
  });
  return followScene(scene, settings);
}
