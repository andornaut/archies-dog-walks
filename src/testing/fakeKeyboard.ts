import { type Mock, vi } from "vitest";

import { bindGameForegroundInput } from "../ui/dom/actionBinding.ts";
import type { FakeDocument, FakeElement } from "./fakeDom.ts";

export interface FakeKeyEvent {
  readonly code: string;
  defaultPrevented: boolean;
  readonly key: string;
  readonly preventDefault: Mock<() => void>;
  readonly repeat: boolean;
  readonly shiftKey: boolean;
  readonly stopImmediatePropagation: Mock<() => void>;
  readonly stopPropagation: Mock<() => void>;
  readonly target: FakeElement;
  readonly type: string;
}

export interface FakeKeyboard {
  // Sends a key as the browser does: the router's window capture first, then, unless a listener
  // stopped it, the target and its ancestors up to the document. dialog also hears it when the
  // target is outside it. The target defaults to the focused element, else dialog.
  key(
    dialog: FakeElement,
    code: string,
    extra?: {
      readonly repeat?: boolean;
      readonly shiftKey?: boolean;
      readonly target?: FakeElement;
    },
    type?: string,
  ): FakeKeyEvent;
  stop(): void;
}

// The key value a US layout types for code.
function keyFor(code: string): string {
  if (code.startsWith("Key")) {
    return code.slice(3).toLowerCase();
  }
  if (code.startsWith("Digit")) {
    return code.slice(5);
  }
  return code === "Space" ? " " : code;
}

const keyboards = new WeakMap<FakeDocument, FakeKeyboard>();

// Installs the game's foreground router on doc, as main does before any view binds its keys.
export function fakeKeyboard(doc: FakeDocument): FakeKeyboard {
  Object.assign(doc.defaultView, {
    clearTimeout: globalThis.clearTimeout,
    setTimeout: globalThis.setTimeout,
  });
  const stopRouter = bindGameForegroundInput(doc as unknown as Document);
  const keyboard: FakeKeyboard = {
    key(dialog, code, extra = {}, type = "keydown") {
      const { target = doc.activeElement ?? dialog, ...flags } = extra;
      const event: FakeKeyEvent = {
        code,
        defaultPrevented: false,
        key: keyFor(code),
        preventDefault: vi.fn(() => {
          event.defaultPrevented = true;
        }),
        repeat: false,
        shiftKey: false,
        stopImmediatePropagation: vi.fn(),
        stopPropagation: vi.fn(),
        target,
        type,
        ...flags,
      };
      const stopped = () =>
        event.stopImmediatePropagation.mock.calls.length > 0 ||
        event.stopPropagation.mock.calls.length > 0;
      const path: { fire(type: string, event: object): void }[] = [];
      for (let node: FakeElement | null = target; node !== null; node = node.parentElement) {
        path.push(node);
      }
      if (!path.includes(dialog)) {
        path.splice(1, 0, dialog);
      }
      if (target.isConnected) {
        path.push(doc);
      }
      Object.assign(event, { composedPath: () => path, timeStamp: 0 });
      doc.defaultView.fire(type, event);
      for (const node of path) {
        if (stopped()) {
          break;
        }
        node.fire(type, event);
      }
      return event;
    },
    stop: () => {
      keyboards.delete(doc);
      stopRouter();
    },
  };
  keyboards.set(doc, keyboard);
  return keyboard;
}

// The keyboard fakeKeyboard installed on doc.
export function keyboardOf(doc: FakeDocument): FakeKeyboard {
  const keyboard = keyboards.get(doc);
  if (keyboard === undefined) {
    throw new Error("Install fakeKeyboard on the document before mounting its views");
  }
  return keyboard;
}
