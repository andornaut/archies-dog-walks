import { afterEach, expect, it, vi } from "vitest";

import { devInSearch, pageDev } from "./devMode.ts";

afterEach(() => vi.unstubAllGlobals());

it.each([
  ["?dev=1", true],
  ["?lang=fr&dev=1", true],
  ["", false],
  ["?dev=0", false],
  ["?dev=true", false],
  ["?dev", false],
  ["?dev=1&dev=1", false],
  ["?dev=0&dev=1", false],
  ["?DEV=1", false],
])("reads %j as dev mode %s", (search, dev) => {
  expect(devInSearch(search)).toBe(dev);
});

it("is on in a browser tab and off once the tab becomes an app window", () => {
  const mode = { matches: false };
  vi.stubGlobal("window", { matchMedia: () => mode, navigator: {} });
  vi.stubGlobal("location", { search: "?dev=1" });
  expect(pageDev()).toBe(true);
  mode.matches = true;
  expect(pageDev()).toBe(false);
});
