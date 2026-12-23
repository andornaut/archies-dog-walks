// Dev mode: a browser tab whose address has dev=1. It needs no game data, so the crash screen
// reads it before the game loads.
import { runsInAppWindow } from "@andornaut/game-kit/runtime/web/pwa/appWindow";

// Whether a URL's search turns dev mode on: one dev parameter, with the value 1.
export function devInSearch(search: string): boolean {
  const values = new URLSearchParams(search).getAll("dev");
  return values.length === 1 && values[0] === "1";
}

// Whether this page is in dev mode. An installed app window reads nothing from its address.
export function pageDev(): boolean {
  return !runsInAppWindow(globalThis.window) && devInSearch(globalThis.location.search);
}
