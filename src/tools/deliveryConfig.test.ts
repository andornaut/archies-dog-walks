import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

// Delivery Kit skips deployment when every changed path matches this JavaScript regular expression.
const { deploy } = JSON.parse(
  readFileSync(new URL("../../delivery-kit.json", import.meta.url), "utf8"),
) as { deploy: { skipPattern: string } };
const skips = (path: string) => new RegExp(deploy.skipPattern).test(path);

describe("the deployment skip pattern", () => {
  it.each([
    "art/fonts/tiny5/Tiny5.ttf",
    "pages/index.html",
    "public/art/manifest.json",
    "shared/palette.json",
    "src/main.ts",
    "vite.config.ts",
  ])("deploys a change to %s, which the build reads", (path) => {
    expect(skips(path)).toBe(false);
  });

  it.each(["art/README.md", "art/tools/dogs.ts", "docs/README.md"])(
    "skips a change to %s, which the build does not read",
    (path) => {
      expect(skips(path)).toBe(true);
    },
  );
});
