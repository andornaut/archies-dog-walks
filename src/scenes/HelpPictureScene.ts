import { animationKey } from "@andornaut/game-kit/runtime/art/aseprite";
import { hexColour } from "@andornaut/game-kit/runtime/colour";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import { Events, type GameObjects, Scene, Scenes } from "phaser";

import { gameData, type HelpPictureId } from "../data/index.ts";
import {
  type DragLoop,
  type DragMoment,
  dragMomentAt,
  type HelpPicture,
  helpPicture,
  packStillFrames,
  stillDragMoment,
  TOUCH_DRAG,
} from "../help/index.ts";
import { changeLabels, NOTHING_PAUSED } from "../hud/index.ts";
import { SCREEN_LAYOUT } from "../layout/index.ts";
import { currentZone, read } from "../rules/index.ts";
import { laneControlIn, laneMotionX, type Walk } from "../runner/index.ts";
import type { CardSceneData } from "./CardScene.ts";
import type { HudSceneData } from "./HudScene.ts";
import type { HudWalk } from "./hudWalk.ts";
import { onceSceneEvent } from "./overlay.ts";
import { currentSettings, walkerSpriteKey } from "./profileStore.ts";
import { ensureRoadPlaceholders, ItemViews } from "./run/itemViews.ts";
import { PackView } from "./run/packView.ts";
import { RoadArt, RoadView } from "./run/roadView.ts";
import { CHANGE_LABELS_EVENT } from "./run/runMomentEvents.ts";
import { ShadowPool } from "./run/shadowPool.ts";
import { DEPTH, LANE_XS, overPack, packPoint } from "./run/stage.ts";
import { SCENE_KEYS } from "./sceneKeys.ts";
import { freezeScene, type ScenePicture, showAsPicture } from "./scenePicture.ts";
import { anyAnimating, type StillScene } from "./stillScreen.ts";
import { tagFrame } from "./uiKit.ts";

// The picture's pack, and a redraw of it for a walk with the pack elsewhere.
interface PackDraw {
  readonly draw: (walk: Walk) => void;
  readonly pack: PackView;
}

// A drag in motion: the loop, its swipe tags' frame times, the seconds played, and what draws
// it.
interface DragPlay {
  readonly frameMs: readonly number[];
  readonly loop: DragLoop;
  readonly pack: PackDraw;
  readonly picture: HelpPicture;
  seconds: number;
  readonly touch: GameObjects.Image | null;
}

const LAYOUT = SCREEN_LAYOUT;
const ROAD_TEXTURE = "help-road";
// The frame a still picture shows of an animation, where not its first: the heart a bump
// knocks off is at its fullest.
const STILL_FRAMES: Readonly<Record<string, number>> = {
  [animationKey("fx-heart-loss", "pop")]: 1,
};

export interface HelpPictureData {
  // Where the picture shows on the help page: the walk screen at full size, its columns in place
  // under the frame.
  frame: Rect;
  page: HelpPictureId;
}

// A help page's picture: a moment of the walk screen, held still but for a drag that moves the
// pack, which plays in a loop unless motion is reduced. It is drawn by the walk's own road, item
// and pack views here, and the HUD and card scenes as pictures over it, each through cameras on
// the page's strips of the screen. Restarted for each page; stopping it stops the HUD and card
// pictures with it.
export class HelpPictureScene extends Scene implements StillScene {
  // The road art's pixels, read once and kept across pages, as the walk keeps its own.
  private readonly roadArt = new RoadArt(this);
  // The drag playing, unless the picture is still.
  private drag: DragPlay | undefined;

  constructor() {
    super(SCENE_KEYS.helpPicture);
  }

  create({ frame, page }: HelpPictureData): void {
    const picture = helpPicture(gameData, page);
    const view: ScenePicture = { frame, screenX: frame.x, strips: picture.strips };
    showAsPicture(this, view);
    this.drag = undefined;
    this.events.once(Scenes.Events.SHUTDOWN, () => {
      this.scene.stop(SCENE_KEYS.helpHud);
      this.scene.stop(SCENE_KEYS.helpCard);
    });
    const walkerKey = walkerSpriteKey(this, picture.walk.run.walker);
    const packDraw = this.drawWalk(walkerKey, picture);
    const { pack } = packDraw;
    const { drag } = picture;
    if (drag !== null) {
      const touch = this.textures.exists(TOUCH_DRAG.key)
        ? this.add.image(0, 0, TOUCH_DRAG.key).setOrigin(0).setDepth(DEPTH.fx)
        : null;
      const swipe = this.anims.get(animationKey(TOUCH_DRAG.key, TOUCH_DRAG.tags.right));
      const frameMs = swipe?.frames.map((shown) => shown.duration) ?? [];
      const play: DragPlay = {
        frameMs,
        loop: drag,
        pack: packDraw,
        picture,
        seconds: 0,
        touch,
      };
      // Played in motion, the road and its items standing as they are while the pack walks;
      // held on its still frame with reduced motion or without the swipe's frames.
      const still = currentSettings(this).reducedMotion || frameMs.length === 0;
      this.drag = still ? undefined : play;
      this.drawDrag(play, still ? stillDragMoment(drag) : this.dragMoment(play));
    }
    // Held with each pack figure on its fixed frame, whichever frame its tag has reached.
    if (this.drag === undefined) {
      const frames = packStillFrames(gameData, walkerKey, picture);
      this.events.once(Scenes.Events.POST_UPDATE, () => freezeScene(this, frames));
    }
    if (picture.hud) {
      this.showHud(picture, view, pack);
    }
    if (picture.card !== null) {
      const data: CardSceneData = {
        onChoose: () => undefined,
        // Left out: the fork picture's frame ends partway down the End walk button.
        onHeadHome: null,
        picture: view,
        view: picture.card,
      };
      this.scene.launch(SCENE_KEYS.helpCard, data);
      this.whenCreated(SCENE_KEYS.helpCard, (card) =>
        card.events.once(Scenes.Events.POST_UPDATE, () => freezeScene(card, STILL_FRAMES)),
      );
    }
  }

