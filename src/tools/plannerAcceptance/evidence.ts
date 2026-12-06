import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { UsageError } from "../index.ts";

const COMMIT = /^[0-9a-f]{40}$/u;
const DIGEST = /^[0-9a-f]{64}$/u;
const ROLE = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)?$/u;
// The container may mirror the coordinator's transaction tree under a different scratch root.
const TRANSACTION =
  /\/(var\/transactions\/archies-dog-walks\/([a-zA-Z0-9][a-zA-Z0-9_.-]*)\/[a-zA-Z0-9][a-zA-Z0-9_.-]*)$/u;

interface SourceSnapshot {
  readonly CHECK_REVISION: string | undefined;
  readonly CHECK_SOURCE_DIRTY: string | undefined;
  readonly CHECK_SOURCE_SHA256: string | undefined;
}

interface AttemptOptions {
  readonly commit: string;
  readonly diagnosticsFor?: string;
  readonly out: string;
  readonly owner: string;
}

export function acceptanceAttempt(source: SourceSnapshot, options: AttemptOptions) {
  const { commit, diagnosticsFor, owner } = options;
  const digest = source.CHECK_SOURCE_SHA256;
  if (!COMMIT.test(commit)) {
    throw new UsageError("Pass the full checked commit to --commit.");
  }
  if (
    source.CHECK_REVISION !== commit ||
    source.CHECK_SOURCE_DIRTY !== "false" ||
    digest === undefined ||
    !DIGEST.test(digest)
  ) {
    throw new UsageError("Run acceptance against a clean isolated source snapshot at --commit.");
  }
  if (!ROLE.test(owner) || (diagnosticsFor !== undefined && !ROLE.test(diagnosticsFor))) {
    throw new UsageError("Name the transaction owner and any diagnostic consumer by role.");
  }
  const out = resolve(options.out);
  const [, path, record] = TRANSACTION.exec(out) ?? [];
  if (path === undefined || record === undefined) {
    throw new UsageError(
      "Use var/transactions/archies-dog-walks/<work, original or operation ID>/<attempt>.",
    );
  }
  return {
    out,
    source: { commit, digest },
    transaction: {
      diagnosticsFor,
      owner,
      path,
      record,
      removeAfter: "shipment or closure and completion of the last consumer",
    },
  };
}

export type AcceptanceAttempt = ReturnType<typeof acceptanceAttempt>;

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function startEvidence(attempt: AcceptanceAttempt, batch: object): void {
  const { out, source, transaction } = attempt;
  if (existsSync(out) && readdirSync(out).length > 0) {
    throw new UsageError(`${out} is not empty; give each batch a new attempt directory`);
  }
  mkdirSync(out, { recursive: true });
  writeFileSync(
    join(out, "batch.json"),
    json({ ...batch, commit: source.commit, sourceArchiveSha256: source.digest, transaction }),
    { flag: "wx" },
  );
}

type RouteSeed = { readonly route: string; readonly seed: number };

export function writeFailureDiagnostics(
  { out, source, transaction }: AcceptanceAttempt,
  { route, seed }: RouteSeed,
  failure: object,
  observations: readonly object[],
  planningFailure: object | undefined,
): void {
  if (transaction.diagnosticsFor === undefined) {
    return;
  }
  writeFileSync(
    join(out, "failure.json"),
    json({ commit: source.commit, route, seed, ...failure }),
  );
  writeFileSync(join(out, `observations-${route}-${seed}.json`), JSON.stringify(observations));
  if (planningFailure !== undefined) {
    writeFileSync(join(out, "planning-failure.json"), JSON.stringify(planningFailure));
  }
}

export function writeSummary(attempt: AcceptanceAttempt, verdict: object): void {
  const { out, source, transaction } = attempt;
  const summary = {
    ...verdict,
    commit: source.commit,
    sourceArchiveSha256: source.digest,
    transaction,
  };
  writeFileSync(join(out, "summary.json"), json(summary));
  console.log(JSON.stringify(summary));
}
