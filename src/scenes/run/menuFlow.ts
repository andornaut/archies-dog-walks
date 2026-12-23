import type { Scene } from "phaser";

import { type HomeNoteLine, playerPaused, type RunPause } from "../../hud/index.ts";
import type { CardView, Choice } from "../../rules/index.ts";
import type { CardSceneData } from "../CardScene.ts";
import type { PauseOverlay, PauseSceneData } from "../PauseScene.ts";
import { SCENE_KEYS, type SceneKey, sceneShown } from "../sceneKeys.ts";
import type { SettingsScene } from "../SettingsScene.ts";
import { soundboardOf } from "../soundboard.ts";
import type { ZoneCelebrationSceneData } from "../ZoneCelebrationScene.ts";
import type { EndDestination } from "./endDestination.ts";

// What the menus need of the run.
interface MenuFlowHost {
  dropPress: () => void;
  // Heads home from the pause menu, once it has closed.
  headHome: (destination: EndDestination) => void;
  // What the Home question says going home now keeps and gives up.
  homeNote: () => readonly HomeNoteLine[];
  // Whether the walk is over or not yet started, when the menu stays shut.
  over: () => boolean;
  // Holds the screen awake, or lets it sleep while the player has paused the walk.
  keepAwake: (awake: boolean) => void;
  // What the pause menu's note says End walk keeps.
  pauseNote: () => string;
}

// Everything that pauses the walk but the hit stop, which the session holds, and an
// explanation's detail card, which the input holds.
type MenuPause = Omit<RunPause, "hitStop" | "hold">;

// What pauses the walk over the run scene: a card, the zone celebration, the pause menu or the Home
// question, and the page out of view or focus. pause() reports all of them, and walkPaused decides
// from it, so each new one pauses the walk.
export class MenuFlow {
  private blurred = false;
  private cardView: CardView | undefined;
  private celebrating = false;
  // Whether the player's pause holds the run scene's tweens and timers and ducks the music.
  private held = false;
  private hidden = false;
  private readonly host: MenuFlowHost;
  private homeDestination: EndDestination = "end";
  private pauseMode: PauseSceneData["mode"] = "menu";
  private pauseOpen = false;
  // Help or the settings, which the walk bar's button opens with the menu, once.
  private pauseOverlay: PauseOverlay | undefined;
  // Whether the page the menu last opened from the walk bar opened alone, so closing it resumes
  // the walk.
  private pageAlone = false;
  private readonly scene: Scene;

  // A walk starts unheld, as held does. The scene's clock keeps its paused flag across a
  // restart, where its tweens reset theirs, so the flag is reset here.
  constructor(scene: Scene, host: MenuFlowHost) {
    this.scene = scene;
    this.host = host;
    scene.time.paused = false;
  }

  // The card open over the walk, if any.
  card(): CardView | undefined {
    return this.cardView;
  }

  pause(): MenuPause {
    return {
      card: this.cardView !== undefined || this.celebrating,
      menu: this.menuState(),
      page: this.hidden ? "hidden" : this.blurred ? "blurred" : "shown",
    };
  }

  // The zone celebration holds the walk from the zone's end, while its fee coins fly, until it
  // closes.
  holdForCelebration(): void {
    this.celebrating = true;
  }

  // The celebration over the walk, which it holds as a card does, the run scene running under it
  // so the walk bar's buttons work; onDone runs once it has closed.
  showCelebration(data: ZoneCelebrationSceneData): void {
    const launched: ZoneCelebrationSceneData = {
      ...data,
      onDone: () => {
        this.celebrating = false;
        data.onDone();
      },
    };
    this.scene.scene.launch(SCENE_KEYS.zoneCelebration, launched);
  }

  // The card holds the walk from now; a replayed choice closes it before it shows.
  holdForCard(view: CardView): void {
    this.cardView = view;
  }

  // A fork card's End walk button asks the Home question over it.
  showCard(view: CardView, onChoose: (choice: Choice) => void): void {
    soundboardOf(this.scene).play("cardOpen");
    const data: CardSceneData = {
      onChoose,
      onHeadHome: () => this.openPause("homeQuestion"),
      view,
    };
    this.scene.scene.launch(SCENE_KEYS.card, data);
  }

  closeCard(): void {
    this.cardView = undefined;
    this.scene.scene.stop(SCENE_KEYS.card);
  }

  closeZoneOverlays(): void {
    this.closeCard();
    this.celebrating = false;
    this.scene.scene.stop(SCENE_KEYS.zoneCelebration);
  }

  // The tab hid or showed again.
  setPageHidden(hidden: boolean): void {
    this.hidden = hidden;
  }

  // The window lost focus or got it back.
  setPageBlurred(blurred: boolean): void {
    this.blurred = blurred;
  }

  // Cheats, Help or the settings count while an explanation's detail card covers them, paused.
  private menuState(): RunPause["menu"] {
    if (!this.pauseOpen) {
      return "closed";
    }
    const { scene } = this.scene;
    const shown = (key: SceneKey) => sceneShown(scene, key);
    if (shown(SCENE_KEYS.help)) {
      return "help";
    }
    if (shown(SCENE_KEYS.settings)) {
      return "settings";
    }
    if (shown(SCENE_KEYS.cheats)) {
      return "cheats";
    }
    return this.pauseMode === "homeQuestion" ? "confirmHome" : "open";
  }

