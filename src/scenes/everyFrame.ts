import { Core, type Scene } from "phaser";

// Calls step before every frame scene's game draws, until the returned stop is called.
export function everyFrame(scene: Scene): (step: () => void) => () => void {
  return (step) => {
    scene.game.events.on(Core.Events.PRE_RENDER, step);
    return () => scene.game.events.off(Core.Events.PRE_RENDER, step);
  };
}
