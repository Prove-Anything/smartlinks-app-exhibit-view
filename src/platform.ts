// =============================================================================
// SMARTLINKS APP PLATFORM
// =============================================================================
// Tracks which platform revision this app is running.
// This is separate from individual app versions - it indicates which
// template/architecture generation the app was built with.
//
// R1 - Original single-page architecture
// R2 - Improved structure, basic theming
// R3 - Multi-page, i18n, widgets, deep linking, SDK v1.3.x
// R4 - AI-native manifests, setup wizards, data import, analytics
// R5 - React 19, Vite 8, Tailwind 4, shared host dependencies, host theming
// =============================================================================

// Read from the manifest — the one place the revision is declared (meta.platformRevision), so this can
// never drift from it (a hardcoded copy here said "R4.7" in R5 apps). Only `meta` is bundled.
import { meta } from "../public/app.manifest.json";

export const APP_PLATFORM_REVISION: string = (meta as { platformRevision?: string }).platformRevision ?? "unknown";

// Expose for debugging (check in browser console: window.__SMARTLINKS_PLATFORM__)
if (typeof window !== "undefined") {
  (window as unknown as { __SMARTLINKS_PLATFORM__: { revision: string } }).__SMARTLINKS_PLATFORM__ = {
    revision: APP_PLATFORM_REVISION,
  };
}
