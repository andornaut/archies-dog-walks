import { TRANSPORT_FILE_RULES } from "@andornaut/game-kit/build/securityHeaders";
import * as kit from "@andornaut/game-kit/build/securityHeadersPlugin";
import type { Plugin } from "vite";

import {
  COMMON_RULE,
  FILE_RULES,
  HASHED_ASSET_PATH,
  PAGE_RULES,
} from "../../headers/securityPolicy.ts";

const HEADING =
  "Written by the build from src/headers/securityPolicy.ts and the hashes of each page's inline " +
  "blocks.";

// The kit's security headers plugin with its GAME_BASE_DIRECTIVES and the game's rules
// (securityPolicy.ts): writes dist/_headers with the common headers on every path, the file rules
// (a year's caching for hashed build output, a type for font descriptors and the kit's transport
// rules for the files under /.game-kit/) and a Content-Security-Policy per page rule.
// Fails the build for an unhashed file under the hashed asset path.
export function securityHeadersPlugin(): Plugin {
  return kit.securityHeadersPlugin({
    fileRules: [COMMON_RULE, ...FILE_RULES, ...TRANSPORT_FILE_RULES],
    hashedAssetPath: HASHED_ASSET_PATH,
    heading: HEADING,
    pageRules: PAGE_RULES,
  });
}
