import {
  GAME_BASE_DIRECTIVES,
  pageRules,
  pathMatches,
  servedPath,
  TRANSPORT_FILE_RULES,
} from "@andornaut/game-kit/build/securityHeaders";
import {
  BUILD_POINTER_URL,
  buildArchivePartUrl,
  buildGroupUrl,
  buildManifestUrl,
  buildPackUrl,
} from "@andornaut/game-kit/runtime/web/pwa/buildContract";
import { isHashedAssetUrl } from "@andornaut/game-kit/runtime/web/pwa/cachePolicy";
import { describe, expect, it } from "vitest";

import { CACHE_POLICY } from "../pwa/cachePolicy.ts";
import { hashedArtFileName } from "../tools/hashedArt.ts";
import { FILE_RULES, PAGE_RULES } from "./securityPolicy.ts";

describe("FILE_RULES", () => {
  // The headers the file rules and the kit's transport rules set on a path, as
  // securityHeadersPlugin writes them. Cloudflare joins a header two matching rules name, so a
  // repeated name fails.
  const headersAt = (path: string) => {
    const headers = [...FILE_RULES, ...TRANSPORT_FILE_RULES]
      .filter((rule) => pathMatches(rule.path, path))
      .flatMap((rule) => rule.headers);
    const names = headers.map(([name]) => name);
    expect(names, path).toEqual([...new Set(names)]);
    return Object.fromEntries(headers);
  };
  const immutable = { "Cache-Control": "public, max-age=31536000, immutable" };
  const transport = {
    "Cache-Control": "public, max-age=31536000, immutable, no-transform",
    "Content-Type": "application/octet-stream",
  };
  const xml = { "Content-Type": "text/xml; charset=utf-8" };
  const digest = "0123456789abcdef".repeat(4);
  const archive = { byteSize: 1, schema: 1, sha256: digest } as const;

  const hashedArt = (path: string) => `/${hashedArtFileName(path, "Bq3x_9-Z")}`;

  const expected: [string, Record<string, string>][] = [
    ["/assets/play-Bq3x_9-Z.js", immutable],
    ["/assets/main-0aZ9bQ1c.css", immutable],
    [hashedArt("atlas/run-0.png"), immutable],
    [hashedArt("fonts/font-body.fnt"), { ...immutable, ...xml }],
    [hashedArt("sounds/sfx-tip.ogg"), immutable],
    ["/art/fonts/font-body.fnt", xml],
    ["/art/fonts/font-body.png", {}],
    ["/art/manifest.json", {}],
    ["/play/", { "Cache-Control": "public, max-age=0, must-revalidate, no-transform" }],
    ["/sw.js", {}],
    [BUILD_POINTER_URL, { "Cache-Control": "no-store" }],
    [buildManifestUrl("0123456789abcdef"), immutable],
    [buildPackUrl(digest), transport],
    [buildGroupUrl({ ...archive, encodedByteSize: 1, encoding: "gzip" }), transport],
    [buildArchivePartUrl(archive, 0), transport],
  ];

  it("caches hashed output and transport files for a year, never the build pointer, and types fonts", () => {
    for (const [path, headers] of expected) {
      expect(headersAt(path), path).toEqual(headers);
    }
  });

  // The service worker serves the same files cache-first, so the two must agree on which.
  it("caches a file for a year only if the service worker treats it as hashed", () => {
    for (const path of [
      "/assets/play-Bq3x_9-Z.js",
      hashedArt("atlas/run-0.png"),
      "/art/atlas/run-0.png",
      "/sw.js",
    ]) {
      expect("Cache-Control" in headersAt(path), path).toBe(isHashedAssetUrl(CACHE_POLICY, path));
    }
  });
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
