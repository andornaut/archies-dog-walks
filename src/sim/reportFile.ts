import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import type { Matrix } from "./matrix.ts";
import type { MatrixRow } from "./rowSummary.ts";

interface SimulationReport {
  readonly matrix: Matrix;
  readonly rows: readonly MatrixRow[];
  readonly runsPerCell: number;
  readonly seed: number;
  readonly spawnTarget: number;
}

export function writeSimulationReport(
  out: string | undefined,
  report: SimulationReport,
): { readonly failed: boolean; readonly path?: string } {
  const failed = report.rows.some((row) => row.planningFailedRuns > 0);
  if (out === undefined && !failed) {
    return { failed };
  }
  const path =
    out === undefined
      ? join(mkdtempSync(join(tmpdir(), "dog-sim-failures-")), "report.json")
      : resolve(out);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`);
  return { failed, path };
}
