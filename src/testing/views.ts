import { SCREEN_CONFIG } from "../data/screen.ts";

// The two views layout fixtures use: the plain base view, and the reference notched phone (402x874
// CSS at DPR 3) in the game's portrait orientation with its own safe-area insets. A smaller screen
// at the base aspect is the base layout scaled, and insets belong only to a real device.

// Safe-area insets in CSS px, as env(safe-area-inset-*) reports them for the device's orientation.
export interface Insets {
  readonly bottom: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
}

export interface View {
  readonly dpr: number;
  readonly insets: Insets;
  readonly viewport: { readonly height: number; readonly width: number };
}

export const NO_INSETS: Insets = { bottom: 0, left: 0, right: 0, top: 0 };

export const BASE_VIEW: View = {
  dpr: 1,
  insets: NO_INSETS,
  viewport: { height: SCREEN_CONFIG.height, width: SCREEN_CONFIG.width },
};

// Portrait: the Dynamic Island's status bar above and the home indicator below.
export const REFERENCE_PHONE: View = {
  dpr: 3,
  insets: { bottom: 34, left: 0, right: 0, top: 62 },
  viewport: { height: 874, width: 402 },
};

// The same phone held in landscape, where the island takes a side and the home indicator the
// bottom. Archie turns its page frame onto its side there.
export const REFERENCE_PHONE_LANDSCAPE: View = {
  dpr: 3,
  insets: { bottom: 21, left: 62, right: 62, top: 0 },
  viewport: { height: 402, width: 874 },
};
