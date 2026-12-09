// The build's update groups, by URL: each listed file's group, named for what it holds so that
// an unchanged group keeps its archive across releases and an installed game reuses it. Files
// that change together share a group; Phaser, each atlas and each music track change apart from
// the game code. The kit splits each group's sound alternatives into one group per format. A
// listed file no rule names fails the build, so a new kind of file gets a group on purpose.
const GROUPS: readonly (readonly [RegExp, string])[] = [
  [/^\/(?:play\/|manifest\.webmanifest|controls\.css|tokens\.css)$/, "page"],
  [/^\/assets\/icons\/[^/]+\.png$/, "icons"],
  [/^\/assets\/phaser-[^/]+\.js$/, "phaser"],
  [/^\/assets\/[^/]+\.(?:css|js)$/, "code"],
  [/^\/assets\/[^/]+\.(?:ttf|woff2)$/, "page-fonts"],
  [/^\/assets\/art\/manifest-[^/]+\.json$/, "art-manifest"],
  [/^\/assets\/art\/atlas\/([a-z]+)-\d+-[^/]+\.webp$/, "atlas-$1"],
  [/^\/assets\/art\/dom\/[^/]+\.(?:json|webp)$/, "dom-sheets"],
  [/^\/assets\/art\/fonts\/[^/]+\.(?:fnt|woff2)$/, "art-fonts"],
  [/^\/assets\/art\/sounds\/sfx-[^/]+\.(?:m4a|ogg)$/, "sound-effects"],
  [/^\/assets\/art\/sounds\/(music-[a-z-]+)-[\w-]{8}\.(?:m4a|ogg)$/, "$1"],
];

export function updateGroup(url: string): string {
  for (const [pattern, name] of GROUPS) {
    const match = pattern.exec(url);
    if (match !== null) {
      return match[0].replace(pattern, name);
    }
  }
  throw new Error(`no update group for ${url}`);
}
