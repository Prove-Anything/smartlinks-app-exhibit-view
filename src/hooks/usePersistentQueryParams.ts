import { useLocation, useNavigate } from "react-router-dom";

// =============================================================================
// SMARTLINKS URL PARAMETER MANAGEMENT
// =============================================================================
// Context params are reserved by the SmartLinks platform and always preserved.
// All other params are app-specific state (passthrough) - they're synced to
// parent for deep linking but apps can use any names they want.
// =============================================================================

/** Platform-reserved context params - always preserved across navigation */
const CONTEXT_PARAMS = ["dark", "appId", "collectionId", "productId", "proofId", "lang", "theme"];

/**
 * Parse ALL query params from a query string
 */
function parseAllParams(queryString: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!queryString) return result;

  let qs = queryString;
  if (qs.startsWith("?") || qs.startsWith("#")) qs = qs.slice(1);
  
  const sp = new URLSearchParams(qs);
  sp.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

/**
 * Extract only context params from an object
 */
function getContextParams(params: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  CONTEXT_PARAMS.forEach(key => {
    if (params[key]) result[key] = params[key];
  });
  return result;
}

/**
 * Extract only app-specific params (non-context) from an object
 */
function getAppParams(params: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  Object.entries(params).forEach(([key, value]) => {
    if (!CONTEXT_PARAMS.includes(key) && value) {
      result[key] = value;
    }
  });
  return result;
}

/**
 * The context this page was opened with, remembered for as long as the page is loaded. A plain link inside
 * the app (<NavLink to="/finance">, <Navigate to="/list">) drops the query string, and the app then had no
 * collection. In memory only: another collection is another page load. Not productId / proofId: an app
 * moves between those itself.
 */
const REMEMBERED_PARAMS = ["collectionId", "appId", "lang", "theme", "dark"];
const remembered: Record<string, string> = {};
function rememberContext(params: Record<string, string>) {
  REMEMBERED_PARAMS.forEach(key => {
    if (params[key]) remembered[key] = params[key];
  });
}
if (typeof window !== "undefined") {
  rememberContext(parseAllParams(window.location.search));
  const openedHash = window.location.hash;
  if (openedHash.includes("?")) rememberContext(parseAllParams(openedHash.substring(openedHash.indexOf("?"))));
}

export function usePersistentQueryParams() {
  const location = useLocation();
  const navigate = useNavigate();

  // Collect params from both regular search and hash query string
  // Hash URLs: /#/settings?tab=advanced → hash contains the query
  const searchParams = parseAllParams(location.search);
  
  let hashParams: Record<string, string> = {};
  if (location.hash?.includes("?")) {
    const queryStart = location.hash.indexOf("?");
    hashParams = parseAllParams(location.hash.substring(queryStart));
  }

  // Merge: prefer search params, fallback to hash params
  const urlParams = { ...hashParams, ...searchParams };
  // On the business's own address (https://<business>/_apps/<page>/, or as its front page) the URL carries
  // no collectionId or appId: the platform tells the page who it belongs to (window.__SMARTLINKS_SITE__).
  // The URL still wins; links the app builds stay as clean as the address it arrived on.
  const site = (globalThis as { __SMARTLINKS_SITE__?: { collectionId?: unknown; appId?: unknown } }).__SMARTLINKS_SITE__;
  const fromSite: Record<string, string> = {};
  if (site && typeof site.collectionId === "string" && site.collectionId) fromSite.collectionId = site.collectionId;
  if (site && typeof site.appId === "string" && site.appId) fromSite.appId = site.appId;
  rememberContext(urlParams);
  const allParams = { ...fromSite, ...remembered, ...urlParams };
  const contextParams = getContextParams(allParams);
  // What the app's own links carry on: what the URL has, or had when the page was opened.
  const urlContextParams = getContextParams({ ...remembered, ...urlParams });
  const appParams = getAppParams(allParams);

  // ==========================================================================
  // NAVIGATION HELPERS
  // ==========================================================================

  /**
   * Navigate preserving only context params (drops app-specific state)
   * Use for "real" navigation between different views
   */
  function navigateWithParams(path: string, extraParams: Record<string, string> = {}) {
    const params = { ...urlContextParams, ...getContextParams(extraParams) };
    const query = new URLSearchParams(params).toString();
    navigate(query ? `${path}?${query}` : path);
  }

  /**
   * Get path with only context params
   */
  function getPathWithParams(path: string, extraParams: Record<string, string> = {}) {
    const params = { ...urlContextParams, ...getContextParams(extraParams) };
    const query = new URLSearchParams(params).toString();
    return query ? `${path}?${query}` : path;
  }

  /**
   * Navigate preserving context + adding app-specific state
   * Use for state changes within the same view (tabs, modals, steps)
   * 
   * @example
   * navigateWithState('/', { tab: 'advanced', filter: 'active' });
   * // Results in: /#/?collectionId=x&appId=y&tab=advanced&filter=active
   */
  function navigateWithState(path: string, stateParams: Record<string, string> = {}) {
    const params = { ...urlContextParams, ...stateParams };
    const query = new URLSearchParams(params).toString();
    navigate(query ? `${path}?${query}` : path);
  }

  /**
   * Get all app-specific params (non-context) from current URL
   * Apps can use any param names - they all pass through
   * 
   * @example
   * const { tab = 'general', filter, selectedId } = getAppState();
   */
  function getAppState(): Record<string, string> {
    return appParams;
  }

  /**
   * Get path with context + app state params
   */
  function getPathWithState(path: string, stateParams: Record<string, string> = {}) {
    const params = { ...urlContextParams, ...stateParams };
    const query = new URLSearchParams(params).toString();
    return query ? `${path}?${query}` : path;
  }

  return {
    /** All current params (context + app state) */
    persistentQueryParams: allParams,
    /** Only SmartLinks context params */
    contextParams,
    /** Only app-specific state params */
    appParams,
    
    // Navigation (context only)
    navigateWithParams,
    getPathWithParams,
    
    // Navigation (context + state)
    navigateWithState,
    getAppState,
    getPathWithState,
    
    // Legacy aliases
    /** @deprecated Use navigateWithState */
    navigateWithDeepLink: navigateWithState,
    /** @deprecated Use getAppState */
    getDeepLinkParams: getAppState,
    /** @deprecated Use getPathWithState */
    getPathWithDeepLink: getPathWithState,
  };
}
