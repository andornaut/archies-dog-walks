// Whether the player's settings let the game make sound. No Phaser here: the soundboard in
// src/scenes/ asks on each gesture, on each return to the foreground, and when the mute or a
// volume is set, and resumes a stopped audio context only while this holds.

import type { Mix } from "./sound.ts";

// Unmuted, with a channel above zero. Pause and hiding are left out: they end with the context
// already running.
export function settingsAllowSound({ muted, volumes }: Mix): boolean {
  return !muted && (volumes.music > 0 || volumes.sfx > 0);
}
