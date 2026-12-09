import * as kit from "@andornaut/game-kit/build/securityHeadersPlugin";
import type { Plugin } from "vite";

import { FILE_RULES, PAGE_RULES } from "../../headers/securityPolicy.ts";

const HEADING =
  "Written by the build from src/headers/securityPolicy.ts and the hashes of each page's inline " +
  "blocks.";

// The kit's security headers plugin with its GAME_BASE_DIRECTIVES and the game's rules
// (securityPolicy.ts): writes the site's _headers with the file rules and a Content-Security-Policy per
// page rule. Fails the build for an unhashed file under /assets/ and for two file rules that set
// the same header on one path.
export function securityHeadersPlugin(): Plugin {
  return kit.securityHeadersPlugin({
    fileRules: FILE_RULES,
    heading: HEADING,
    pageRules: PAGE_RULES,
  });
}
