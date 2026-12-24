# Tooling

Run lint, test and build in isolated non-root containers. Use the Node version in `.nvmrc` and the kit release artifacts pinned in `package-lock.json`. Reject verification if the source snapshot changes. Publish and deploy the exact verified revision through the existing runner. See [Development](../reference/development.md#verification-and-ci) and [Delivery](../reference/delivery.md) for pinned tools, admission, check selection and release steps.

The updater verifies each staged build in a separate cache. It offers newly staged builds during the session and applies a carried verified stage before gameplay on the next cold launch. The playable game carries no analytics, and `docs/` is never served.

Decisions and reasons: [Install, updates and loading](../summaries/install-updates-and-loading.md), [Source structure and checks](../summaries/source-structure-and-checks.md).

Reference: [Developing](../../README.md#developing), [Deploying](../../README.md#deploying), [Platform and delivery](../../src/README.md#platform-and-delivery), [Tests and simulator](../../src/README.md#tests-and-simulator), [Save data](../../src/README.md#save-data), [Dev tools](../../src/README.md#dev-tools).
