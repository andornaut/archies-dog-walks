// Turns the page frame on a touch screen in landscape before any script runs; its --inset-*
// safe-area insets place the screen at the safe top (src/ui/worldFit.ts).
import "@andornaut/game-kit/runtime/web/view/frameTurnPortraitGame.css";
import "./main.css";

import { MENU_FPS } from "@andornaut/game-kit/runtime/clock/frameCap";
import { capFrameRate } from "@andornaut/game-kit/runtime/clock/phaser/capFrameRate";
import { LOADER_CONFIG } from "@andornaut/game-kit/runtime/load/loaderConfig";
import { createRequiredLoading } from "@andornaut/game-kit/runtime/load/loadingAttempts";
import type { ProgressHandle } from "@andornaut/game-kit/runtime/progressState";
import { filterWithoutUpload } from "@andornaut/game-kit/runtime/view/phaser/textureFilter";
import { MAX_RENDER_SCALE } from "@andornaut/game-kit/runtime/view/renderScale";
import { followFrameTurn } from "@andornaut/game-kit/runtime/web/view/phaser/followFrameTurn";
import { Core, Game, Scale, type Types, WEBGL } from "phaser";

import { DEV_GAME_GLOBAL } from "./cheats/index.ts";
import { CRASH_SCREEN } from "./crash/index.ts";
import { SCREEN_CONFIG } from "./data/index.ts";
import { pageDev } from "./devMode.ts";
import { lostTouches, noteKeyPress } from "./input/index.ts";
import { bindPressAdmission, createCanvasPressAdmission } from "./input/phaser/index.ts";
import { pageFrameWatch, pageInsets, setupPhoneApp } from "./pwa/index.ts";
import { pageDeviceSettings } from "./save/dom/index.ts";
import {
  BOOT_HANDED_OVER,
  BootScene,
  CardScene,
  CelebrationScene,
  CheatsScene,
  createRequiredUi,
  EndScene,
  followUpdates,
  followWorldCameras,
  HelpPictureScene,
  HelpScene,
  HudScene,
  MenuScene,
  pauseLoadingError,
  PauseScene,
  QuitScene,
  REQUIRED_UI,
  type RequiredUiController,
  RunScene,
  SCENE_KEYS,
  SettingsScene,
  ShopScene,
  sleepOnStillScreens,
  StartScene,
  StatsScene,
  stopResuming,
  TapBurstScene,
  UpdateScene,
  ZoneCelebrationScene,
} from "./scenes/index.ts";
import {
  bindGameForegroundInput,
  followModalUnderlay,
  type LoadingBar,
  mountFpsCounter,
  mountLoadingError,
  mountUiLayer,
  setUiLayer,
} from "./ui/dom/index.ts";
import { startupLoad, worldViewBox } from "./ui/index.ts";

// The element in pages/play/index.html that holds the canvas.
const GAME_PARENT_ID = "game";

export interface GameStartup {
  readonly loading: LoadingBar | undefined;
  readonly nativeProgress: { begin(): ProgressHandle };
}

function gameConfig(): Types.Core.GameConfig {
  return {
    // The canvas clears to the page's ink, so launch shows no rectangle before the loading
    // screen's art; the walk fills its own ink.
    backgroundColor: "#181425",
    height: SCREEN_CONFIG.height,
    // Two touch pointers, so the walk sees a finger that lands while another rests.
    input: { activePointers: 2 },
    // The kit's request timeout and retries for every file the game loads.
    loader: LOADER_CONFIG,
    parent: GAME_PARENT_ID,
    pixelArt: true,
    // The kit owns the device-resolution backing over the whole page frame. Scene cameras show the
    // logical screen at the safe top, centred across (worldViewport); the HTML layer follows that
    // same view rather than the bands around it.
    scale: { autoCenter: Scale.CENTER_HORIZONTALLY, mode: Scale.NONE },
    // Scenes draw in this order; Boot, the first, starts the start screen. The Logbook and help,
    // which the home top bar opens over the Pet shop, come after it, help's pictures after help,
    // the Menu and the settings, modals that open over help, after its pictures so their dim
    // covers them, the Update now prompt over every screen, and the tap bursts over every scene.
    scene: [
      BootScene,
      StartScene,
      RunScene,
      HudScene,
      CardScene,
      ZoneCelebrationScene,
      PauseScene,
      EndScene,
      ShopScene,
      StatsScene,
      CelebrationScene,
      QuitScene,
      HelpScene,
      HelpPictureScene,
      new HudScene(SCENE_KEYS.helpHud),
      new CardScene(SCENE_KEYS.helpCard),
      MenuScene,
      SettingsScene,
      CheatsScene,
      UpdateScene,
      TapBurstScene,
    ],
    // WebGL only: the build's Phaser has no Canvas renderer (src/tools/phaserBuild.ts).
    type: WEBGL,
    width: SCREEN_CONFIG.width,
  };
}

// Phaser gives a new touch only a free pointer, so a touch whose end the browser never
// delivered would hold its pointer and every later touch would be dropped. A touchstart lists
// every touch on the screen, so a pointer holding one no longer there is freed before Phaser
// handles it; the scenes take the new press on the freed pointer as a fresh one.
// Returns a function that stops it.
function releaseLostTouchesOf(game: Game): () => void {
  const releaseLostTouches = (event: TouchEvent) => {
    const held = game.input.pointers.filter((pointer) => pointer.active && pointer.wasTouch);
    const lost = lostTouches(
      held.map((pointer) => pointer.identifier),
      Array.from(event.touches, (touch) => touch.identifier),
    );
    held
      .filter((pointer) => lost.includes(pointer.identifier))
      .forEach((pointer) => pointer.reset());
  };
  window.addEventListener("touchstart", releaseLostTouches, { capture: true, passive: true });
  return () => window.removeEventListener("touchstart", releaseLostTouches, { capture: true });
}

