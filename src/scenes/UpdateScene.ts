import type { UpdateOfferState } from "@andornaut/game-kit/runtime/web/pwa/dom/launch";
import {
  followUpdateOffer,
  type UpdateOfferFollowContext,
  type UpdateOfferFollower,
} from "@andornaut/game-kit/runtime/web/pwa/dom/updateOfferCard";
import { focusTarget } from "@andornaut/game-kit/runtime/web/ui/dom/focusModality";
import { Core, type Game, Scene, Scenes } from "phaser";

import { gameData } from "../data/index.ts";
import { overlayRegion, updateModalLayout } from "../home/index.ts";
import { isPauseKey, menuKeyActs, screenArea } from "../input/index.ts";
import { bootFinished, updateOffers } from "../pwa/index.ts";
import type { DomQuestionPanel } from "../ui/dom/index.ts";
import { barTitleRoom, cardTitleRow, closeControl } from "../ui/index.ts";
import { measureModalTitle, modalTextWidth } from "./modalMeasure.ts";
import { mountNativeOverlay } from "./nativeOverlayReady.ts";
import { listenOutsideTap, nativeSceneAccepts } from "./overlay.ts";
import { profileWritesSettled } from "./profileStore.ts";
import { addHtmlModalCard } from "./questionPanel.ts";
import { addRampDim } from "./rampDim.ts";
import type { RunScene } from "./RunScene.ts";
import { SCENE_KEYS, TAP_BURST_SCENE_KEY } from "./sceneKeys.ts";

// Scenes the prompt leaves running: boot's retries, the tap bursts over every screen, the prompt
// itself, and the walk, which its own pause menu holds (holdForUpdate).
const LEFT_RUNNING: ReadonlySet<string> = new Set([
  SCENE_KEYS.boot,
  SCENE_KEYS.run,
  SCENE_KEYS.update,
  TAP_BURST_SCENE_KEY,
]);

// Holds play still under the prompt: a walk under way pauses under its pause menu, and every
// other running scene pauses as under any overlay, dimmed and inert. pauseOpening says the hold
// opened the walk's pause menu, which launches at Phaser's next step. The release resumes what it
// paused.
export function holdPlay(game: Game): { readonly pauseOpening: boolean; release(): void } {
  const { scene } = game;
  const walk = scene.isActive(SCENE_KEYS.run)
    ? (scene.getScene(SCENE_KEYS.run) as RunScene).holdForUpdate()
    : undefined;
  const paused = scene
    .getScenes(true)
    .map(({ sys }) => sys.settings.key)
    .filter((key) => !LEFT_RUNNING.has(key));
  for (const key of paused) {
    scene.pause(key);
  }
  return {
    pauseOpening: walk?.opened ?? false,
    release() {
      for (const key of paused) {
        if (scene.isPaused(key)) {
          scene.resume(key);
        }
      }
      walk?.release();
    },
  };
}

// Update now's prompt over whatever screen shows: the update modal (homeText.update) in the
// region under the top bar, over the dimmed screen, the card the kit's followUpdateOffer opens
// and closes (followUpdates). Update now passes the follower's save on; Cancel, its close
// control, a tap outside, P and Escape dismiss the offer, as back does through the follower.
// Update now closes the card while the build switches; a failed switch opens it again with the
// failure title.
export class UpdateScene extends Scene {
  private card: DomQuestionPanel | undefined;
  private awaitingPause = false;
  private follower: UpdateOfferFollower | undefined;
  // Whether the card has had its first chance to mount, so a title change remounts it.
  private placed = false;
  private title = "";
  private walking = false;

  constructor() {
    super(SCENE_KEYS.update);
  }

