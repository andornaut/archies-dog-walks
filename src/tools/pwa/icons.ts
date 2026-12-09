// The game's icons, which a build names by their content (the kit's hashedIconsPlugin), so a
// redrawn icon reaches an installed app: the web app manifest's, and the favicons and
// apple-touch-icon the pages under pages/ link. The plugin fails the build for one they name that
// this leaves out.
export const HASHED_ICONS: readonly string[] = [
  "/icons/apple-touch-icon.png",
  "/icons/favicon-16.png",
  "/icons/favicon-32.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
];
