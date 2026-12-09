import { staticBundleDependencies } from "@andornaut/game-kit/build/precacheList";
import {
  bundleRoots,
  precachePlugin as kitPrecachePlugin,
} from "@andornaut/game-kit/build/precachePlugin";
import type { Plugin } from "vite";

import type { ArtFileMap } from "../../assets/index.ts";
import { CACHE_POLICY } from "../../pwa/cachePolicy.ts";
import { updateGroup } from "./assetGroups.ts";
import { artHashedFiles, bootFiles } from "./precacheArt.ts";

interface PrecachePluginOptions {
  readonly buildId?: string | undefined;
  // The game's art files, as atlasPlugin hashed them for this build.
  getArtFiles: () => ArtFileMap;
  // The game page's file name in the build output, which is its path under Vite's root, e.g.
  // "play/index.html".
  pageHtmlFile: string;
  // The service worker's entry module (serviceWorker.ts), as an absolute path.
  serviceWorkerSource: string;
}

// The kit's precache plugin with the game's cache policy, its hashed art and its update groups:
// builds the router /sw.js and writes the build's manifest (/.game-kit/manifest-<version>.json,
// every file the complete build needs offline), its pointer (/.game-kit/build.json) and one
// static archive per group and sound format, which both a first install and an update download.
// The files only the installed game requests ship only inside the archives: every file the site
// reaches only through a dynamic import (the game, which loads after the install), and the art
// under /assets/art/ that no page or statically reached stylesheet names. The game's Worker
// (src/pwa/originWorker.ts) serves them at their URLs to a visitor who has not installed. The
// first plugin reads the final bundle just before the kit's, which then prunes it.
export function precachePlugin({
  buildId,
  getArtFiles,
  pageHtmlFile,
  serviceWorkerSource,
}: PrecachePluginOptions): Plugin[] {
  let archivedArt: ReadonlySet<string> | undefined;
  return [
    {
      apply: "build",
      enforce: "post",
      generateBundle: {
        handler(_options, output) {
          const bundle = output as Parameters<typeof bundleRoots>[0];
          const direct = new Set(staticBundleDependencies(bundle, bundleRoots(bundle)));
          archivedArt = new Set(
            Object.keys(bundle)
              .filter((fileName) => fileName.startsWith("assets/art/") && !direct.has(fileName))
              .map((fileName) => `/${fileName}`),
          );
        },
        order: "post",
      },
      name: "archies-dog-walks-archived-art",
    },
    kitPrecachePlugin({
      boot: bootFiles,
      buildId,
      groupedFirstInstall: {
        archiveOnly: (url) => {
          if (archivedArt === undefined) {
            throw new Error("precache: the archived art is not known yet");
          }
          return archivedArt.has(url);
        },
        deferDynamicImports: true,
      },
      hashedFiles: artHashedFiles(getArtFiles),
      pageHtmlFile,
      policy: CACHE_POLICY,
      serviceWorkerSource,
      updateGroup,
    }),
  ];
}
