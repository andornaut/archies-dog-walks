import {
  GAME_BASE_DIRECTIVES,
  pageRules,
  pathMatches,
  servedPath,
} from "@andornaut/game-kit/build/securityHeaders";
import { isHashedAssetUrl } from "@andornaut/game-kit/runtime/web/pwa/cachePolicy";
import { describe, expect, it } from "vitest";

import { CACHE_POLICY } from "../pwa/cachePolicy.ts";
import { hashedArtFileName } from "../tools/hashedArt.ts";
import { FILE_RULES, PAGE_RULES } from "./securityPolicy.ts";

// The service worker serves the same files cache-first, so the two must agree on which.
it.each([
  "/assets/play-Bq3x_9-Z.js",
  `/${hashedArtFileName("atlas/run-0.png", "Bq3x_9-Z")}`,
  "/art/atlas/run-0.png",
  "/sw.js",
])("caches %s for a year only if the service worker treats it as hashed", (path) => {
  const cached = FILE_RULES.some(
    (rule) =>
      pathMatches(rule.path, path) && rule.headers.some(([name]) => name === "Cache-Control"),
  );
  expect(cached).toBe(isHashedAssetUrl(CACHE_POLICY, path));
});

describe("PAGE_RULES", () => {
  it("covers each of the site's pages with exactly one rule", () => {
    const files = ["index.html", "play/index.html"];
    const pages = new Map(
      files.map((file) => [servedPath(file), { scriptHashes: [], styleHashes: [] }]),
    );
    expect(() => pageRules({}, PAGE_RULES, pages)).not.toThrow();
  });

  it("permits website analytics while keeping playable connections same-origin", () => {
    const paths = ["/", "/play/"];
    const pages = new Map(paths.map((path) => [path, { scriptHashes: [], styleHashes: [] }]));
    const rules = pageRules(GAME_BASE_DIRECTIVES, PAGE_RULES, pages);
    for (const path of paths) {
      const rule = rules.find((each) => pathMatches(each.path, path));
      const policy = rule?.headers.find(([name]) => name === "Content-Security-Policy")?.[1] ?? "";
      const directives = new Map(
        policy.split(";").map((text) => {
          const [name, ...sources] = text.trim().split(" ");
          return [name, sources];
        }),
      );
      if (path === "/play/") {
        expect(directives.get("script-src")).toEqual(["'self'"]);
        expect(directives.get("connect-src")).toEqual(["'self'"]);
        expect(policy).not.toContain("cloudflareinsights.com");
      } else {
        expect(directives.get("script-src")).toContain("https://static.cloudflareinsights.com");
        expect(directives.get("connect-src")).toContain("https://cloudflareinsights.com");
      }
    }
  });

  // inlineStyleCheckPlugin's premise: on each built page, a style element or attribute that a
  // script adds is blocked, so the build must ship none.
  it.each(["/", "/play/"])("lets %s load styles from files and hashes alone", (path) => {
    const pages = new Map([[path, { scriptHashes: [], styleHashes: ["'sha256-AAAA'"] }]]);
    const rule = pageRules(GAME_BASE_DIRECTIVES, PAGE_RULES, pages).find((each) =>
      pathMatches(each.path, path),
    );
    const policy = rule?.headers.find(([name]) => name === "Content-Security-Policy")?.[1] ?? "";
    const style = policy
      .split(";")
      .map((directive) => directive.trim().split(" "))
      .filter(([name]) => name?.startsWith("style-src"));
    expect(style.map(([name]) => name)).toEqual(["style-src"]);
    expect(style[0]?.slice(1).filter((source) => !source.startsWith("https://"))).toEqual([
      "'self'",
      "'sha256-AAAA'",
    ]);
  });
});
