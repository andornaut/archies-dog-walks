import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import ts from "typescript";

export const SHARED_BUILD_INPUTS = [
  "art/build-outputs.json",
  "art/tools/build.ts",
  "art/tools/buildInputs.ts",
  "package-lock.json",
];

const tools = "art/tools";
// The walk loops' scores, which sounds.ts imports by name at run time.
export const SCORES = [
  "music_cabbagetown",
  "music_distillery_district",
  "music_high_park",
  "music_kensington_market",
  "music_the_beaches",
  "music_yonge_street",
];

const importsByFile = new Map<string, readonly string[]>();

function localImports(path: string): readonly string[] {
  const cached = importsByFile.get(path);
  if (cached !== undefined) {
    return cached;
  }
  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
  const imports = source.statements.flatMap((statement) => {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) {
      return [];
    }
    const specifier = statement.moduleSpecifier;
    return specifier !== undefined &&
      ts.isStringLiteral(specifier) &&
      specifier.text.startsWith(".")
      ? [join(dirname(path), specifier.text)]
      : [];
  });
  importsByFile.set(path, imports);
  return imports;
}

// Track source imports separately from exported-art dependencies. List dynamic score imports and
// external data reads explicitly. Preview-only static imports remain conservative source inputs.
export function buildInputs(set: string): string[] {
  const paths = new Set<string>();
  const addSource = (path: string): void => {
    if (!paths.has(path)) {
      paths.add(path);
      localImports(path).forEach(addSource);
    }
  };
  addSource(`${tools}/${set}.ts`);
  if (set === "sounds") {
    SCORES.forEach((name) => addSource(`${tools}/${name}.ts`));
  }
  if (paths.has(`${tools}/pixel.ts`)) {
    paths.add("shared/depth-steps.json");
    paths.add("shared/export/game-data.json");
    paths.add("shared/export/layout.json");
  }
  if (paths.has(`${tools}/fonts.ts`)) {
    paths.add("art/fonts/silkscreen/Silkscreen-Regular.ttf");
  }
  if (set === "fonts") {
    paths.add("art/fonts/silkscreen/OFL.txt");
    paths.add("art/fonts/tiny5/OFL.txt");
    paths.add("art/fonts/tiny5/Tiny5.ttf");
  }
  return [...paths].sort();
}
