import type { UpdateOfferState } from "@andornaut/game-kit/runtime/web/pwa/dom/launch";
import {
  followUpdateOffer,
  type UpdateOfferFollowContext,
  type UpdateOfferFollower,
} from "@andornaut/game-kit/runtime/web/pwa/dom/updateOfferCard";
import { UPDATE_OFFER_TEXT } from "@andornaut/game-kit/runtime/web/pwa/updateOfferText";
import { focusTarget } from "@andornaut/game-kit/runtime/web/ui/dom/focusModality";
import { Core, type Game, Scene, Scenes } from "phaser";

import { gameData } from "../data/index.ts";
import { overlayRegion, updateModalLayout } from "../home/index.ts";
import { isPauseKey, menuKeyActs, sceneKeyAllowed, screenArea } from "../input/index.ts";
import { updateOffers } from "../pwa/index.ts";
import type { DomQuestionPanel } from "../ui/dom/index.ts";
import { barTitleRoom, cardTitleRow, closeControl } from "../ui/index.ts";
import { measureModalTitle, modalTextWidth } from "./modalMeasure.ts";
import { mountNativeOverlay } from "./nativeOverlayReady.ts";
import {
  listenOutsideTap,
  nativeSceneAccepts,
  type OverlayData,
  UPDATE_OVERLAY_PAUSE,
} from "./overlay.ts";
import { profileWritesSettled } from "./profileStore.ts";
import { addHtmlModalCard } from "./questionPanel.ts";
import { addRampDim } from "./rampDim.ts";
import type { RunScene } from "./RunScene.ts";
import { SCENE_KEYS, sceneShown, TAP_BURST_SCENE_KEY } from "./sceneKeys.ts";
import { FRAME_WANTED_EVENT, type StillScene } from "./stillScreen.ts";

// Scenes the prompt leaves running: boot's retries, the tap bursts over every screen, the prompt
// itself, and the walk, which its own pause menu holds (holdForUpdate).
const LEFT_RUNNING: ReadonlySet<string> = new Set([
  SCENE_KEYS.boot,
  SCENE_KEYS.run,
  SCENE_KEYS.update,
  TAP_BURST_SCENE_KEY,
]);

// The scene queue may launch an admitted overlay after the update starts. That overlay
// now owns its underlying scene's pause and releases it on close.
function resumeUncovered({ scene }: Game, key: string): void {
  if (
    scene.isPaused(key) &&
    !scene
      .getScenes(true)
      .some(({ sys }) => (sys.settings.data as OverlayData | undefined)?.resume === key)
  ) {
    scene.resume(key);
  }
}

// Holds play still under the prompt: a walk under way pauses under its pause menu, and every
// other running scene pauses as under any overlay, dimmed and inert. pauseOpening says the hold
// opened the walk's pause menu, which launches at Phaser's next step. The release resumes what it
// paused.
export function holdPlay(game: Game): { readonly pauseOpening: boolean; release(): void } {
  const { scene } = game;
  const run = scene.isActive(SCENE_KEYS.run)
    ? (scene.getScene(SCENE_KEYS.run) as RunScene)
    : undefined;
  const walk = run?.holdForUpdate();
  const menu = run?.runPause().menu;
  const pauseOpening =
    walk?.opened === true ||
    ((menu === "open" || menu === "confirmHome") && !sceneShown(scene, SCENE_KEYS.pause));
  const paused = scene
    .getScenes(true)
    .map(({ sys }) => sys.settings.key)
    .filter((key) => !LEFT_RUNNING.has(key));
  for (const key of paused) {
    scene.pause(key, UPDATE_OVERLAY_PAUSE);
  }
  return {
    pauseOpening,
    release() {
      for (const key of paused) {
        resumeUncovered(game, key);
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
export class UpdateScene extends Scene implements StillScene {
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
        sceneKeyAllowed(event) &&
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

  isStill(): boolean {
    return !this.awaitingPause && this.accepts();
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
      cancel: modalTextWidth(this, "title", [UPDATE_OFFER_TEXT.cancel]),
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
          label: UPDATE_OFFER_TEXT.cancel,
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
      this.card = addHtmlModalCard(
        this,
        "medium",
        panel,
        this.title,
        entries,
        dismiss,
        dismiss,
        true,
      );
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
// their render boundary.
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

function offerContext(
  game: Game,
  offer: Pick<UpdateOfferState, "current" | "subscribe">,
  loading: UpdateOfferFollowContext["loading"],
): UpdateOfferFollowContext {
  let follower: UpdateOfferFollower | undefined;
  let pauseOpening = false;
  // The release of the hold the card closed on while Update now switches.
  let switching: (() => void) | undefined;
  return {
    back: window,
    card: (created) => {
      follower = created;
      return {
        accepts: () => game.scene.isActive(SCENE_KEYS.update) && updateScene(game).accepts(),
        close: () => {
          game.scene.stop(SCENE_KEYS.update);
          game.events.emit(FRAME_WANTED_EVENT);
        },
        open: (opening) => {
          const data: UpdateSceneData = { follower: created, pauseOpening, title: opening };
          game.scene.run(SCENE_KEYS.update, data);
          game.events.emit(FRAME_WANTED_EVENT);
        },
        setTitle: (next) => {
          updateScene(game).setTitle(next);
        },
      };
    },
    loading,
    pause: () => {
      let release = switching;
      switching = undefined;
      if (release === undefined) {
        const invoking = focusedControl();
        const hold = holdPlay(game);
        pauseOpening = hold.pauseOpening;
        release = () => {
          if (hold.pauseOpening) {
            resumeUncovered(game, SCENE_KEYS.pause);
          }
          hold.release();
          game.events.emit(FRAME_WANTED_EVENT);
          if (invoking !== null) {
            restoreFocusAfterRender(game, invoking, () => follower?.isOpen() === true);
          }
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

export function followUpdates(
  game: Game,
  loading: UpdateOfferFollowContext["loading"],
): UpdateOfferFollower {
  return followUpdateOffer(offerContext(game, updateOffers, loading), updateOffers);
}
