// Browser storage and device preferences for the page.
import type { EarnedStore } from "@andornaut/game-kit/runtime/achievements";
import type { SaveStore } from "@andornaut/game-kit/runtime/save/saveStore";
import { localSaveStorage } from "@andornaut/game-kit/runtime/web/save/dom/localSaveStorage";
import { pageLocalStore } from "@andornaut/game-kit/runtime/web/save/dom/pageLocalStore";
import { prefersReducedMotion } from "@andornaut/game-kit/runtime/web/ui/dom/reducedMotion";

import type { AchievementId } from "../../data/ids.ts";
import type { GameData } from "../../data/index.ts";
import {
  DeviceSettings,
  gameEarnedStore,
  gameSaveStore,
  type SaveContext,
  type SaveDocument,
} from "../index.ts";

let pageSettings: DeviceSettings | undefined;

// Device preferences are available before a progress save or renderer has opened: the page's
// localStorage, and the device's reduced-motion preference as reduced motion's default.
export function pageDeviceSettings(): DeviceSettings {
  pageSettings ??= new DeviceSettings(pageLocalStore(globalThis), prefersReducedMotion(globalThis));
  return pageSettings;
}

// The page's save store, on localStorage.
export function pageSaveStore(context: SaveContext): SaveStore<SaveDocument> {
  return gameSaveStore(context, localSaveStorage());
}

// The page's earned badges, on localStorage.
export function pageEarnedStore(data: Pick<GameData, "achievements">): EarnedStore<AchievementId> {
  return gameEarnedStore(data, localSaveStorage());
}
