import { EventEmitter } from "node:events";

import type { Scene } from "phaser";
import { expect, it, vi } from "vitest";

import { listenPagePresses } from "./pagePresses.ts";

it("allows primary page presses and cancels rather than activating on a final secondary release", () => {
  const bare = {};
  let turn: string | null = null;
  const doc = Object.assign(new EventTarget(), {
    body: bare,
    documentElement: { getAttribute: (name: string) => (name === "data-frame-turn" ? turn : null) },
  });
  const scene = {
    events: new EventEmitter(),
    game: {
      canvas: {
        getBoundingClientRect: () => ({ height: 560, width: 360, x: 0, y: 0 }),
        parentElement: null,
      },
    },
    input: { enabled: true },
    scale: { gameSize: { height: 560, width: 360 } },
    sys: { isActive: () => true },
  } as unknown as Scene;
  const handlers = { cancel: vi.fn(), down: vi.fn(), move: vi.fn(), up: vi.fn() };
  const send = (type: string, button: number, buttons: number) => {
    const event = Object.assign(new Event(type), {
      button,
      buttons,
      clientX: 6,
      clientY: 8,
      pointerId: 1,
      pointerType: "mouse",
    });
    Object.defineProperty(event, "target", { value: bare });
    doc.dispatchEvent(event);
  };
  vi.stubGlobal("document", doc);
  try {
    listenPagePresses(scene, handlers);
    send("pointerdown", 2, 2);
    send("pointerup", 2, 0);
    expect(handlers.down).not.toHaveBeenCalled();
    expect(handlers.up).not.toHaveBeenCalled();

    send("pointerdown", 0, 1);
    send("pointermove", -1, 1);
    send("pointerup", 0, 0);
    expect(handlers.down).toHaveBeenCalledOnce();
    expect(handlers.move).toHaveBeenCalledOnce();
    expect(handlers.up).toHaveBeenCalledOnce();

    send("pointerdown", 0, 1);
    send("pointermove", 0, 2);
    send("pointerup", 2, 0);
    expect(handlers.move).toHaveBeenCalledOnce();
    expect(handlers.up).toHaveBeenCalledOnce();
    expect(handlers.cancel).toHaveBeenCalledOnce();

    send("pointerdown", 0, 1);
    send("pointercancel", -1, 0);
    expect(handlers.cancel).toHaveBeenCalledTimes(2);

    for (const [frameTurn, point] of [
      ["-90", { x: (552 * 360) / 560, y: (6 * 560) / 360 }],
      ["90", { x: (8 * 360) / 560, y: (354 * 560) / 360 }],
    ] as const) {
      turn = frameTurn;
      send("pointerdown", 0, 1);
      send("pointerup", 0, 0);
      expect(handlers.down).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining(point),
      );
    }
  } finally {
    scene.events.emit("shutdown");
    vi.unstubAllGlobals();
  }
});
