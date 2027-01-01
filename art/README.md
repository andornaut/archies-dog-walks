# Art

The game's pixel art, effects and sound, drawn by script.

| Doc                                | What it holds                                                       |
| ---------------------------------- | ------------------------------------------------------------------- |
| [`controls.md`](controls.md)       | Control tokens, roles, states, input and approved exceptions        |
| [`inventory.md`](inventory.md)     | Every asset: key, type, size, tags                                  |
| [`layout.md`](layout.md)           | Coordinates, spacing, alignment, groups and layout exceptions       |
| [`style-guide.md`](style-guide.md) | The rules: layout, palette, contrast, proportions, animation, sound |

## Scope

- `art/`: the generators in `art/tools/`, the source fonts in `art/fonts/` and these docs.
- [`public/art/`](../public/art/): the exported sprites, images, fonts and sounds, and `manifest.extra.json`. Mocks for decisions are shown in the chat, not committed. `manifest.json` beside them is derived from the files and committed (`npm run art:manifest`); the game build rewrites it before packing the atlases.
- Also drawn here: the site's icons, `public/og-image.png` and the art on the home page.

## Method

The sources are the generators in `art/tools/`, TypeScript modules that Node runs directly; the exports are their outputs. They use the art-kit Node package and its `skia-canvas` peer, pinned in `package-lock.json` and installed by `npm ci`. Drawing, raster operations, sprite sheet export (`@andornaut/art-kit/build/spriteSheet`, which writes each sheet PNG and its JSON in Aseprite's json-hash format), preview composition and font mechanisms delegate to art-kit, and sox and ffmpeg render the sounds. House palettes, glyph policy, depth geometry and output paths remain local.

Builds and previews run in the check image, which Make builds on demand from [`tests/container/Dockerfile`](../tests/container/Dockerfile): Node at the version in [`.nvmrc`](../.nvmrc), `sox` and `ffmpeg` at exact versions from a pinned Debian snapshot, and the locked dependencies. The Make targets under [Rebuilding](#rebuilding) use it.

### Tools

`art/tools/<set>.ts` draws every asset except the home page's canvas grabs (see [Home page grabs](#home-page-grabs)). Run every tool from the repository root.

- Each tool with commands parses them with `pixel.ts`'s `run`: `--help` or `-h` prints the tool's usage to stdout, and an unknown command prints it to stderr and exits 2.
- Each tool's header comment names its output folders and holds its assets' sizes, tags, timings and placement coordinates.
- Shared drawing tools are in `pixel.ts` (whose build writes `shared/palette.json`), for pictures composed from exported art in `scene.ts`, and for redrawing a sprite at a depth step in `mini.ts`.
- `sounds.ts` reads each walk loop's score from `music_<art id with underscores>.ts`.

| Command                                          | Writes                                                                                                                                                                  |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node art/tools/<set>.ts build`                  | The set's exports under `public/art/`: `sprites/<key>.png` and `.json`, `images/<key>.png`, `fonts/<key>.png` and `.fnt`, `sounds/<key>.ogg` and `.m4a`                 |
| `node art/tools/<set>.ts preview OUT.png`        | For a sprite set (built on `pixel.ts`'s `main` or `preview`), one contact sheet per distinct ground colour; for other tools, the single `OUT.png` their usage describes |
| `node art/tools/contact_sheet.ts OUT.png KEY...` | A nonproduction preview of exported sprites, one sheet per zone road colour from `shared/export/game-data.json`                                                         |

- A sprite set's preview sheets are named `OUT-<hex>.png` after the ground (`OUT-8b9bb4.png` on Cabbagetown's grey), with one row per sprite and every frame in tag order. `contact_sheet.ts` names its sheets the same way; it reads `public/art/sprites/<key>.png` and `.json`, uses the `pixel.ts` preview's background, scale and gap, and sizes every cell from the largest frame.
- Build exceptions:
  - The `fonts` build also writes `.woff2` for `font-body`, `font-display` and `font-title`.
  - `appicons.ts` writes the app icons and the favicons `favicon-32.png` and `favicon-16.png` in `public/icons/`, drawn from Archie's exported portrait and his face in `dogs.ts`.
  - `share.ts` writes `public/og-image.png`.
  - `sounds.ts build` also writes the loop flags in `public/art/manifest.extra.json`.
- Preview exceptions: `hood_parks.ts preview DIR` writes `DIR/road-<hex>.png` for each zone road, `DIR/hits-<hex>.png` for the first three, `DIR/cards.png` and its sounds, and `sounds.ts preview` takes an output folder, not a PNG.
- Extra commands, described in each tool's `--help`:

  | Tool              | Commands                                                               |
  | ----------------- | ---------------------------------------------------------------------- |
  | `backdrops.ts`    | `camera`; `verges` (with `--write`, to `shared/verges.json`)           |
  | `depths.ts`       | `compare DIR`                                                          |
  | `glyphs.ts`       | `build-hud-effects`: exports only the native 24px HUD effect images    |
  | `hood_city.ts`    | `cards OUT.png`, `sounds OUT_DIR`                                      |
  | `hood_markets.ts` | `cards OUT.png`, `sounds OUT_DIR`                                      |
  | `hood_parks.ts`   | `sounds OUT_DIR`                                                       |
  | `minis.ts`        | `compare OUT.png`                                                      |
  | `pixel.ts`        | `palette` (with `--write`, to `shared/palette.json`)                   |
  | `roadside.ts`     | `table` (with `--write`, to `shared/roadside.json`)                    |
  | `screens.ts`      | `build SCREEN`: exports only that screen's PNG; `shop-preview OUT.png` |
  | `sounds.ts`       | `one KEY OUT_DIR`                                                      |
  | `ui.ts`           | `build-hud-effect-well`: exports only the native 26px HUD effect well  |

### Rebuilding

Builds read earlier exports. `node art/tools/build.ts` (also `npm run art:build --`) holds the build order (`SETS`) and the exports each set reads (`NEEDS`), and runs set builds on art-kit's build runner (`@andornaut/art-kit/build/build`), stopping at the first failure. It first fails if a module in `art/tools/` is neither a set nor listed in `NOT_SETS`, a set has no module, or `SETS` declares a set before one it needs.

| Command            | Does                                                                                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--validate`       | Compares shipped files and producer inputs against `art/build-receipt.json` without launching producers. Routine tests run it.                        |
| `--plan`           | Prints the affected sets and their conditional successors without launching producers.                                                                |
| `--regenerate`     | Rebuilds affected exports and updates the receipt. A conditional successor runs when an export it reads changes.                                      |
| `--regenerate-all` | Rebuilds everything and seeds the receipt: for a missing receipt, a reviewed change to the output contract or a changed hand-kept file.               |
| `[SET...]`         | Rebuilds every set, or the named sets and every set that reads their exports, in build order. An unknown set exits 2. It does not update the receipt. |
| `--check [SET...]` | As `[SET...]`, then fails on any file the rebuild changed, removed or added and lists the paths.                                                      |

- After a generator change, run `--plan` to preview, then `make art-regenerate`. A direct `<set>.ts build` or `build.ts [SET...]` does not update the receipt, so `--validate` fails on the changed inputs or exports until `--regenerate` runs.
- Keep exact producer output paths in `art/build-outputs.json`. Review additions and retirements together with the on-disk files. Commit the receipt with its matching inputs and exports.
- Regenerate the aggregate inventory once with `npm run art:manifest` after affected producers finish, and before committing new or renamed exports. The manifest, the data export, the depth steps, the depth preview and the art checks are described under Assets in [`src/README.md`](../src/README.md).
- A `build.ts --regenerate` run directly in a checkout and killed leaves `art/build-receipt.json.lock` and any `art/.art-output-backup-*` directory behind, and the next one fails with `Art regeneration already holds art/build-receipt.json.lock`. Recover with art-kit's [interrupted regeneration](https://github.com/andornaut/art-kit/blob/main/docs/reference/build-runner.md#interrupted-regeneration) steps.

`--check` snapshots every file under `art/`, which no set's build writes, and the paths the builds write (`public/art/`, `public/icons/`, `public/og-image.png`, `shared/palette.json`, `shared/roadside.json` and `shared/verges.json`). It needs no git, so on a clean clone or commit copy it proves the committed art reproduces.

Run the rebuilds through Make, which uses the gate's container (SoX and ffmpeg included) on a snapshot of the working tree with no network:

| Command                     | Does                                                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `make art-check`            | Runs `build.ts --check` and writes nothing to the checkout. `SETS='roads cards'` limits it to those sets and their readers. |
| `make art-regenerate`       | Runs `build.ts --regenerate`, then copies `art/build-receipt.json` and the paths the builds write into the checkout.        |
| `make art-regenerate ALL=1` | The same with `--regenerate-all`.                                                                                           |

A regeneration that fails, is interrupted or finds the source changed during the run copies nothing.

### Home page grabs

`home_grabs.ts` retakes `public/art/site/home-road.png` and `home-start.png` from the built game (its header comment names each grab's scene, seed, save and frame). No page shows them at present, so a build does not publish them; they stay committed, hand-kept files in the receipt. Retake them after any change they show:

1. Run `make build`, which writes `.cloudflare/output/v1/` into the checkout. If the checkout has no `node_modules/`, run `make exec COMMAND=true`, which copies the locked dependencies in.
2. Serve the build as `adw-preview` on the `playwright-mcp` network, the checkout mounted read-only. The name is the export's `devHarness.previewHost` (source `src/tools/previewHost.ts`), which the tool's default URL reads and the only Host the preview server accepts. The preview writes its state under `.cloudflare/state/`, so that directory is a tmpfs:

   ```sh
   mkdir -p .cloudflare/state
   docker run --detach --name adw-preview --network playwright-mcp --cpus 2 --memory 2g \
     --user "$(id -u):$(id -g)" -e HOME=/tmp --tmpfs /tmp \
     --mount type=bind,src="$PWD",dst="$PWD",readonly \
     --tmpfs "$PWD/.cloudflare/state:uid=$(id -u)" -w "$PWD" \
     "node:$(sed 's/^v//' .nvmrc)" \
     node node_modules/vite/bin/vite.js preview --host 0.0.0.0 --port 4173 --strictPort --configLoader runner
   ```

3. Run the tool in the Playwright image on the same network and mount, writing to a scratch directory:

   ```sh
   docker run --rm --network playwright-mcp --cpus 3 --memory 3g \
     --user "$(id -u):$(id -g)" -e HOME=/tmp --tmpfs /tmp \
     --mount type=bind,src="$PWD",dst="$PWD",readonly \
     --mount type=bind,src="$OUT",dst=/out -w "$PWD" \
     --entrypoint node mcr.microsoft.com/playwright/mcp:v0.0.83 art/tools/home_grabs.ts /out
   ```

4. Look at both pictures, copy them into `public/art/site/` and remove the preview with `docker rm --force adw-preview`.
5. Run `make art-regenerate ALL=1`: the grabs are hand-kept files in the receipt, and validation rejects a changed one until then.

The tool imports Playwright from the image (`PLAYWRIGHT_MODULE`), since the repository does not depend on it. It treats the preview's HTTP origin as secure, since the game needs a service worker. The road grab starts its walk as a player does: from a seeded save, with Invincible owners turned on in Menu's Cheats page and `Math.random` pinned so the walk draws the tool's seed. It fails on a grab that is not 360×560 or not opaque, and lists the colours outside the house palette (see Consistency checks).

### Rules

- A build overwrites its exports: change the tool, not the exports.
- Every Boolean that can be omitted (optional parameters, option keys, optional fields, config, CLI options, environment) defaults to false: name it for what it turns on and pass true where it is wanted.
- Game data and layout come from the game's export in `shared/export/`, never from `src/`. Only `pixel.ts` reads it: `GAME` (`game-data.json`) and `LAYOUT` (`layout.json`), typed for every field an art tool reads, and a missing field fails naming it. From them it derives the zones' road colours (`ZONE_ROAD_COLOURS`, in the order the preview grounds and `ui-zone-pips` keep), and `scene.ts` the zones and the pack's hands and collars; the other tools import `GAME`, `LAYOUT` or those. `pixel.ts` also reads the depth steps from `shared/depth-steps.json`. `screens.ts` places the Pet shop at the layout's `scenes.home.petShop` and fails if its frame or board differs from `ui-pet-shop`'s. The screen size and top-bar dimensions come from `LAYOUT.screen` and `LAYOUT.regions.topBar`. The backdrop and road generators also use exported layout fields. The retained 70×29 cash well at (5,5) and 22×22 content-role effect well are local constants in `ui.ts`, separate from runtime HUD geometry. Check affected generators for local constants when changing game layout.
- Depth variants are redrawn at each step, not downscaled (style guide, Depth scaling).

### Naming

- The kebab-case manifest key is the export's file name: `public/art/sprites/<key>.png` and `.json`, `public/art/images/<key>.png` or `public/art/fonts/<key>.png` and `.fnt` (and `.woff2`).
- A key starts with its kind's prefix, as in `inventory.md` (`dog-`, `fx-`, `ui-`); road objects, moving hazards and `logo` use a plain name.
- A depth variant appends its step (`dog-kilo@50`).
- Zone keys use the zone's art id, the neighbourhood's name in kebab case: `high-park`, `cabbagetown`, `kensington-market`, `the-beaches`, `distillery-district`, `yonge-street` (easiest to hardest).

### Consistency checks

- Every export uses only the 64-colour house palette (plus the neutral greys in disabled and locked UI and seven picker-only colours, as the style guide's palette section says), with alpha 0 or 255, at the frame size in `inventory.md`. The canvas grabs made for the home page, `public/art/site/home-road.png` and `home-start.png`, are exempt from the palette, since the game's canvas blends translucent layers and has UI colours of its own; they must still be 360×560 and opaque.
- Check proportion, outline and contrast on every zone's road colour in the script's `preview` or exported-sprite contact sheets (`node art/tools/contact_sheet.ts OUT.png KEY...`), and road objects with `npm run art:depth-preview -- <key> [zone] --out <dir> [--frames]`. An explicit output directory is required; for handoff work, use an `<attempt>/` directory in the worker worktree `.worktrees/<work-id>/` ([transaction scratch](https://github.com/andornaut/games-workspace/blob/main/docs/guides/operations.md#transaction-scratch)). By default, the only image output is `<dir>/contact-sheet.png`. Add `--frames` when review needs the full 360×520 road views cropped from screen y = 40: `<dir>/<zone-art>/dNNNN.png`.
- Run `make exec COMMAND='npm run check:art'` (the art tests, in the check container) and `npm run art:manifest -- --check` before committing.
- `npm run art:unused` lists the manifest keys that no source file, game data, shared table or page names. It matches names, not calls, so it misses a key that only an id-keyed family would build: check `fx-hit-`, `sfx-hit-` and `card-` keys against the encounters' ids and options.
