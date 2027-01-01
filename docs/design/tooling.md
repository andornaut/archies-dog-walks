# Tooling

Lint, tests and builds run in isolated non-root containers, with the Node version in `.nvmrc` and the kit releases pinned in `package-lock.json`. A check whose source changes while it runs is rejected. Only the existing delivery runner publishes: it pushes the exact commit it gated, and GitHub Actions builds and deploys that commit. [Development](../reference/development.md) lists the commands, resource admission and CI checks, and [Delivery](../reference/delivery.md) the release steps.

Decisions and reasons: [Install, updates and loading](../summaries/install-updates-and-loading.md), [Source structure and checks](../summaries/source-structure-and-checks.md).

Source guide: [Platform and delivery](../../src/README.md#platform-and-delivery), [Tests and simulator](../../src/README.md#tests-and-simulator), [Save data](../../src/README.md#save-data), [Dev tools](../../src/README.md#dev-tools).
