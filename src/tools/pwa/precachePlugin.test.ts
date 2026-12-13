import type { PrecachePluginOptions } from "@andornaut/game-kit/build/precachePlugin";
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
  expect(plugins(buildId)).toEqual({ name: "shared-precache" });
  expect(shared).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ buildId }));
});

it("archives emitted art outside the static closure and retains dynamic import deferral", () => {
  shared.mockClear();
  plugins();
  const { groupedFirstInstall, updateGroup } = (
    shared.mock.calls[0] as unknown[]
  )[0] as PrecachePluginOptions;
  const classification = {
    isEmittedOutsideStaticClosure: (url: string) =>
      url === "/assets/art/manifest-a.json" || url === "/assets/game-a.js",
  };
  expect(groupedFirstInstall?.deferDynamicImports).toBe(true);
  expect(groupedFirstInstall?.archiveOnly?.(classification, "/assets/art/manifest-a.json")).toBe(
    true,
  );
  expect(groupedFirstInstall?.archiveOnly?.(classification, "/assets/art/dom/direct.webp")).toBe(
    false,
  );
  expect(groupedFirstInstall?.archiveOnly?.(classification, "/assets/game-a.js")).toBe(false);
  expect(updateGroup?.({ isDynamicOnly: () => false }, "/assets/art/manifest-a.json")).toBe(
    "art-manifest",
  );
});
