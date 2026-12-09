// The home page's Install button beside Play, on the game's install flow, and the router worker,
// so an app installed from this page opens through it and plays offline once the game has
// installed (the kit's setupLandingPage). Its words are in pages/index.html, where the steps
// dialog holds one section per InstallStepsKind, each marked data-steps with its kind and titled
// by its h2. Only the production build registers the router: the dev server has no /sw.js.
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
