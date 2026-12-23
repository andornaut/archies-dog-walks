import { helpRequested, USAGE_EXIT_CODE, UsageError } from "../index.ts";
import { acceptanceArgs, USAGE } from "./args.ts";
import { acceptanceAttempt } from "./evidence.ts";
import { runBatch } from "./run.ts";

if (helpRequested(USAGE, process.argv.slice(2))) {
  process.exit(0);
}

try {
  const attempt = acceptanceAttempt(
    {
      CHECK_REVISION: process.env.CHECK_REVISION,
      CHECK_SOURCE_DIRTY: process.env.CHECK_SOURCE_DIRTY,
      CHECK_SOURCE_SHA256: process.env.CHECK_SOURCE_SHA256,
    },
    acceptanceArgs(process.argv.slice(2)),
  );
  process.exitCode = runBatch(attempt) ? 0 : 1;
} catch (error) {
  if (!(error instanceof UsageError)) {
    throw error;
  }
  console.error(error.message);
  process.exitCode = USAGE_EXIT_CODE;
}
