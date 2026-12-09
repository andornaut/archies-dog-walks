// The Worker that serves the built site from .cloudflare/output/v1/, which gameViteConfig writes
// with @cloudflare/vite-plugin and Delivery Kit's protected workflow deploys. Static files take
// the ordinary asset path; the Worker (src/pwa/originWorker.ts) runs only where no file matches
// and serves the archive-only game files from the deployed build's group archives.
import { bindings, defineConfig } from "@cloudflare/config/public";

export default defineConfig({
  // Pinned so a deploy cannot land in another account.
  accountId: "90f23a78b62eb9571a3fd6c296d15f30",
  worker: {
    compatibilityDate: "2026-11-10",
    // Cloudflare creates each custom domain's DNS record and certificate.
    domains: ["archie.tristamittermayer.com", "dogwalker.tristamittermayer.com"],
    entrypoint: "./src/pwa/originWorker.ts",
    env: { ASSETS: bindings.assets() },
    name: "archies-dog-walks",
    // No per-version preview addresses: delivery deploys only, and each deployed version would
    // otherwise stay public at its own workers.dev address.
    previewUrls: false,
    // Served only at the custom domains: no workers.dev address.
    workersDev: false,
  },
});
