import { EventEmitter } from "node:events";

import { sceneStub } from "@andornaut/game-kit/test/phaser/sceneStub";
import type { Game, Scene } from "phaser";
import { describe, expect, it, vi } from "vitest";

import { SCREEN_LAYOUT } from "../layout/screen.ts";
import { addRampDim } from "./rampDim.ts";
import { followWorldCameras } from "./worldCamera.ts";

vi.mock("phaser", async () => ({
  Core: { Events: { PRE_RENDER: "prerender" } },
  Scale: { Events: { RESIZE: "resize" } },
  Scenes: (await import("@andornaut/game-kit/test/phaser/loaderStub")).PHASER_EVENTS.Scenes,
}));

class Graphic {
  active = true;
  visible = true;
  colour = 0;
  alpha = 1;
  readonly fills: { x: number; y: number; width: number; height: number }[] = [];
  readonly events = new Map<string, () => void>();
  clear() {
    this.fills.length = 0;
    return this;
  }
  fillStyle(colour: number, alpha: number) {
    this.colour = colour;
    this.alpha = alpha;
    return this;
  }
  fillRect(x: number, y: number, width: number, height: number) {
    this.fills.push({ height, width, x, y });
    return this;
  }
  once(event: string, listener: () => void) {
    this.events.set(event, listener);
    return this;
  }
  off(event: string) {
    this.events.delete(event);
    return this;
  }
  destroy() {
    this.active = false;
    this.events.get("destroy")?.();
  }
}
function fixture() {
  const graphics: Graphic[] = [];
  const camera = {
    height: 560,
    originX: 0,
    originY: 0,
    scrollX: 0,
    scrollY: 0,
    setOrigin(x: number, y: number) {
      Object.assign(this, { originX: x, originY: y });
      return this;
    },
    setViewport(x: number, y: number, width: number, height: number) {
      Object.assign(this, { height, width, x, y });
      return this;
    },
    setZoom(zoom: number) {
      this.zoom = zoom;
      return this;
    },
    visible: true,
    width: 360,
    x: 0,
    y: 0,
    zoom: 1,
  };
  let shown = true;
  const stub = sceneStub(vi.fn, {
    add: {
      graphics: () => {
        const graphic = new Graphic();
        graphics.push(graphic);
        return graphic;
      },
    },
    cameras: { cameras: [camera], main: camera },
    scene: { key: "settings" },
    sys: { isVisible: () => shown },
  });
  Object.assign(stub.game, { scene: { scenes: [stub] } });
  return {
    camera,
    graphics,
    scene: stub as unknown as Scene,
    shown: (value: boolean) => {
      shown = value;
    },
  };
}
describe("neutral canvas underlay", () => {
  it("shades the whole game frame with one black fill at existing strength", () => {
    const f = fixture(),
      drawn = vi.fn();
    const objects = addRampDim(f.scene, drawn);
    expect(objects).toEqual(f.graphics);
    expect(f.graphics[0]).toMatchObject({
      alpha: 0.72,
      colour: 0,
      fills: [SCREEN_LAYOUT.screen],
    });
    expect(f.camera.visible).toBe(true);
    expect(f.scene.add.image).not.toHaveBeenCalled();
    f.scene.game.events.emit("prerender");
    expect(drawn).toHaveBeenCalledOnce();
    f.scene.game.events.emit("prerender");
    expect(drawn).toHaveBeenCalledOnce();
  });

  it("fits initial and repeated modal cameras before placing the logical shade", () => {
    const f = fixture(),
      scale = Object.assign(new EventEmitter(), {
        gameSize: { height: 1120, width: 720 },
        zoom: 0.5,
      });
    Object.assign(f.scene, { scale });
    const game = { events: new EventEmitter(), scale, scene: { scenes: [] } };
    const stop = followWorldCameras(game as unknown as Game);
    try {
      for (let index = 0; index < 2; index++) {
        Object.assign(f.camera, { height: 1120, originX: 0.5, originY: 0.5, width: 720, zoom: 1 });
        addRampDim(f.scene);
        expect(f.camera).toMatchObject({ originX: 0, originY: 0, zoom: 2 });
        expect(f.graphics[index]!.fills).toEqual([SCREEN_LAYOUT.screen]);
      }
    } finally {
      stop();
    }
  });
});
