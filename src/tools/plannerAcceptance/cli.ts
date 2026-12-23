import { USAGE_EXIT_CODE, UsageError } from "../index.ts";
import { acceptanceAttempt } from "./evidence.ts";
import { runBatch } from "./run.ts";

const USAGE =
  "npm run planner:acceptance -- <attempt-dir> --commit <sha> --owner <role> [--diagnostics-for <role>]";

function parse(args: readonly string[]) {
  const [out, commitOption, commit, ownerOption, owner, diagnosticsOption, diagnosticsFor] = args;
  if (
    out === undefined ||
    out.startsWith("-") ||
    commitOption !== "--commit" ||
    commit === undefined ||
    ownerOption !== "--owner" ||
    owner === undefined ||
    (args.length !== 5 &&
      (args.length !== 7 ||
        diagnosticsOption !== "--diagnostics-for" ||
        diagnosticsFor === undefined))
  ) {
    throw new UsageError(USAGE);
  }
  return diagnosticsFor === undefined
    ? { commit, out, owner }
    : { commit, diagnosticsFor, out, owner };
}

try {
  const attempt = acceptanceAttempt(
    {
      CHECK_REVISION: process.env.CHECK_REVISION,
      CHECK_SOURCE_DIRTY: process.env.CHECK_SOURCE_DIRTY,
      CHECK_SOURCE_SHA256: process.env.CHECK_SOURCE_SHA256,
    },
    parse(process.argv.slice(2)),
  );
  process.exitCode = runBatch(attempt) ? 0 : 1;
} catch (error) {
  if (!(error instanceof UsageError)) {
    throw error;
  }
  console.error(error.message);
  process.exitCode = USAGE_EXIT_CODE;
}
