// =============================================================================
// SMARTLINKS REGISTRY (R4.7+)
// =============================================================================
// Self-registration into window.__SMARTLINKS__[surface][appId]. Lets launchers
// look up bundles by appId without guessing UMD global names.
//
// Each bundle's entry (widgets/index.ts, containers/index.ts, mobile-admin/
// index.ts) calls registerBundle() at module load time. Works for both UMD
// (loaded via <script>) and ESM (loaded via dynamic import()) consumers.
//
// See src/docs/smartlinks/migration/step-13-global-namespacing.md
// =============================================================================

export type SmartLinksSurface = 'widgets' | 'containers' | 'mobileAdmin';

export interface SmartLinksRegistry {
  widgets: Record<string, unknown>;
  containers: Record<string, unknown>;
  mobileAdmin: Record<string, unknown>;
}

declare global {
  interface Window {
    __SMARTLINKS__?: SmartLinksRegistry;
  }
}

/** appId is injected by Vite `define` at build time. */
declare const __SMARTLINKS_APP_ID__: string;

export function registerBundle(surface: SmartLinksSurface, exports: unknown): void {
  if (typeof window === 'undefined') return;

  const registry: SmartLinksRegistry = (window.__SMARTLINKS__ ||= {
    widgets: {},
    containers: {},
    mobileAdmin: {},
  });
  // Defensive: older registries may be missing a surface key.
  registry[surface] ||= {};

  const appId =
    typeof __SMARTLINKS_APP_ID__ !== 'undefined' ? __SMARTLINKS_APP_ID__ : 'unknown';

  if (registry[surface][appId]) {
    // Same app loaded twice — last write wins, but warn so it's visible.
    // eslint-disable-next-line no-console
    console.warn(
      `[smartlinks] ${surface}/${appId} bundle loaded more than once on this page.`
    );
  }
  registry[surface][appId] = exports;
}
