import type { Rect } from "@andornaut/game-kit/runtime/rect";
import {
  DIVIDER_CLEARANCE,
  dividerBandSize,
} from "@andornaut/game-kit/runtime/ui/controlPresentation";

import { BUTTON_SIZE } from "./buttonGeometry.ts";

// Content rules keep Archie's one-pixel stroke inside the shared divider spacing.
export const SEPARATOR = { clear: DIVIDER_CLEARANCE, height: 1 } as const;

// Settings' legacy switch layout fallback. The rendered rows place their own divider bands.
export const SEPARATOR_BAND = 2 * BUTTON_SIZE.stackGap + SEPARATOR.height;

// The separator under a box whose last row ends at bottom, across content, and the top of the
// box under it.
export function separatorBetween(
  content: Pick<Rect, "width" | "x"> & { readonly clearance?: number },
  bottom: number,
): { readonly line: Rect; readonly next: number } {
  const { height } = SEPARATOR;
  const clear = content.clearance ?? SEPARATOR.clear;
  const band = content.clearance === undefined ? dividerBandSize(height) : 2 * clear + height;
  return {
    line: { height, width: content.width, x: content.x, y: bottom + clear },
    next: bottom + band,
  };
}
