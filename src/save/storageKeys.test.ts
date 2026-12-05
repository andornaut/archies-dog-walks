import { readdirSync, readFileSync } from "node:fs";

import { expect, it } from "vitest";

const SRC = new URL("../", import.meta.url);

it("keeps the legacy colon out of storage keys in src/", () => {
  const files = readdirSync(SRC, { recursive: true, withFileTypes: true }).filter(
    (entry) => entry.isFile() && entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts"),
  );
  const colon = files.flatMap((entry) => {
    const path = `${entry.parentPath}/${entry.name}`;
    return [...readFileSync(path, "utf8").matchAll(/["'`]archies-dog-walks:[^"'`]*/gu)].map(
      ([found]) => `${path.slice(SRC.pathname.length)}: ${found}`,
    );
  });
  expect(files.length).toBeGreaterThan(0);
  expect(colon).toEqual([]);
});
