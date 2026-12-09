import { itemAt } from "@andornaut/game-kit/runtime/arrays";
import { hexColour } from "@andornaut/game-kit/runtime/colour";
import type { Rect } from "@andornaut/game-kit/runtime/rect";
import type { GameObjects, Scene, Tweens } from "phaser";

import { dogSpriteKey, SQUIRREL_ICON_KEY } from "../../assets/index.ts";
import {
  playEffect,
  playTag,
  playTagOnce,
  type Shadow,
  spriteMetrics,
} from "../../assets/phaser/index.ts";
import type { DogId } from "../../data/ids.ts";
import { gameData } from "../../data/index.ts";
import { trotOffX } from "../../hud/index.ts";
import {
  distanceAtY,
  formationOrder,
  graceAlpha,
  packDogOf,
  packPlacements,
  project,
} from "../../layout/index.ts";
import type { StandingDog } from "../../pack/index.ts";
import { type Figure, PackFigures } from "../../pack/phaser/index.ts";
import { currentZone, read } from "../../rules/index.ts";
import { laneMotionX, pullPose, type Pulls, type Walk } from "../../runner/index.ts";
import { packDogs } from "../../state/index.ts";
import { playBarkWord } from "../comicWord.ts";
import { type DogSignal, dogTop, iconArt, playPullFail, PullSignals } from "../pullSignals.ts";
import { DEPTH, LANE_XS, LAYOUT, PROJECTION } from "./stage.ts";
import { TipSparkle } from "./tipSparkle.ts";

// A fired dog trots off the road by its nearer edge over ms, off the side of the screen.
// Reduced motion fades it out where it stands. Returns the tween, so the walk can hold it.
function trotOffRoad(
  scene: Scene,
  trot: {
    ms: number;
    road: Rect;
    still: boolean;
  },
  sprite: GameObjects.Sprite,
  done: () => void,
): Tweens.Tween {
  const duration = trot.ms;
  if (trot.still) {
    return scene.tweens.add({
      alpha: 0,
      duration,
      onComplete: () => {
        sprite.setAlpha(1);
        done();
      },
      targets: sprite,
    });
  }
  const toX = trotOffX(trot.road, sprite.displayWidth / 2, sprite.x);
  playTag(sprite, sprite.texture.key, "walk");
  sprite.setFlipX(toX < sprite.x);
  return scene.tweens.add({
    duration,
    onComplete: () => {
      sprite.setFlipX(false);
      done();
    },
    targets: sprite,
    x: toX,
  });
}

// What the pack is drawn with each frame besides the walk.
interface PackFrame {
  halted: boolean;
  // A road item's middle on screen, for the line a strain points along.
  itemPoint: (id: number) => { x: number; y: number } | null;
  pulls: Pulls;
  shadow: Shadow;
  // Whether animations keep still, from the player's settings.
  still: boolean;
}

// The walker, the dogs on their leashes, and what shows over them: each dog's pull signals
// and the bursts over it, and the tip sparkle over the lead dog.
export class PackView {
  private readonly dogSprites: ReadonlyMap<DogId, GameObjects.Sprite>;
  // The tag each dog's sprite last played.
  private readonly dogTags = new Map<DogId, string>();
  // Each dog's pull pose tag on the last frame drawn, which a reaction does not hold back.
  private readonly pullTags = new Map<DogId, string | undefined>();
  private readonly figures: PackFigures;
  // Fired dogs trotting off the road, drawn by their trot and not with the pack.
  private readonly leaving = new Map<DogId, Tweens.Tween>();
  // The front walking dog in formation order on the last frame drawn, undefined with none.
  private lead: DogId | undefined;
  private pose: "idle" | "walk" = "walk";
  private readonly pullSignals: PullSignals;
  // Sprites playing a one-off reaction, which the pack's pose waits for.
  private readonly reacting = new Set<GameObjects.Sprite>();
  private readonly scene: Scene;
  private readonly tipSparkle: TipSparkle;
  private readonly walker: Figure;

  constructor(scene: Scene, dogs: readonly DogId[], walkerSprite: string) {
    this.scene = scene;
    this.figures = new PackFigures(scene, { still: false, tag: "walk" }, walkerSprite, dogs);
    this.dogSprites = this.figures.dogs;
    const { walker } = this.figures;
    if (walker === undefined) {
      throw new Error("The walk's pack has a walker");
    }
    this.walker = walker;
    this.pullSignals = new PullSignals(scene, DEPTH.fx);
    this.tipSparkle = new TipSparkle(scene, DEPTH.fx, () => ({
      lead: this.lead === undefined ? undefined : this.dogPoint(this.lead),
      walker: dogTop(walker.sprite),
    }));
  }