  create({ follower, pauseOpening, title }: UpdateSceneData): void {
    this.follower = follower;
    this.title = title;
    this.placed = false;
    this.walking = this.scene.isActive(SCENE_KEYS.run);
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.card?.destroy();
      this.card = undefined;
    });
    const dismiss = () => follower.dismiss();
    listenOutsideTap(
      this,
      () => (this.card === undefined ? undefined : screenArea([this.layout().panel])),
      dismiss,
    );
    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => {
      if (
        nativeSceneAccepts(this) &&
        menuKeyActs(event.repeat, event.code) &&
        isPauseKey(event.code)
      ) {
        dismiss();
      }
    });
    addRampDim(this);
    // The card goes over a pause menu the hold opened, so it mounts once that menu's panel takes
    // input (update), and the menu then dims and stills under it as other screens do.
    this.awaitingPause = pauseOpening;
    if (!this.awaitingPause) {
      mountNativeOverlay(this, () => this.mountCard());
    }
  }

  override update(): void {
    const pause = this.scene.get(SCENE_KEYS.pause);
    if (this.awaitingPause && pause.sys.isActive() && nativeSceneAccepts(pause)) {
      this.awaitingPause = false;
      mountNativeOverlay(this, () => this.mountCard());
      this.scene.pause(SCENE_KEYS.pause);
    }
  }

  // Whether the card shows and takes input.
  accepts(): boolean {
    return this.card?.accepts() ?? false;
  }

  setTitle(title: string): void {
    if (title !== this.title) {
      this.title = title;
      if (this.placed) {
        this.mountCard();
      }
    }
  }

  private layout() {
    const { button } = gameData.homeText.update;
    const { title } = this;
    const area = overlayRegion(this.walking ? "walk" : "home");
    const ink = {
      action: modalTextWidth(this, "title", [button]),
      cancel: modalTextWidth(this, "title", [gameData.homeText.shop.confirmCancel]),
      title: modalTextWidth(this, "title", [title]),
    };
    const layout = updateModalLayout(area, ink);
    const { extraHeight } = measureModalTitle(
      this,
      barTitleRoom(cardTitleRow(layout.panel), closeControl(layout.panel)),
      title,
    );
    return extraHeight === 0
      ? layout
      : updateModalLayout(area, { ...ink, titleExtraHeight: extraHeight });
  }

  // Mounts the card, replacing any shown; true once mounted.
  private mountCard(): boolean {
    this.card?.destroy();
    this.card = undefined;
    const follower = this.follower;
    if (follower !== undefined) {
      const { button, cancel, panel } = this.layout();
      const dismiss = () => follower.dismiss();
      const entries = [
        {
          label: gameData.homeText.shop.confirmCancel,
          press: dismiss,
          primary: false,
          rect: cancel,
        },
        {
          label: gameData.homeText.update.button,
          press: () => follower.accept(),
          primary: true,
          rect: button,
        },
      ];
      this.card = addHtmlModalCard(this, panel, this.title, entries, dismiss, dismiss);
    }
    this.placed = this.card !== undefined;
    return this.placed;
  }
}

// What the follower opens the prompt with: the follower, the offer's title, and whether the hold
// opened the walk's pause menu.
interface UpdateSceneData {
  readonly follower: UpdateOfferFollower;
  readonly pauseOpening: boolean;
  readonly title: string;
}

function updateScene(game: Game): UpdateScene {
  return game.scene.getScene(SCENE_KEYS.update) as UpdateScene;
}

// The control focused before the prompt, or null for none.
function focusedControl(): HTMLElement | null {
  return typeof document === "undefined" || document.activeElement === document.body
    ? null
    : (document.activeElement as HTMLElement | null);
}

// Focuses invoking again once the screens it held have rendered, unless another prompt opened
// meanwhile or the control can no longer take focus. Resumed native views restore admission at
// their existing render boundary.
function restoreFocusAfterRender(game: Game, invoking: HTMLElement, open: () => boolean): void {
  game.events.once(Core.Events.POST_RENDER, () => {
    if (
      !open() &&
      !invoking.ownerDocument.hidden &&
      invoking.isConnected &&
      !invoking.closest("[inert], [hidden]") &&
      invoking.ownerDocument.activeElement !== invoking
    ) {
      focusTarget(invoking);
    }
  });
}

