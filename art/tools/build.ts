// Rebuild the art on art-kit's build runner: run `node art/tools/<set>.ts build` for every set, in an
// order where each set runs after the sets whose exports it reads, and stop at the first failure.
//
// Builds read earlier exports from public/art/: every set that imports scene.ts reads each zone's road
// strip (roads), and the others below read the sprites, images and fonts they paste. A set with no
// entry in NEEDS reads only its own exports and shared inputs.
//
// --check snapshots every file under CHECK_PATHS (art/ and every path the builds write) before the
// rebuild and fails when the rebuild changes, removes or adds one, listing those paths. It needs no
// git. Builds are deterministic, so on a clean checkout every difference is a generator change.
// Named sets rebuild those sets and every set downstream of them.
//
// Run from the repository root in the archie-check image (SoX and ffmpeg). It spawns only node and
// reaches no network.
import {
  buildCommand,
  type BuildSet,
  type BuildSets,
  nodeBuild,
} from "@andornaut/art-kit/build/build";

import outputs from "../build-outputs.json" with { type: "json" };
import { buildInputs, SCORES, SHARED_BUILD_INPUTS } from "./buildInputs.ts";

const USAGE = `Usage:
  node art/tools/build.ts [--check] [SET...]   rebuild every set, or each SET and the sets that read
                                               its exports, in dependency order; --check then fails
                                               on any file under art/ or the paths the builds write
                                               (public/art/, public/icons/, public/og-image.png and
                                               shared/palette.json, roadside.json and verges.json)
                                               that the rebuild changed, removed or added
  node art/tools/build.ts --validate           check the committed receipt without launching builds
  node art/tools/build.ts --plan               print affected sets and conditional successors
  node art/tools/build.ts --regenerate         rebuild affected sets and update the receipt
  node art/tools/build.ts --regenerate-all     seed a receipt after a full fresh rebuild`;

// Every set with a build command, in build order: the sets that read no other set's exports
// (alphabetical), then the sets that do (alphabetical, which meets every entry in NEEDS). art-kit
// breaks ties in its build order by declaration order, so it runs the sets in this order.
const SETS = [
  "ambient",
  "animals",
  "badges",
  "debuffs",
  "dogs",
  "drops",
  "encounters",
  "feedback",
  "fonts",
  "fx",
  "glyphs",
  "hazards",
  "hits",
  "hood_people",
  "icons",
  "minis",
  "moments",
  "needs",
  "obstacles",
  "owners",
  "people",
  "pixel",
  "portraits",
  "road",
  "roads",
  "sounds",
  "ui",
  "vehicles",
  "appicons",
  "backdrops",
  "cards",
  "depths",
  "hood_city",
  "hood_markets",
  "hood_parks",
  "roadside",
  "screens",
  "share",
] as const;

type ArtSet = (typeof SETS)[number];

// The sets whose exports each set reads.
const NEEDS: Readonly<Partial<Record<ArtSet, readonly ArtSet[]>>> = {
  // Archie's portrait.
  appicons: ["portraits"],
  backdrops: ["roads"],
  // The pack, the owners' faces and the road sprites the cards pose.
  cards: ["dogs", "owners", "road", "roads"],
  // The hazards' 75 and 50 steps, which the steps between settle against.
  depths: ["hazards"],
  // The zoomies icon.
  hood_city: ["glyphs", "roads"],
  // Archie and the bill icon.
  hood_markets: ["dogs", "roads", "ui"],
  // The treat.
  hood_parks: ["road", "roads"],
  roadside: ["backdrops"],
  // Archie's portrait.
  screens: ["portraits", "roads"],
  // The backdrops, the pack, Casey, the fonts and the logo.
  share: ["backdrops", "dogs", "fonts", "road", "roads", "screens"],
};

// The modules in art/tools/ that are not sets: shared drawing code, the web font writer, previews,
// the home page's grabs (taken from the built game), scores and this file.
const NOT_SETS = [
  "build",
  "buildInputs",
  "contact_sheet",
  "home_grabs",
  "mini",
  ...SCORES,
  "scene",
  "webfont",
];

// The paths outside public/art/ that a build writes: the icons (appicons), the share image (share),
// shared/palette.json (pixel), shared/roadside.json (roadside) and shared/verges.json (backdrops).
// The rest of shared/ is the game's.
const OUTPUTS_OUTSIDE_ART = [
  "public/icons",
  "public/og-image.png",
  "shared/palette.json",
  "shared/roadside.json",
  "shared/verges.json",
];

// What --check snapshots: every path a build writes and art/, which a set's build never writes.
const CHECK_PATHS = ["art", "public/art", ...OUTPUTS_OUTSIDE_ART];

// What the receipt commands scan for shipped files.
const VALIDATION_PATHS = [
  "public/art/fonts",
  "public/art/images",
  "public/art/manifest.extra.json",
  "public/art/site",
  "public/art/sounds",
  "public/art/sprites",
  ...OUTPUTS_OUTSIDE_ART,
];

const NEEDS_OUTPUTS: Partial<Record<ArtSet, BuildSet["needsOutputs"]>> = {
  appicons: { portraits: ["public/art/images/portrait-dog-archie.png"] },
  roadside: { backdrops: ["shared/verges.json"] },
  screens: { portraits: ["public/art/images/portrait-dog-archie.png"] },
  share: {
    backdrops: ["public/art/images/backdrop-cabbagetown.png"],
    fonts: ["public/art/fonts/font-title.fnt", "public/art/fonts/font-title.png"],
    screens: ["public/art/images/logo.png"],
  },
};

const TOOLS = { directory: "art/tools" };

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const validates = ["--plan", "--validate", "--regenerate", "--regenerate-all"].includes(
    argv[0] ?? "",
  );
  const inputPaths = new Set(SHARED_BUILD_INPUTS);
  const sets: BuildSets = Object.fromEntries(
    SETS.map((set) => {
      const inputs = validates ? buildInputs(set) : [];
      inputs.forEach((path) => inputPaths.add(path));
      const needsOutputs = NEEDS_OUTPUTS[set];
      return [
        set,
        {
          build: nodeBuild(TOOLS, set),
          inputs,
          needs: NEEDS[set] ?? [],
          ...(needsOutputs === undefined ? {} : { needsOutputs }),
          outputs: outputs[set],
        },
      ];
    }),
  );
  process.exitCode = await buildCommand(
    {
      check: validates
        ? {
            paths: VALIDATION_PATHS,
            static: ["public/art/site/home-road.png", "public/art/site/home-start.png"],
          }
        : { paths: CHECK_PATHS },
      modules: { ...TOOLS, nonSets: NOT_SETS },
      sets,
      strictOrder: true,
      usage: USAGE,
      validation: {
        inputPaths: [...inputPaths],
        manifest: "art/build-receipt.json",
        sharedInputs: SHARED_BUILD_INPUTS,
      },
    },
    argv,
  );
}