function bootGame(context: GameStartup): Game {
  const { loading } = context;
  const game = new Game(gameConfig());

  // The walk's checkpoints after a crash bank on the next launch rather than resume it.
  CRASH_SCREEN.stopGameOnCrash(() => {
    game.pause();
    game.sound.pauseAll();
    stopResuming(game);
  });
  // Phaser fits, places and reads pointers through the page frame's turn, and refits as #game,
  // the visible area or the turn changes.
  const parent = document.getElementById(GAME_PARENT_ID);
  if (parent === null) {
    throw new Error(`The page has no #${GAME_PARENT_ID} element for the game's canvas`);
  }
  followFrameTurn(
    {
      deviceResolution: { max: MAX_RENDER_SCALE },
      gameSize: game.scale.gameSize,
      parent,
      watch: pageFrameWatch(),
    },
    game,
  );
  followWorldCameras(game);
  const press = createCanvasPressAdmission(game);
  game.events.once(
    Core.Events.DESTROY,
    bindPressAdmission(game, press, () => game.canvas.parentElement?.inert === true),
  );
  let bootReady = false;
  let requiredUi: RequiredUiController | undefined;
  const offerLoading = createRequiredLoading([
    {
      retry() {},
      status: () => (bootReady && requiredUi?.state.kind === "ready" ? "ready" : "loading"),
    },
  ]);
  const markBootReady = () => {
    bootReady = true;
    offerLoading.invalidate();
  };
  game.events.once(BOOT_HANDED_OVER, markBootReady);
  const mountUi = () => {
    const layer = mountUiLayer(
      document,
      game.canvas,
      (box) => worldViewBox(pageInsets(), game.scale, box),
      press,
    );
    setUiLayer(layer);
    const required = createRequiredUi({ layer, progress: context.nativeProgress }, (retry) =>
      pauseLoadingError(game, mountLoadingError({ layer, retry }, document.body)),
    );
    game.registry.set(REQUIRED_UI, required);
    requiredUi = required;
    const stopOfferLoading = required.subscribe(offerLoading.invalidate);
    offerLoading.invalidate();
    const update = () => layer.update();
    const stopLoadingShade =
      loading === undefined ? undefined : followModalUnderlay(layer.input, loading.element);
    const ready = layer.onReady(update);
    game.events.on(Core.Events.PRE_RENDER, update);
    game.events.once(Core.Events.DESTROY, () => {
      ready();
      stopLoadingShade?.();
      stopOfferLoading();
      required.dispose();
      if (game.registry.get(REQUIRED_UI) === required) {
        game.registry.remove(REQUIRED_UI);
      }
      game.events.off(Core.Events.PRE_RENDER, update);
      setUiLayer(undefined);
    });
  };
  game.events.once(Core.Events.READY, mountUi);
  game.events.once(Core.Events.DESTROY, () => game.events.off(Core.Events.READY, mountUi));
  // Menus draw at most about 60 frames a second; a walk (RunScene) draws every frame.
  capFrameRate(MENU_FPS, () => game.scene.isActive(SCENE_KEYS.run), game);
  // The FPS counter is a device setting, so it shows in an installed app too.
  const fpsCounter = mountFpsCounter({
    rate: () => game.loop.actualFps,
    settings: pageDeviceSettings(),
  });
  game.events.once(Core.Events.DESTROY, () => fpsCounter.dispose());
  // Phaser would upload each texture again to set its nearest filter.
  game.events.once(Core.Events.READY, () => filterWithoutUpload(game.renderer));
  // The first frame drawn has every scene made.
  game.events.once(Core.Events.POST_RENDER, () =>
    sleepOnStillScreens((state) => fpsCounter.setLoopState(state), game),
  );

  // Captured before the scenes see it, so the key that opens a menu already shows its numbers.
  window.addEventListener("keydown", noteKeyPress, { capture: true });
  game.events.once(Core.Events.DESTROY, () =>
    window.removeEventListener("keydown", noteKeyPress, { capture: true }),
  );

  game.events.once(Core.Events.DESTROY, releaseLostTouchesOf(game));

  // With dev=1, the game is reachable from the console and from headless checks.
  if (pageDev()) {
    Object.assign(globalThis, { [DEV_GAME_GLOBAL]: game });
  }

  game.events.once(Core.Events.POST_RENDER, () => startupLoad.finish());
  // A staged update's Update now prompt opens over whatever screen shows once boot has handed over.
  const follower = followUpdates(game, offerLoading);
  game.events.once(Core.Events.DESTROY, () => {
    game.events.off(BOOT_HANDED_OVER, markBootReady);
    follower.dispose();
    offerLoading.dispose();
  });
  return game;
}

// Runs once the launch has decided to play this build (src/startup.ts), so a staged update has
// already activated.
export function startGame(context: GameStartup): void {
  setupPhoneApp();
  const stopForeground = bindGameForegroundInput(document);
  try {
    const game = bootGame(context);
    game.events.once(Core.Events.DESTROY, stopForeground);
  } catch (error) {
    stopForeground();
    throw error;
  }
}
