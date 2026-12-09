import type { Rect } from "@andornaut/game-kit/runtime/rect";

import type { FakeDocument, FakeElement } from "./fakeDom.ts";
import { keyboardOf } from "./fakeKeyboard.ts";

// The controls Tab visits from a dialog's own focus, once round, as its key handler moves focus.
// doc needs fakeKeyboard installed before the dialog binds its keys.
export function tabOrder(doc: FakeDocument, dialog: FakeElement): FakeElement[] {
  const { key } = keyboardOf(doc);
  dialog.focus();
  const visited: FakeElement[] = [];
  for (;;) {
    key(dialog, "Tab");
    const next = doc.activeElement;
    if (next === null || next === dialog || visited.includes(next)) {
      return visited;
    }
    visited.push(next);
  }
}

// The controls native Tab visits under root, where no handler moves focus: its buttons and other
// focusables in document order.
export function documentTabOrder(root: FakeElement): FakeElement[] {
  return root.all().filter((node) => node.tabIndex >= 0 && !node.hidden);
}

// A control's accessible name: its label, or its text for a kit text button.
export function controlName(node: FakeElement): string | null {
  return (
    node.getAttribute("aria-label") ?? node.querySelector(".ui-control-label")?.textContent ?? null
  );
}

// Whether rects run in reading order: each in the row of the one before and right of it, or in a
// row wholly below it.
export function inReadingOrder(rects: readonly Rect[]): boolean {
  return rects.every((rect, i) => {
    const before = rects[i - 1];
    if (before === undefined) {
      return true;
    }
    const below = rect.y >= before.y + before.height;
    const sameRow = rect.y < before.y + before.height && before.y < rect.y + rect.height;
    return below || (sameRow && rect.x >= before.x + before.width);
  });
}
