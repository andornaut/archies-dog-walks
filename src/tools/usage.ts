// A caller mistake a CLI reports as a message, not a stack trace.
export class UsageError extends Error {}

// The exit code for a usage error, as command-line tools conventionally use.
export const USAGE_EXIT_CODE = 2;

// Whether args ask for help with --help or -h. When they do, prints usage to stdout, and the
// caller exits 0 without doing its work.
export function helpRequested(usage: string, args: readonly string[]): boolean {
  if (!args.includes("--help") && !args.includes("-h")) {
    return false;
  }
  process.stdout.write(`${usage}\n`);
  return true;
}