// Runs act once boot has handed over to the first screen, at once if it has. Returns a function
// that cancels a run still waiting.
function afterBoot(game: Game, act: () => void): () => void {
  if (bootFinished()) {
    act();
    return () => {};
  }
  const step = () => {
    if (bootFinished()) {
      game.events.off(Core.Events.POST_STEP, step);
      act();
    }
  };
  game.events.on(Core.Events.POST_STEP, step);
  return () => game.events.off(Core.Events.POST_STEP, step);
}

// The prompt the kit's followUpdateOffer follows: it holds play still (holdPlay) while the offer
// shows, then resumes it and restores the focus the prompt took. An offer made while boot loads
// is the follower's from the start, so back dismisses it, but its hold and card wait until boot
// hands over, so the prompt never covers the loading screen. Update now saves (the walk's
// checkpoint, then every pending write) and switches to the staged build. The card closes while
// the build switches but play stays held: until the page reloads, until a failed switch's card
// takes the hold over, or until the switch ends with no card.
function offerContext(
  game: Game,
  offer: Pick<UpdateOfferState, "current" | "subscribe">,
): UpdateOfferFollowContext {
  let follower: UpdateOfferFollower | undefined;
  let pauseOpening = false;
  let title = "";
  // Cancels the card's run while it waits for boot.
  let cancelOpen = () => {};
  // The release of the hold the card closed on while Update now switches.
  let switching: (() => void) | undefined;
  return {
    back: window,
    card: (created) => {
      follower = created;
      return {
        accepts: () => game.scene.isActive(SCENE_KEYS.update) && updateScene(game).accepts(),
        close: () => {
          cancelOpen();
          game.scene.stop(SCENE_KEYS.update);
        },
        open: (opening) => {
          title = opening;
          cancelOpen = afterBoot(game, () => {
            const data: UpdateSceneData = { follower: created, pauseOpening, title };
            game.scene.run(SCENE_KEYS.update, data);
          });
        },
        setTitle: (next) => {
          title = next;
          updateScene(game).setTitle(next);
        },
      };
    },
    pause: () => {
      let release = switching;
      switching = undefined;
      if (release === undefined) {
        let releaseHold: (() => void) | undefined;
        const cancelHold = afterBoot(game, () => {
          const invoking = focusedControl();
          const hold = holdPlay(game);
          pauseOpening = hold.pauseOpening;
          releaseHold = () => {
            if (game.scene.isPaused(SCENE_KEYS.pause)) {
              game.scene.resume(SCENE_KEYS.pause);
            }
            hold.release();
            if (invoking !== null) {
              restoreFocusAfterRender(game, invoking, () => follower?.isOpen() === true);
            }
          };
        });
        release = () => {
          cancelHold();
          releaseHold?.();
        };
      } else {
        pauseOpening = false;
      }
      const held = release;
      return () => {
        if (!offer.current().accepting) {
          held();
          return;
        }
        switching = held;
        // The card a failed switch opens takes the hold over in the same notification.
        const stop = offer.subscribe(({ accepting }) => {
          if (!accepting) {
            stop();
            queueMicrotask(() => {
              if (switching === held) {
                switching = undefined;
                held();
              }
            });
          }
        });
      };
    },
    save: async () => {
      if (game.scene.isActive(SCENE_KEYS.run)) {
        await (game.scene.getScene(SCENE_KEYS.run) as RunScene).checkpointForUpdate();
      }
      await profileWritesSettled(updateScene(game));
    },
    text: gameData.homeText.update,
  };
}

// Follows the staged update's offer from the game's start, so back dismisses an offer at any
// time, while boot loads too; the prompt itself shows once boot has handed over.
export function followUpdates(game: Game): void {
  followUpdateOffer(offerContext(game, updateOffers), updateOffers);
}
