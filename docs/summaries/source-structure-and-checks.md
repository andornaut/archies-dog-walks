---
title: Source structure and checks
read-when: You add a module, a test, a tool or a dependency, or change checks, CI, delivery or docs
updated: 2027-01-01
---

## Current state

`src/` is divided into layers that import downward, each area behind one `index.ts`. Checks run through Make in a container on a snapshot of the source. Work lands on local `main`; the hourly delivery runner gates that exact commit and pushes it, and GitHub Actions deploys it once CI passes. A change only under `docs/` skips the gate and the deployment when no deployment is pending. See the [source layout](../../src/README.md#source-layout), [development](../reference/development.md) and [delivery](../reference/delivery.md) references.

## Decisions

### Source

- A shipped module imports its own group or lower rows of `BANDS` in `eslint.config.mjs`. Groups in one row do not import each other, and browser effects start at the Platform band (adw-0258, adw-0259).
- Other areas use an area's `index.ts`. Authored data files and stylesheets are the exceptions and may be imported directly (adw-0259).
- Files are grouped by capability, with tests beside them (adw-0272).
- Relative imports name the `.ts` file and the code uses only erasable TypeScript, so Node runs the tools without a build step or flags (adw-0074).
- A tool reports a malformed command line with exit status 2 (adw-0074). Only a file that does not exist counts as missing; any other read error fails the build (adw-0073).
- Split art generators keep their helpers beneath the entry point and stay under 2,000 lines (adw-0122).

### Checks

- Run checks through Make: it uses the pinned image, a non-root user and, except for `make exec`, no write access to the checkout (adw-0087). A check container is capped at 4 GiB (adw-0187).
- The image build sets an explicit open-file limit, which the install needs (adw-0111).
- Node's version comes from `.nvmrc`. The Dockerfile's base digest changes with it, and the image build fails if they disagree (adw-0097, [delivery](../reference/delivery.md)).
- `eslint.config.base.mjs`, the Markdownlint configuration and the pre-commit hook are canonical copies shared by the projects; do not edit them here (adw-0086). Local lint rules go in `eslint.config.mjs`.
- Use table-driven tests where cases differ only in input, and do not repeat coverage. Remove a low-value case rather than keep it for the count (adw-0163, adw-0268).

### CI and delivery

- A change only under `docs/` runs lint and the attribution scan. GitHub counts a skipped Test as passed, so Test runs unless the Changes job says `false`, and Changes is a required check too (adw-0161). A forced push or an unclassifiable range runs everything ([development](../reference/development.md#verification-and-ci)).
- Deployment goes through the runner only; there is no deploy script (adw-0073).
- Dependabot also watches the check image's Dockerfile (adw-0266).

### Docs

- `docs/` holds its README and the `design/`, `guides/`, `reference/`, `summaries/` and `work/` folders (adw-0289, [adw-0325](../work/adw-0325.md)). Guides state current rules, and Git keeps the history ([gameplay](../design/gameplay/README.md#docs)).