  // The road, its items and the pack, its walker drawn as walkerKey, as the run draws them for
  // this walk, held still. The pack can be drawn again, as in another lane, through the returned
  // PackDraw.
  private drawWalk(walkerKey: string, picture: HelpPicture): PackDraw {
    const { walk } = picture;
    const zone = currentZone(gameData, walk.run);
    const colour = hexColour(zone.roadShadowColour);
    ensureRoadPlaceholders(this);
    new RoadView(this, this.roadArt, LAYOUT.rasterView, ROAD_TEXTURE).draw(walk, zone, 0);
    const itemShadows = new ShadowPool(this);
    const items = new ItemViews(this, () => undefined);
    items.draw(walk, picture.halted, true, itemShadows.frame(colour));
    itemShadows.hideUnused();
    const dogs = walk.run.pack.map(({ dog }) => dog);
    const pack = new PackView(this, dogs, walkerKey);
    const packShadows = new ShadowPool(this);
    const draw = (shown: Walk) => {
      pack.draw(shown, {
        halted: picture.halted,
        itemPoint: (id) => items.point(id),
        pulls: picture.pulls,
        shadow: packShadows.frame(colour),
        still: true,
      });
      packShadows.hideUnused();
    };
    draw(walk);
    return { draw, pack };
  }

  isStill(): boolean {
    return this.drag === undefined && !anyAnimating(this.children.list);
  }

  override update(_time: number, delta: number): void {
    const play = this.drag;
    if (play !== undefined) {
      play.seconds += delta / 1000;
      this.drawDrag(play, this.dragMoment(play));
    }
  }

  private dragMoment(play: DragPlay): DragMoment {
    const swipeStart = read(gameData.tuning, "pixels", "swipeStartDistance");
    return dragMomentAt(play.frameMs, swipeStart, play.loop, play.seconds);
  }

  // The drag at its moment: the pack in its lane or gliding, and the touch hint.
  private drawDrag(play: DragPlay, moment: DragMoment): void {
    const { walk } = play.picture;
    play.pack.draw({ ...walk, road: { ...walk.road, control: laneControlIn(moment.motion) } });
    const touch = play.touch;
    const frame = tagFrame(
      this,
      TOUCH_DRAG.key,
      TOUCH_DRAG.tags[moment.touch.tag],
      moment.touch.index,
    );
    if (touch !== null && frame !== undefined) {
      const { anchor } = TOUCH_DRAG;
      const start = play.loop.touchStart;
      touch.setFrame(frame).setPosition(start.x - anchor.x, start.y - anchor.y);
    }
  }

  // The HUD as a picture of this walk: once it is up, the walk raises the picture's changes,
  // and after its first update it is held still.
  private showHud(picture: HelpPicture, view: ScenePicture, pack: PackView): void {
    const events = new Events.EventEmitter();
    const { walk } = picture;
    const source: HudWalk = {
      dogPoint: (dog) => pack.dogPoint(dog),
      events,
      hudView: () => ({
        affected: [],
        explaining: undefined,
        packX: laneMotionX(LANE_XS, walk.road.control.motion),
        pressedEffect: undefined,
        run: walk.run,
      }),
      reducedMotion: () => true,
      runPause: () => NOTHING_PAUSED,
    };
    const data: HudSceneData = { picture: { source, stillFrames: STILL_FRAMES, view } };
    this.scene.launch(SCENE_KEYS.helpHud, data);
    this.whenCreated(SCENE_KEYS.helpHud, (hud) => {
      if (picture.changes.length > 0) {
        const labels = changeLabels(overPack(packPoint(walk)), picture.changes);
        const { collisionLead } = picture;
        const head = collisionLead === undefined ? undefined : pack.dogPoint(collisionLead);
        if (head !== undefined) {
          for (const label of labels) {
            if (label.target.kind === "dog" && label.amount < 0) {
              label.collision = { delayMs: 0, head };
            }
          }
        }
        events.emit(CHANGE_LABELS_EVENT, labels);
      }
      hud.events.once(Scenes.Events.POST_UPDATE, () => freezeScene(hud, STILL_FRAMES));
    });
  }

  // Runs then once the scene of key is created, unless this picture has gone first.
  private whenCreated(key: string, then: (scene: Scene) => void): void {
    const scene = this.scene.get(key);
    onceSceneEvent(this, scene.events, Scenes.Events.CREATE, () => then(scene));
  }
}
