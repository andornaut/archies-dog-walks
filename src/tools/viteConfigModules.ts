// What vite.config.ts's plugins take from the repository's code, in one module so the kit's
// gameViteConfig loads it through a single Vite module runner, which resolves @andornaut/game-kit
// as the app does.
export { gameData } from "../data/index.ts";
export { atlasPlugin } from "./atlasPlugin.ts";
export { crashArtPlugin } from "./crashArtPlugin.ts";
export { crashFontPlugin } from "./crashFontPlugin.ts";
export { CRASH_FONT_TEXT } from "./crashFontText.ts";
export { generatedFilesPlugin } from "./generatedFilesPlugin.ts";
export { inlineStyleCheckPlugin } from "./headers/inlineStyleCheckPlugin.ts";
export { securityHeadersPlugin } from "./headers/securityHeadersPlugin.ts";
export { originWorkerPlugin } from "./originWorkerPlugin.ts";
export { PHASER_BUILD } from "./phaserBuild.ts";
export { HASHED_ICONS } from "./pwa/icons.ts";
export { precachePlugin } from "./pwa/precachePlugin.ts";
export { siteArtSourcePlugin } from "./siteArt.ts";
export { generatedStylesheetModulePlugin } from "@andornaut/game-kit/build/generatedStylesheetPlugin";
export { hashedIconsPlugin } from "@andornaut/game-kit/build/hashedIconsPlugin";
export { phaserBuildPlugin } from "@andornaut/game-kit/build/phaserBuildPlugin";
export { rootRelativeUrls } from "@andornaut/game-kit/build/precacheList";
export { publicFilesPlugin } from "@andornaut/game-kit/build/publicFilesPlugin";
export { webManifestPlugin } from "@andornaut/game-kit/build/webManifestPlugin";
