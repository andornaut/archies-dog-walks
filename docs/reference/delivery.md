# Delivery

A scheduled runner gates local `main` and pushes it, then GitHub Actions checks, builds and deploys the pushed commit to Cloudflare. This is the only publication path. Paths and commands below are relative to the repository root.

## Runner

The [Delivery Kit](https://github.com/andornaut/delivery-kit) release pinned at the Games Workspace root runs the deliveries and keeps its state in that root's `.delivery-kit/` directory. [`delivery-kit.json`](../../delivery-kit.json) [configures](https://github.com/andornaut/delivery-kit/blob/main/docs/reference/configuration.md) this project, which is the Coordination Kit project whose path holds that file. A change to the file takes effect once the coordinator [replaces the runner](https://github.com/andornaut/delivery-kit/blob/main/docs/guides/operations.md#replace-the-runner).

Game Coordinator owns the runner, its state and authorized ad hoc requests. Scheduled deliveries start at minute 10 of every hour (`cron`).

## Steps

1. **Capture:** the runner takes the head of local `main` when it has commits that are not pushed.
2. **Gate:** it runs the `gate` commands on the host in a detached worktree of the exact commit: `make typecheck`, then `make smoke`, the headless boot and loading tests, which also validate the shipped art and the art manifest. Each runs in the check container after [resource admission](development.md), with at most four CPUs, 4 GiB and two test workers.
3. **Push:** it pushes the exact commit as a fast-forward, with an admission tag when the commit needs a deployment.
4. **CI:** every other push workflow run on the commit (AI attributions and Test) must pass; skipped jobs pass. Hosted Lint and Test run the full checks.
5. **Build and deployment:** the Delivery Kit workflow that `.github/workflows/delivery-artifact.yml` pins builds the admitted commit with `make build`. Once CI passes, it deploys the Cloudflare Build Output in `.cloudflare/output/v1/` through `cf`.

`cloudflare.config.ts` pins the target account, Worker and custom domains. The [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/workers/services/view/archies-dog-walks) shows the deployed Worker.

### Skipped steps

- A nonempty range entirely under `docs/` skips the local gate and the deployment when no deployment is pending. CI still runs its [docs-only checks](development.md#verification-and-ci).
- A push whose every changed path matches `deploy.skipPattern` skips the deployment. The pattern covers Markdown and `art/`, except `art/fonts/`, which holds the crash screen font that the build reads. Changes to the shipped art in `public/art/` still deploy.

### Failures

| Failure                                       | What happens                                                                                                                                                                                   |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A gate command fails                          | The runner records the commit and does not gate it again on schedule. Commit a fix on `main`.                                                                                                  |
| Resource admission refuses a gate command     | This counts as a failed gate. Once the load drops, the coordinator retries the same commit with `delivery-kit delivery ship PROJECT`.                                                          |
| The gate cannot start or its worktree changes | The next scheduled delivery retries the same commit.                                                                                                                                           |
| CI fails                                      | The commit is not deployed. Fix it with a new commit.                                                                                                                                          |
| The deployment fails                          | The deployment stays pending. Rerunning only the deploy job in GitHub Actions uses the retained build until that artifact expires; a later delivered commit can also supersede the deployment. |

## Check image

Checks and art builds use one image, which Make builds on demand from `tests/container/Dockerfile`. It holds:

- Node at the version in `.nvmrc`, from a base image pinned by digest. Update `.nvmrc` and the digest together; the image build fails when they disagree.
- ShellCheck 0.12.0.
- SoX and ffmpeg at exact versions from a pinned Debian snapshot, so that the sound builds reproduce byte for byte.
- The locked dependencies at `/opt/check/node_modules`, and the non-root user 19001.

Its tag is `local-check:<hash>`. The hash comes from the path of the repository's shared Git directory, so every worktree uses the same tag.

The check container sets `WORKERS_CI_COMMIT_SHA` for the build label, and `GAME_KIT_SOURCE_REVISION` and `GAME_KIT_SOURCE_CLEAN` from its source snapshot, so a build of a clean commit carries that commit as its `buildId`.

## Served files

Cloudflare serves the files in `.cloudflare/output/v1/workers/default/assets/` unchanged.

| File                                 | Contents                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `/.game-kit/build.json`              | The pointer to the deployed build and its archives, served with `Cache-Control: no-store` through `_headers` |
| `/.game-kit/group-<sha256>.bin`      | The game's files, in gzip-compressed group archives                                                          |
| `/.game-kit/manifest-<version>.json` | The build's manifest, with the SHA-256 and size of each file                                                 |

The Worker (`src/pwa/originWorker.ts`) answers only requests that no file matches. It serves the game files kept only in the archives at their own URLs.

The game's page installs the complete build from its archives before a first play. It stages each new version in the background, fetching only the archives that changed. It checks each archive against the pointer and its files against the manifest, and offers a version only once every file is stored.

Keep Cloudflare features that rewrite responses off for the domain. A rewritten archive, pointer or manifest can fail every install. A rewritten page (HTML injection, analytics beacons, email obfuscation) does not, because the install reads the page from its archive, but it changes the page served before the install.

## Navigation

[Documentation](../README.md) · [Development](../guides/development.md) · [Work items](../work/README.md) · [Project](../../README.md)
