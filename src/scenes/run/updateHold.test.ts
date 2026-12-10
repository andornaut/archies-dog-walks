import { expect, it, vi } from "vitest";

import { UpdateHold } from "./updateHold.ts";

it.each([
  { closed: true, name: "opens and later closes", opens: true },
  { closed: false, name: "keeps", opens: false },
])("$name a pause menu as the walk's hold finds it", ({ closed: startsClosed, opens }) => {
  let closed = startsClosed;
  const open = vi.fn(() => {
    closed = false;
  });
  const close = vi.fn(() => {
    closed = true;
  });
  const created = new UpdateHold({ close, isClosed: () => closed, open }).hold();
  expect(created.opened).toBe(opens);
  expect(closed).toBe(false);
  created.release();
  expect(open).toHaveBeenCalledTimes(opens ? 1 : 0);
  expect(close).toHaveBeenCalledTimes(opens ? 1 : 0);
  expect(closed).toBe(opens);
});

it("closes nothing when the pause request does not open a menu", () => {
  const close = vi.fn();
  const open = vi.fn();
  const waiting = new UpdateHold({ close, isClosed: () => true, open }).hold();
  expect(open).toHaveBeenCalledOnce();
  expect(waiting.opened).toBe(false);
  waiting.release();
  expect(close).not.toHaveBeenCalled();
});
