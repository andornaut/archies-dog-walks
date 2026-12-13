// The home page's Install button beside Play, on the game's install flow, and the router worker,
// so an app installed from this page opens through it and plays offline once the game has
// installed (the kit's setupLandingPage). The homepage HTML transform inserts the Kit's steps
// dialog into pages/index.html, with one titled data-steps section per InstallStepsKind.
// Only the production build registers the router because the dev server has no /sw.js.
// Registering installs nothing; the game's launch at /play/ does.
import { DEFAULT_SERVICE_WORKER_URL } from "@andornaut/game-kit/runtime/web/pwa/buildContract";
import { setupLandingPage } from "@andornaut/game-kit/runtime/web/pwa/dom/landingPage";

setupLandingPage(
  {
    installId: "install",
    register: import.meta.env.PROD,
    serviceWorkerUrl: DEFAULT_SERVICE_WORKER_URL,
    stepsId: "install-steps",
  },
  window,
);
