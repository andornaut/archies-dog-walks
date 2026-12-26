import { PAGE_BACK_EVENT } from "@andornaut/game-kit/runtime/web/pwa/backNavigation";
import {
  createFrameDemand,
  type LoopState,
  WAKE_WINDOW_EVENTS,
  wakeOn,
} from "@andornaut/game-kit/runtime/web/pwa/dom/frameDemand";
import { Core, type Game, Loader, Renderer, Scale, Textures } from "phaser";

import { PHONE_EVENTS } from "../pwa/index.ts";
import { pageDeviceSettings } from "../save/dom/index.ts";
import { musicFading } from "./soundboard.ts";
import { FRAME_WANTED_EVENT, LOOP_SLEPT_EVENT, screenStill } from "./stillScreen.ts";

// Puts the game loop to sleep while nothing on the screen moves (screenStill), and wakes it for
// input, a resize, a returning page, a load, a changed setting or FRAME_WANTED_EVENT. Call it once
// the scenes exist; it stops with the game.
export function sleepOnStillScreens(onState: (state: LoopState) => void, game: Game): void {
  const demand = createFrameDemand({ document, window }, onState, game.loop);
  const pressed = new Set<number>();
  const press = ({ pointerId }: PointerEvent) => pressed.add(pointerId);
  const release = ({ pointerId }: PointerEvent) => pressed.delete(pointerId);
  const options = { capture: true, passive: true };
  window.addEventListener("pointerdown", press, options);
  window.addEventListener("pointerup", release, options);
  window.addEventListener("pointercancel", release, options);
  const { scenes } = game.scene;
  const stopWakes = wakeOn(
    {
      emitters: [
        [game.events, [FRAME_WANTED_EVENT]],
        [game.renderer, [Renderer.Events.RESTORE_WEBGL]],
        [game.scale, [Scale.Events.RESIZE]],
        [game.textures, [Textures.Events.ADD]],
        ...scenes.map(({ load }) => [load, [Loader.Events.START, Loader.Events.COMPLETE]] as const),
      ],
      targets: [
        [document.fonts, ["loadingdone"]],
        [window, [...WAKE_WINDOW_EVENTS, ...Object.values(PHONE_EVENTS), PAGE_BACK_EVENT, "focus"]],
        [window.visualViewport, ["resize"]],
      ],
    },
    demand,
  );
  const stopSettings = pageDeviceSettings().onChange(() => demand.request());
  // A finger that rests or drags sends no waking event, so the loop runs while one is down.
  const drawn = () => {
    if (demand.frame(pressed.size === 0 && !musicFading(game) && screenStill(scenes))) {
      game.events.emit(LOOP_SLEPT_EVENT);
    }
  };
  game.events.on(Core.Events.POST_RENDER, drawn);
  game.events.once(Core.Events.DESTROY, () => {
    game.events.off(Core.Events.POST_RENDER, drawn);
    window.removeEventListener("pointerdown", press, options);
    window.removeEventListener("pointerup", release, options);
    window.removeEventListener("pointercancel", release, options);
    stopSettings();
    stopWakes();
    demand.dispose();
  });
}
