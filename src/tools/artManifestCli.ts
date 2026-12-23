// npm run art:manifest [-- --check]
// Writes public/art/manifest.json from the files under public/art/ and manifest.extra.json.
// --check writes nothing and fails if the committed manifest differs from what the files give.
// Fails when public/art/ is missing, since its absence would otherwise read as an empty manifest.
import { existsSync } from "node:fs";
import { join } from "node:path";

import { ART_DIR, ART_MANIFEST, artManifestText, generateArtManifest } from "./artManifest.ts";
import { generatorUsage, nodeArtFiles, writeOrCheck } from "./files.ts";
import { helpRequested } from "./usage.ts";

const COMMAND = "npm run art:manifest";
// Help is answered before the art directory is read, so it works from any directory.
if (helpRequested(generatorUsage(COMMAND), process.argv.slice(2))) {
  process.exit(0);
}
const path = `public/${ART_DIR}/${ART_MANIFEST}`;
const artDir = join(process.cwd(), `public/${ART_DIR}`);
if (!existsSync(artDir)) {
  process.stderr.write(`${artDir} is missing: run npm run art:manifest from the repository root\n`);
  process.exit(1);
}
const manifest = await generateArtManifest(nodeArtFiles(artDir));

process.exitCode = await writeOrCheck(COMMAND, path, new Map([[path, artManifestText(manifest)]]));
