import { expect, it } from "vitest";

import { SEPARATOR, separatorBetween } from "./separator.ts";

it("retains the standard separator band and centres a compact override in its own gap", () => {
  const standard = separatorBetween({ width: 330, x: 8 }, 100);
  expect(standard.line.y - 100).toBe(SEPARATOR.clear);
  expect(standard.next - standard.line.y - standard.line.height).toBe(SEPARATOR.clear);
  const compact = separatorBetween({ clearance: 4, width: 330, x: 8 }, 100);
  expect(compact.line).toEqual({ height: 1, width: 330, x: 8, y: 104 });
  expect(compact.next).toBe(109);
});