  // A grabbed tip, or a treat that pays cash, twinkles over the lead dog, or the walker with no
  // dog shown, restarting a twinkle still playing; reduced motion skips it.
  tipGrabbed(still: boolean): void {
    this.tipSparkle.play(still);
  }

  // The dog's centre column and top opaque row on the road, while it is shown there.
  dogPoint(dog: DogId): { x: number; y: number } | undefined {
    const sprite = this.dogSprites.get(dog);
    return sprite?.visible === true ? dogTop(sprite) : undefined;
  }

  walkerSprite(): GameObjects.Sprite {
    return this.walker.sprite;
  }

  // The dogs' sprites shown on the road, of those given.
  sprites(dogs: readonly DogId[]): GameObjects.Sprite[] {
    return dogs.flatMap((dog) => this.dogSprites.get(dog) ?? []);
  }

  // The dog's centre column and the row its feet stand on, while it is shown on the road.
  dogFeet(dog: DogId): { x: number; y: number } | undefined {
    const sprite = this.dogSprites.get(dog);
    return sprite?.visible === true ? { x: dogTop(sprite).x, y: sprite.y } : undefined;
  }

  // Visible pack feet, with the walker first, from the actors' actual drawn positions.
  cueFeet(): readonly { x: number; y: number }[] {
    const walker = this.walkerFeet();
    return [
      ...(walker === undefined ? [] : [walker]),
      ...[...this.dogSprites.keys()].flatMap((dog) => {
        const feet = this.dogFeet(dog);
        return feet === undefined ? [] : [feet];
      }),
    ];
  }

  walkerFeet(): { x: number; y: number } | undefined {
    const { sprite } = this.walker;
    return sprite.visible ? { x: sprite.x, y: sprite.y } : undefined;
  }

  // The walker stumbles and every dog plays tags in order, then each takes the pose the pack
  // has by then; reduced motion skips it.
  stumble(still: boolean, tags: readonly string[]): void {
    if (still) {
      return;
    }
    const { walker } = this;
    this.react(walker.sprite, walker.key, ["stumble"], () =>
      playTag(walker.sprite, walker.key, this.pose),
    );
    this.dogsReact([...this.dogSprites.keys()], tags);
  }

  // Each dog plays tags in order, then takes the pack's pose, a dog trotting off its walk; with
  // no tags it carries on as it was.
  dogsReact(dogs: readonly DogId[], tags: readonly string[]): void {
    if (tags.length === 0) {
      return;
    }
    for (const dog of dogs) {
      const sprite = this.dogSprites.get(dog);
      if (sprite === undefined) {
        continue;
      }
      const key = dogSpriteKey(gameData, dog);
      this.react(sprite, key, tags, () => {
        this.dogTags.delete(dog);
        if (this.leaving.has(dog)) {
          playTag(sprite, key, "walk");
        }
      });
    }
  }

  // The sprite plays tags once each in order, the pack's pose waiting for them, then done.
  private react(
    sprite: GameObjects.Sprite,
    key: string,
    tags: readonly string[],
    done: () => void,
  ): void {
    const [tag, ...rest] = tags;
    if (tag === undefined) {
      this.reacting.delete(sprite);
      done();
      return;
    }
    this.reacting.add(sprite);
    playTagOnce(sprite, key, tag, () => this.react(sprite, key, rest, done));
  }

  // A blocked strain that ended without a pull bursts over its dog.
  pullFailed(dogs: readonly DogId[]): void {
    for (const dog of dogs) {
      const sprite = this.dogSprites.get(dog);
      if (sprite?.visible === true) {
        playPullFail(this.scene, dogTop(sprite), DEPTH.fx);
      }
    }
  }

  // The fired dog trots off the road over ms, the firing's hold.
  trotOff(dog: DogId, ms: number, still: boolean): void {
    const sprite = this.dogSprites.get(dog);
    if (sprite === undefined || !sprite.visible) {
      return;
    }
    const trot = { ms, road: LAYOUT.roadView, still };
    const tween = trotOffRoad(this.scene, trot, sprite, () => {
      this.leaving.delete(dog);
      sprite.setVisible(false);
    });
    this.leaving.set(dog, tween);
  }

  // The fired dogs' trots stop while the walk is paused, so each ends with its hold.
  holdTrots(paused: boolean): void {
    for (const [dog, tween] of this.leaving) {
      if (paused === tween.isPaused()) {
        continue;
      }
      const sprite = this.dogSprites.get(dog);
      if (paused) {
        tween.pause();
        sprite?.anims.pause();
      } else {
        tween.resume();
        sprite?.anims.resume();
      }
    }
  }