  // The pause menu, or the Home question, over the walk or over the card that holds
  // it. The walk steps only while walking, so the menu stops it without pausing the run
  // scene: sprite animations loop on, while tweens and timers stop, keeping a hit moment in
  // step with its hit stop. The card under the menu pauses and hides, so no card shows beside
  // the menu's panel; a zone celebration under it pauses. The HUD keeps running, so the top
  // bar's buttons work and redraw. Opened in another mode while open, it restarts in that mode.
  openPause(mode: PauseSceneData["mode"], destination: EndDestination = "end"): void {
    if (this.host.over()) {
      return;
    }
    const { scene } = this;
    const changed = mode !== this.pauseMode || destination !== this.homeDestination;
    this.homeDestination = destination;
    if (this.pauseOpen) {
      if (changed) {
        this.pauseMode = mode;
        this.restartPause();
      }
      return;
    }
    this.pauseOpen = true;
    this.pauseMode = mode;
    this.host.dropPress();
    this.hold();
    if (this.cardView !== undefined) {
      scene.scene.pause(SCENE_KEYS.card);
      scene.scene.setVisible(false, SCENE_KEYS.card);
    }
    if (scene.scene.isActive(SCENE_KEYS.zoneCelebration)) {
      scene.scene.pause(SCENE_KEYS.zoneCelebration);
    }
    scene.scene.launch(SCENE_KEYS.pause, this.pauseData());
  }

  // Navigation confirms the same settlement while returning directly to the title.
  openTitleQuestion(): void {
    this.openPause("homeQuestion", "title");
  }

  // The walk bar's Help and Settings buttons: help or the settings over the pause menu, the walk
  // paused under them. Opened from the walk, closing them resumes it; opened over the menu or
  // the question, closing them shows the menu. Over the settings, help opens in their place,
  // closing as they would have.
  openFromBar(open: PauseOverlay["open"]): void {
    if (this.host.over()) {
      return;
    }
    if (this.pauseOpen) {
      // The menu restarts with the new page over it, so the settings stop unheard.
      const replaced = this.stopSettings();
      this.pauseMode = "menu";
      this.pauseOverlay = { alone: replaced && this.pageAlone, open };
      this.restartPause();
      return;
    }
    this.pauseOverlay = { alone: true, open };
    this.openPause("menu");
  }

  // The walk bar's Settings button over the settings closes them, as their close control does.
  closeSettings(): void {
    const { scene } = this.scene;
    if (scene.isActive(SCENE_KEYS.settings)) {
      (scene.get(SCENE_KEYS.settings) as SettingsScene).close();
    }
  }

  // Resumes the walk from the menu or the question; the settings and Cheats close with them. Over a
  // page (Cheats, Help or the settings) the bar's Pause closes the page back to the menu, so
  // nothing resumes from under it.
  closePause(): void {
    if (!this.pauseOpen) {
      return;
    }
    const { scene } = this;
    this.stopSettings();
    scene.scene.stop(SCENE_KEYS.pause);
    this.pauseOpen = false;
    this.homeDestination = "end";
    this.hold();
    if (this.cardView !== undefined) {
      scene.scene.setVisible(true, SCENE_KEYS.card);
      scene.scene.resume(SCENE_KEYS.card);
    }
    if (scene.scene.isPaused(SCENE_KEYS.zoneCelebration)) {
      scene.scene.resume(SCENE_KEYS.zoneCelebration);
    }
  }

  // Stops or restarts the run scene's tweens and timers, ducks or restores the music, and lets
  // the screen sleep or holds it awake again, as the player's pause starts or ends.
  private hold(): void {
    const held = playerPaused(this.pause());
    if (held === this.held) {
      return;
    }
    this.held = held;
    const { scene } = this;
    soundboardOf(scene).setPaused(held);
    this.host.keepAwake(!held);
    if (held) {
      scene.tweens.pauseAll();
    } else {
      scene.tweens.resumeAll();
    }
    scene.time.paused = held;
  }

  // Stops the settings and Cheats, if they are open, without their close: nothing hears them
  // close. Returns whether the settings were open.
  private stopSettings(): boolean {
    const { scene } = this.scene;
    const shown = (key: SceneKey) => sceneShown(scene, key);
    const open = shown(SCENE_KEYS.settings);
    if (open) {
      scene.stop(SCENE_KEYS.settings);
    }
    if (shown(SCENE_KEYS.cheats)) {
      scene.stop(SCENE_KEYS.cheats);
    }
    return open;
  }

  // The menu shown afresh.
  private restartPause(): void {
    this.scene.scene.get(SCENE_KEYS.pause).scene.restart(this.pauseData());
  }

  private pauseData(): PauseSceneData {
    const destination = this.homeDestination;
    const answers = {
      onHeadHome: () => {
        this.closePause();
        this.host.headHome(destination);
      },
      onResume: () => this.closePause(),
    };
    const overlay = this.pauseOverlay;
    this.pauseOverlay = undefined;
    this.pageAlone = overlay?.alone ?? false;
    if (this.pauseMode === "homeQuestion") {
      return { ...answers, mode: "homeQuestion", note: this.host.homeNote() };
    }
    const note = this.host.pauseNote();
    const onTitle = () => this.openTitleQuestion();
    return overlay === undefined
      ? { ...answers, mode: "menu", note, onTitle }
      : { ...answers, mode: "menu", note, onTitle, overlay };
  }
}
