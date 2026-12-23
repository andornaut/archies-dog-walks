// Browser tabs offer development tools; installed app windows play as shipped.
import { runsInAppWindow } from "@andornaut/game-kit/runtime/web/pwa/appWindow";

export function browserToolsOn(): boolean {
  return !runsInAppWindow(globalThis.window);
}
