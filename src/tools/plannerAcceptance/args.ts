import { parseArgs } from "node:util";

import { UsageError } from "../index.ts";

export const USAGE =
  "npm run planner:acceptance -- <attempt-dir> --commit <sha> --owner <role> [--diagnostics-for <role>]";

// The batch's options from its arguments, with the flags in any order around the one attempt
// directory. Anything missing, repeated in place of it or unrecognised is a usage error.
export function acceptanceArgs(args: readonly string[]) {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      args: [...args],
      options: {
        commit: { type: "string" },
        "diagnostics-for": { type: "string" },
        owner: { type: "string" },
      },
    });
  } catch {
    throw new UsageError(USAGE);
  }
  const {
    positionals: [out, ...extra],
    values: { commit, "diagnostics-for": diagnosticsFor, owner },
  } = parsed;
  if (out === undefined || extra.length > 0 || commit === undefined || owner === undefined) {
    throw new UsageError(USAGE);
  }
  return diagnosticsFor === undefined
    ? { commit, out, owner }
    : { commit, diagnosticsFor, out, owner };
}
