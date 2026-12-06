import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, it, vi } from "vitest";

import {
  acceptanceAttempt,
  startEvidence,
  writeFailureDiagnostics,
  writeSummary,
} from "./evidence.ts";

const COMMIT = "a".repeat(40);
const DIGEST = "b".repeat(64);
const SNAPSHOT = {
  CHECK_REVISION: COMMIT,
  CHECK_SOURCE_DIRTY: "false",
  CHECK_SOURCE_SHA256: DIGEST,
};
const OWNER = "archies-dog-walks/gameplay";
const CONSUMER = "archies-dog-walks/tech";
const TRANSACTION = "var/transactions/archies-dog-walks/adw-0072/attempt-1";

it.each([
  { ...SNAPSHOT, CHECK_REVISION: "c".repeat(40) },
  { ...SNAPSHOT, CHECK_SOURCE_DIRTY: "true" },
  { ...SNAPSHOT, CHECK_SOURCE_SHA256: undefined },
])("refuses an unverified snapshot (%j)", (snapshot) => {
  expect(() =>
    acceptanceAttempt(snapshot, { commit: COMMIT, out: TRANSACTION, owner: OWNER }),
  ).toThrow("clean isolated source snapshot");
});

it("refuses output outside a named transaction", () => {
  expect(() =>
    acceptanceAttempt(SNAPSHOT, { commit: COMMIT, out: "out/planner", owner: OWNER }),
  ).toThrow("var/transactions/archies-dog-walks/");
});

it.each([undefined, CONSUMER])(
  "retains exact raw replay input only for a named consumer (%s)",
  (consumer) => {
    const scratch = mkdtempSync(join(tmpdir(), "planner-evidence-"));
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const out = join(scratch, TRANSACTION);
      const attempt = acceptanceAttempt(SNAPSHOT, {
        commit: COMMIT,
        ...(consumer === undefined ? {} : { diagnosticsFor: consumer }),
        out,
        owner: OWNER,
      });
      const failure = { input: { seed: 7 }, kind: "search-budget" };
      const observations = [{ observation: { seed: 7 }, run: { seed: 7 } }];
      startEvidence(attempt, { allowance: 20 });
      expect(() => startEvidence(attempt, {})).toThrow("not empty");
      writeFailureDiagnostics(
        attempt,
        { route: "left", seed: 7 },
        { planningFailure: { kind: failure.kind } },
        observations,
        failure,
      );
      writeSummary(attempt, { acceptance: "FAIL", batch: { plans: 0, walks: 0 } });
      expect(readdirSync(out).sort()).toEqual(
        consumer === undefined
          ? ["batch.json", "summary.json"]
          : [
              "batch.json",
              "failure.json",
              "observations-left-7.json",
              "planning-failure.json",
              "summary.json",
            ],
      );
      if (consumer !== undefined) {
        expect(JSON.parse(readFileSync(join(out, "observations-left-7.json"), "utf8"))).toEqual(
          observations,
        );
        expect(JSON.parse(readFileSync(join(out, "planning-failure.json"), "utf8"))).toEqual(
          failure,
        );
      }
      const summary = JSON.parse(readFileSync(join(out, "summary.json"), "utf8")) as unknown;
      expect(summary).toMatchObject({
        acceptance: "FAIL",
        commit: COMMIT,
        sourceArchiveSha256: DIGEST,
        transaction: {
          ...(consumer === undefined ? {} : { diagnosticsFor: consumer }),
          owner: OWNER,
          path: TRANSACTION,
          record: "adw-0072",
          removeAfter: "shipment or closure and completion of the last consumer",
        },
      });
      expect(log).toHaveBeenCalledWith(JSON.stringify(summary));
    } finally {
      log.mockRestore();
      rmSync(scratch, { force: true, recursive: true });
    }
  },
);
