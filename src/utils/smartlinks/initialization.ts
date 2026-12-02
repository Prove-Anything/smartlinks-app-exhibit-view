// =============================================================================
// SMARTLINKS API INITIALIZATION
// =============================================================================
// Handles proper initialization of the SmartLinks API with iframe detection
// This ensures the app works correctly both in development and when embedded
// as an iframe within the SmartLinks platform

import * as SL from "@proveanything/smartlinks";
import { isRunningInIframe } from "@/utils/iframe-detection";
import { APP_PLATFORM_REVISION } from "@/platform";

// VITE_API_BASE is for local test harnesses only (npm run stand-in); real builds leave it unset.
const BASE_URL = import.meta.env.VITE_API_BASE || "https://smartlinks.app/api/v1";

/** Read a query param from the URL search string OR the hash query (hosts append context to the hash). */
function readParam(name: string): string | null {
  try {
    const fromSearch = new URLSearchParams(window.location.search).get(name);
    if (fromSearch != null) return fromSearch;
    const hash = window.location.hash || "";
    const q = hash.indexOf("?");
    if (q >= 0) return new URLSearchParams(hash.slice(q + 1)).get(name);
  } catch {
    /* non-browser / bad URL — ignore */
  }
  return null;
}

/**
 * Initialize the SmartLinks API with the right auth transport for the context:
 *
 * - DIRECT / dev mode (`slAuth=direct`, embedded): the host hands us a bearer token over postMessage
 *   and we call the API OURSELVES (no proxy). This is what the console dev preview uses — real,
 *   visible, authenticated requests, so debugging is transparent. `awaitAuth` makes the SDK hold
 *   requests until the token arrives, so first calls don't race it. First-party/dev only.
 * - PROXY mode (embedded, no direct signal): the PARENT owns the session and we route calls up to it
 *   (the parent adds auth, caches across tab-flips, and no token is ever orphaned in this frame).
 *   This is the production embed path, including for untrusted third-party apps.
 * - DIRECT standalone (not embedded): normal same-origin calls with the app's own session.
 */
export const initializeAPI = () => {
  const inIframe = isRunningInIframe();
  const isDev = import.meta.env.DEV;

  // Host-driven DIRECT auth (dev preview). The host signals it with `slAuth=direct` and hands the
  // token down when we ask for it.
  if (inIframe && readParam("slAuth") === "direct") {
    SL.initializeApi({ baseURL: BASE_URL, proxyMode: false, awaitAuth: true });
    SL.iframe.requestParentAuth().then((token) => {
      if (token) SL.setBearerToken(token);
      else console.warn("[smartlinks] direct auth: no token from host — API calls will be unauthenticated");
    });
    if (isDev) console.log(`SmartLinks ${APP_PLATFORM_REVISION} — direct/dev auth mode`);
    return;
  }

  // Proxy whenever embedded (parent owns the session); direct when standalone (not iframed).
  SL.initializeApi({ baseURL: BASE_URL, proxyMode: inIframe });
  if (isDev) console.log(`SmartLinks Platform ${APP_PLATFORM_REVISION}`);
};