  // The walker stands on the feet line at scale 1; each dog's feet stand its place in the
  // formation, up the screen and across from where the projection puts the walker's lane on that
  // row, so the pack is drawn as it collides. Lower feet are drawn in front. While the walk is
  // held, they stand idle. Through the grace window after a hit, the walker and walking dogs
  // blink, or stay dimmed with reduced motion (graceAlpha); leashes keep their normal alpha.
  draw(walk: Walk, frame: PackFrame): void {
    const { halted, pulls, shadow, still } = frame;
    const alpha = graceAlpha(
      still,
      read(gameData.tuning, "seconds", "collisionGrace"),
      walk.road.invulnerableSeconds,
    );
    const walkerX = Math.round(laneMotionX(LANE_XS, walk.road.control.motion));
    const footY = PROJECTION.footY;
    const walking = formationOrder(packDogs(walk.run));
    [this.lead] = walking;
    const placements = packPlacements(PROJECTION, walking.map(packDogOf));
    const pose = halted ? "idle" : "walk";
    const posed = pose !== this.pose;
    this.pose = pose;
    const standing: StandingDog[] = [];
    for (const [dog, sprite] of this.dogSprites) {
      if (this.leaving.has(dog)) {
        continue;
      }
      const rank = walking.indexOf(dog);
      sprite.setVisible(rank >= 0);
      if (rank < 0) {
        continue;
      }
      const placement = itemAt(placements, rank);
      const distance = distanceAtY(PROJECTION, footY + placement.footDy);
      const placed = project(PROJECTION, { distance, x: walkerX });
      const feet = { footY: Math.round(placed.y), x: Math.round(placed.x + placement.dx) };
      standing.push({ dog, feet, placement, rank });
    }
    const leash = {
      colour: hexColour(currentZone(gameData, walk.run).leashColour),
      taut: pulls.strain?.dog ?? null,
    };
    const drawn = this.figures.stand(DEPTH.sprite, shadow, leash, {
      dogs: standing,
      walker: { footY, x: walkerX },
    });
    for (const { dog, feet } of standing) {
      const sprite = this.dogSprites.get(dog);
      const shown = drawn.get(dog);
      if (sprite !== undefined && shown !== undefined) {
        this.poseDog(walk, dog, sprite, shown.key, pose, frame, {
          x: feet.x,
          y: feet.footY - Math.round(spriteMetrics(shown.key).feetY * shown.scale),
        });
      }
    }
    const { walker } = this;
    walker.sprite.setAlpha(alpha);
    // A fired dog's trot owns its alpha while it leaves the pack.
    for (const [dog, sprite] of this.dogSprites) {
      if (sprite.visible && !this.leaving.has(dog)) {
        sprite.setAlpha(alpha);
      }
    }
    if (posed && !this.reacting.has(walker.sprite)) {
      playTag(walker.sprite, walker.key, pose, still && halted);
    }
    this.tipSparkle.follow();
    this.drawSignals(walking, frame);
  }

  // A bubble over the straining dog with the squirrel's icon, the dotted line and arrow to it,
  // and the blocked mark while the fairness rule holds the pull back.
  private drawSignals(walking: readonly DogId[], frame: PackFrame): void {
    const { strain } = frame.pulls;
    const sprite = strain === null ? undefined : this.dogSprites.get(strain.dog);
    const signals: DogSignal[] =
      strain === null || sprite === undefined || !walking.includes(strain.dog)
        ? []
        : [
            {
              blocked: strain.blocked,
              dog: strain.dog,
              icon: iconArt(this.scene, SQUIRREL_ICON_KEY, "S"),
              target: frame.itemPoint(strain.itemId),
              top: dogTop(sprite),
            },
          ];
    this.pullSignals.draw(signals, frame.still);
  }

  // A dog leans for its tell and its pull, mirrored for the left, and otherwise takes the
  // pack's pose; the bark pops over its head as the tell starts, once, whether or not a
  // reaction holds back the lean. The pack's pose holds still only while the walk is halted.
  private poseDog(
    walk: Walk,
    dog: DogId,
    sprite: GameObjects.Sprite,
    key: string,
    pose: string,
    frame: PackFrame,
    head: { x: number; y: number },
  ): void {
    const { halted, still } = frame;
    const pull = pullPose(gameData, walk.run, frame.pulls, dog);
    const tag = pull?.tag ?? pose;
    const shown = this.dogTags.get(dog);
    if (tag !== shown && !this.reacting.has(sprite)) {
      playTag(sprite, key, tag, pull === null ? still && halted : still);
      this.dogTags.set(dog, tag);
    }
    const told = this.pullTags.get(dog);
    this.pullTags.set(dog, pull?.tag);
    if (pull?.tag === "tell" && told !== "tell") {
      // The bark word in motion; the plain bark with reduced motion or without font-comic.
      const word = gameData.runText.comicWords.bark;
      if (still || !playBarkWord(this.scene, head, DEPTH.fx, word)) {
        playEffect(this.scene, "fx-bark", "pop", head, DEPTH.fx);
      }
    }
    sprite.setFlipX(pull?.direction === -1);
  }
}
