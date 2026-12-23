import { afterEach, describe, expect, it, vi } from "vitest";

import { browserToolsOn } from "./browserTools.ts";

function browser() {
  const mode = Object.assign(new EventTarget(), { matches: false });
  const host = Object.assign(new EventTarget(), {
    matchMedia: () => mode,
    navigator: { maxTouchPoints: 0, standalone: false, userAgent: "" },
  });
  vi.stubGlobal("document", new EventTarget());
  vi.stubGlobal("window", host);
  return { host, mode };
}

afterEach(() => vi.unstubAllGlobals());

describe("browser-only development tools", () => {
  it("rechecks eligibility when a tab becomes an app", () => {
    const { host, mode } = browser();
    expect(browserToolsOn()).toBe(true);
    mode.matches = true;
    expect(browserToolsOn()).toBe(false);
    mode.matches = false;
    host.navigator.standalone = true;
    expect(browserToolsOn()).toBe(false);
  });
});
