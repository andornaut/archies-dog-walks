export const SCENE_KEYS = {
  boot: "boot",
  card: "card",
  celebration: "celebration",
  cheats: "cheats",
  end: "end",
  help: "help",
  // The help pages' pictures: the walk, and the HUD and a card over it.
  helpCard: "helpCard",
  helpHud: "helpHud",
  helpPicture: "helpPicture",
  hud: "hud",
  menu: "menu",
  pause: "pause",
  quit: "quit",
  run: "run",
  settings: "settings",
  shop: "shop",
  start: "start",
  stats: "stats",
  update: "update",
  zoneCelebration: "zoneCelebration",
} as const;

export type SceneKey = (typeof SCENE_KEYS)[keyof typeof SCENE_KEYS];

// The tap burst layer (TapBurstScene), apart from SCENE_KEYS: no overlay opens or resumes it.
export const TAP_BURST_SCENE_KEY = "tap-burst";

// Whether the scene named key is on screen: running, or paused under an overlay.
export function sceneShown(
  scenes: { isActive(key: string): boolean; isPaused(key: string): boolean },
  key: string,
): boolean {
  return scenes.isActive(key) || scenes.isPaused(key);
}
