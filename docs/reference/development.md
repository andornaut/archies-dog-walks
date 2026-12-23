# Development

Command, check and source-layout reference. Paths and commands below are relative to the repository root; use the [development guide](../guides/development.md) for the walkthrough.

The project gate is `make check`. Make uses the shared launcher in `tests/container/run`, the pinned image recipe in `tests/container/Dockerfile`, and the project commands in `tests/container/check`.

| Command                                         | Does                                                                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `make art-check`                                | Rebuild the art in a snapshot and fail on any difference; `SETS='...'` limits it                                            |
| `make art-regenerate`                           | Regenerate affected art in a snapshot and copy the receipt and art outputs into the checkout; `ALL=1` regenerates every set |
| `make build`                                    | Export data, build `.cloudflare/output/v1/`, then replace the host copy                                                     |
| `make check`                                    | Run lint, test and build in isolated snapshots, without exporting generated files                                           |
| `make exec COMMAND='npm run format'`            | Run an explicit writable checkout command; its marker blocks snapshot checks until execution is closed                      |
| `make lint`                                     | TypeScript, ShellCheck, Prettier, ESLint and Markdownlint                                                                   |
| `make smoke`                                    | Run the headless boot and loading tests, the delivery gate's boot check                                                     |
| `make test`                                     | Run the game tests with two workers by default                                                                              |
| `make test ARGS='src/home/modalLayout.test.ts'` | Run a focused selection                                                                                                     |
| `make typecheck`                                | TypeScript only                                                                                                             |

The launcher admits each image build and check only while the one-minute host load is below twice the CPU count. It accounts for four CPUs and bounded memory, fingerprints the source snapshot, and rejects a result if source changes. It logs a `source-snapshot` event on stderr with the file count and timings of the snapshots taken before and after the checks. `BUILD_OUTPUTS` and `TEST_OUTPUTS` declare ignored generated paths to export; aggregate `make check` exports none. `make exec` requires `COMMAND`, an explicit command, not a source file or test selector.

| Exit status | Meaning                                                                                                   | Action                                                                                                                                                                                          |
| ----------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 75          | Resource admission refused the run because the host load is at or above the limit                         | Run the command again when the load has dropped                                                                                                                                                 |
| 125         | A writable `make exec` is active or its cleanup was not confirmed, or the source changed during the check | For a marker, confirm that `docker ps --all --filter label=project.check.run` lists no container, then remove the marker directory the message names. For a changed source, run the check again |

Native npm aliases call the project recipes directly in the current environment. This preserves use inside an existing delivery container and forwards `npm test -- <arguments>` unchanged. `npm run check` runs the whole chain (lint with TypeScript, the tests, and the build), `npm run typecheck` runs TypeScript alone, `npm run lint` runs ShellCheck 0.12.0 (on `PATH`; both check images supply it) and the three linters, and `npm run build` exports data before Vite. Make adds TypeScript to its lint category. The test category first validates the committed art receipt (`node art/tools/build.ts --validate`) and the art manifest (`npm run art:manifest -- --check`). The package has no host `prebuild` lifecycle hook. The focused `npm run test:game-kit` command starts the capped test container on the host and reuses the existing cap in Game Kit’s isolated release proof.

Development and art utilities retain their npm commands:

| Command                                                                     | Does                                                                                                                                                                                      |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run art:build`                                                         | Run the art build tool in the current environment; [Rebuilding](../../art/README.md#rebuilding) lists its options, and `make art-check` and `make art-regenerate` run it in the container |
| `npm run art:depth-preview`                                                 | Draw a road sprite contact sheet into the `--out` directory                                                                                                                               |
| `npm run art:manifest -- --check`                                           | Check the art manifest                                                                                                                                                                    |
| `npm run art:unused`                                                        | List unused art keys                                                                                                                                                                      |
| `npm run check:art`                                                         | Run the art tests                                                                                                                                                                         |
| `npm run clean`                                                             | Delete `.cloudflare/` and `.wrangler/`                                                                                                                                                    |
| `npm run dev`                                                               | Start the Vite dev server                                                                                                                                                                 |
| `npm run export:data -- --check`                                            | Check generated data exports                                                                                                                                                              |
| `npm run format`                                                            | Apply Prettier and ESLint fixes                                                                                                                                                           |
| `npm run planner:acceptance -- <attempt-dir> --commit <sha> --owner <role>` | Run the approved planner acceptance batch. See the [isolated invocation](../../src/README.md#tests-and-simulator).                                                                        |
| `npm run preview`                                                           | Build, then serve the Build Output in the Workers runtime (`vite preview`)                                                                                                                |
| `npm run simulate -- --help`                                                | Describe simulator options                                                                                                                                                                |
| `npm run test:game-kit`                                                     | Run the three Game Kit consumer suites within the container limits                                                                                                                        |

Run `npm run art:depth-preview -- <key> [zone] --out <dir> [--frames]` with a scoped output
directory. It writes `contact-sheet.png` there and
prints the sweep's distances, scales and selected art. The optional zone accepts its ID or art ID.
Use `--frames` for full 360×520 road views at `<dir>/<zone-art>/dNNNN.png` when needed for review.

Vite bundles the entry pages in `pages/` and the TypeScript they load. It copies static files from `public/` and publishes game art under content-hashed paths in `/assets/art/`. It also keeps the original URLs of art referenced by site pages and stylesheets. Game values and local tuning are documented in the [game data guide](../../src/README.md#game-data). `shared/` holds the files art's tools and the game both read. The game imports shared helpers through `@andornaut/game-kit/runtime/...`, build tooling through `@andornaut/game-kit/build/...` and test helpers through `@andornaut/game-kit/test/...`, installed from the [game-kit release](https://github.com/andornaut/game-kit/releases) pinned in `package.json`. The installed package records its source revision in `SOURCE_COMMIT`.

Art build tools are TypeScript modules in `art/tools/`, which Node runs directly on the [art-kit release](https://github.com/andornaut/art-kit/releases) pinned in `package.json`, for example
`node art/tools/glyphs.ts build`.

WORKAROUND: Parent-scoped development overrides pin [minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249) at `11.0.12`. ESLint loads its import rules and resolver through exported plugin subpaths because the full plugin imports an unused rule requiring the removed minimatch `makeRe` API ([eslint-plugin-import-x#569](https://github.com/un-ts/eslint-plugin-import-x/issues/569)). Keep cycle detection, import boundaries and explicit import extensions enabled. Remove each override when its parent range supports the patched version. Restore the full plugin import when it supports minimatch 11.

## Verification and CI

CI runs `make lint`, `make test` and `make build`, plus the AI attributions scan. For a pull request or non-forced push with a known ancestor and a nonempty diff entirely under `docs/`, Lint and the attributions scan run and Test reports as skipped. The build runs inside the Test job, so it also skips. Root and source README changes are outside `docs/`. CI runs every job for any other range or when it cannot classify the change.

## Navigation

[Documentation](../README.md) · [Delivery](delivery.md) · [Source architecture](../../src/README.md) · [Project](../../README.md)
