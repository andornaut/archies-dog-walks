import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { limitConcurrency } from "@andornaut/game-kit/build/mapBounded";

import { helpRequested, USAGE_EXIT_CODE } from "./usage.ts";

// The art directory's files, by paths relative to it.
export interface ArtFiles {
  // The names of the files directly in a folder; none for a missing folder.
  list(dir: string): Promise<string[]>;
  read(path: string): Promise<Uint8Array>;
}

// The most files a build-time reader holds open at once, well under common soft limits on open
// files (256 on some hosts), since its callers read every art file in parallel.
export const OPEN_FILE_LIMIT = 32;

// The generated files are committed, so they are written in one stable form: two-space
// indents and a final newline, as art's tools write JSON.
export function jsonText(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

// The text at path; null when it does not exist.
async function readText(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (isMissing(error)) {
      return null;
    }
    throw error;
  }
}

// Writes text to path unless it already holds it, so an unchanged file keeps its timestamp
// and a dev server watching it sees no change. Returns whether it wrote.
export async function writeIfChanged(path: string, text: string): Promise<boolean> {
  if ((await readText(path)) === text) {
    return false;
  }
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
  return true;
}

// The names of the files directly in dir, sorted; none when dir does not exist.
async function fileNames(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    if (isMissing(error)) {
      return [];
    }
    throw error;
  }
}

// Compares generated files with those on disk under root: the paths whose text differs.
async function staleFiles(root: string, files: ReadonlyMap<string, string>) {
  const stale = await Promise.all(
    [...files].map(async ([path, text]) =>
      (await readText(join(root, path))) === text ? null : path,
    ),
  );
  return stale.filter((path) => path !== null);
}

export async function writeFiles(root: string, files: ReadonlyMap<string, string>) {
  const written = await Promise.all(
    [...files].map(async ([path, text]) =>
      (await writeIfChanged(join(root, path), text)) ? path : null,
    ),
  );
  return written.filter((path) => path !== null);
}

// A generator CLI's usage line.
export function generatorUsage(command: string): string {
  return `${command} [-- --check]`;
}

// A generator CLI's run from the repository root, returning its exit code. With --check it
// writes nothing and fails if a committed file differs from files, naming the command that
// regenerates it; otherwise it writes the files that changed, or says that name is up to date.
// --help or -h prints the usage line and does nothing else. Any other argument prints it to stderr
// and fails with USAGE_EXIT_CODE.
export async function writeOrCheck(
  command: string,
  name: string,
  files: ReadonlyMap<string, string>,
): Promise<number> {
  const root = process.cwd();
  const args = process.argv.slice(2);
  const usage = generatorUsage(command);
  if (helpRequested(usage, args)) {
    return 0;
  }
  if (args.some((arg) => arg !== "--check")) {
    process.stderr.write(`${usage}\n`);
    return USAGE_EXIT_CODE;
  }
  if (args.includes("--check")) {
    const stale = await staleFiles(root, files);
    for (const path of stale) {
      process.stderr.write(`${path} is out of date: run ${command}\n`);
    }
    return stale.length === 0 ? 0 : 1;
  }
  const written = await writeFiles(root, files);
  process.stdout.write(
    written.length === 0 ? `${name} is up to date\n` : `wrote ${written.join(", ")}\n`,
  );
  return 0;
}

// The art directory on disk, for generateArtManifest, reading at most OPEN_FILE_LIMIT files at
// once.
export function nodeArtFiles(artDir: string): ArtFiles {
  return {
    list: async (dir) => fileNames(join(artDir, dir)),
    read: limitConcurrency(
      OPEN_FILE_LIMIT,
      async (path: string) => new Uint8Array(await readFile(join(artDir, path))),
    ),
  };
}
