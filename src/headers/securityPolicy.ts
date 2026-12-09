// The security headers the build writes to the site's _headers, which Cloudflare serves with every
// static asset. securityHeadersPlugin adds the hashes of each page's inline <script> and
// <style> blocks to its rule's policy, so this module names only the sources a page loads.
import {
  BITMAP_FONT_RULE,
  CLOUDFLARE_ANALYTICS_DIRECTIVES,
  type Directives,
  GAME_FILE_RULES,
  type HeadersRule,
  type PageRule,
  PLAY_PAGE_RULE,
} from "@andornaut/game-kit/build/securityHeaders";

// Headers for files rather than pages: the kit's game rules (the common headers on every
// response, the playable game's revalidation, a year's caching for hashed build output and the
// transport files under /.game-kit/) and a type for the bitmap font descriptors.
export const FILE_RULES: readonly HeadersRule[] = [...GAME_FILE_RULES, BITMAP_FONT_RULE];

const GOOGLE_FONTS: Directives = {
  "font-src": ["https://fonts.gstatic.com"],
  "style-src": ["https://fonts.googleapis.com"],
};

// Each built or public HTML page must match exactly one of these, or the build fails: two
// matching policies would join into one header and the browser would enforce both.
export const PAGE_RULES: readonly PageRule[] = [
  {
    comment: "The home page.",
    directives: { ...GOOGLE_FONTS, ...CLOUDFLARE_ANALYTICS_DIRECTIVES },
    path: "/",
  },
  PLAY_PAGE_RULE,
];
