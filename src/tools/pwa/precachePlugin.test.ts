import type { Plugin } from "vite";
import { expect, it, vi } from "vitest";

import { precachePlugin } from "./precachePlugin.ts";

const { shared } = vi.hoisted(() => ({ shared: vi.fn(() => ({ name: "shared-precache" })) }));
vi.mock("@andornaut/game-kit/build/precachePlugin", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@andornaut/game-kit/build/precachePlugin")>()),
  precachePlugin: shared,
}));

const plugins = (buildId?: string) =>
  precachePlugin({
    buildId,
    getArtFiles: () => new Map(),
    pageHtmlFile: "play/index.html",
    serviceWorkerSource: "/source/serviceWorker.ts",
  });

it.each([
  ["eligible clean source", "0123456789abcdef0123456789abcdef01234567"],
  ["ineligible local source", undefined],
] as const)("forwards %s identity unchanged to the shared precache plugin", (_source, buildId) => {
  shared.mockClear();
  expect(plugins(buildId)).toContainEqual({ name: "shared-precache" });
  expect(shared).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ buildId }));
});

it("archives the art no page or statically reached stylesheet names, and the dynamic imports", () => {
  shared.mockClear();
  const [archivedArt] = plugins() as Plugin[];
  const { groupedFirstInstall } = (shared.mock.calls[0] as unknown[])[0] as {
    groupedFirstInstall: { archiveOnly: (url: string) => boolean; deferDynamicImports: true };
  };
  const chunk = (extra: object = {}) => ({
    code: "",
    imports: [],
    isEntry: false,
    type: "chunk",
    ...extra,
  });
  const asset = (source = "") => ({ source, type: "asset" });
  const bundle = {
    "assets/art/dom/dom-chrome-a.webp": asset(),
    "assets/art/manifest-a.json": asset(),
    "assets/game-a.js": chunk(),
    "assets/play-a.js": chunk({ dynamicImports: ["assets/game-a.js"], isEntry: true }),
    "nav.css": asset("nav { background: url(/assets/art/dom/dom-chrome-a.webp); }"),
    "play/index.html": asset(
      `<link rel="stylesheet" href="/nav.css"><script type="module" src="/assets/play-a.js"></script>`,
    ),
  };
  const generate = archivedArt?.generateBundle as { handler: (...args: unknown[]) => void };
  generate.handler.call({}, {}, bundle);
  expect(groupedFirstInstall.deferDynamicImports).toBe(true);
  expect(Object.keys(bundle).filter((name) => groupedFirstInstall.archiveOnly(`/${name}`))).toEqual(
    ["assets/art/manifest-a.json"],
  );
});
