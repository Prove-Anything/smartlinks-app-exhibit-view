// =============================================================================
// SHARED: Read appId from public/app.manifest.json
// =============================================================================
// Used by Vite library configs (widgets, containers, mobile-admin) to derive
// per-app UMD global names. Introduced in R4.7 to prevent the cross-app
// global-name collision documented in step-13-global-namespacing.md.
// =============================================================================

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Read meta.appId from public/app.manifest.json.
 * Throws if missing — every R4.7+ app MUST declare an appId.
 */
export function readAppId(cwd = process.cwd()) {
  const manifestPath = resolve(cwd, 'public/app.manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
  const appId = manifest?.meta?.appId;
  if (!appId || typeof appId !== 'string') {
    throw new Error(
      `[smartlinks] meta.appId is required in public/app.manifest.json (R4.7+). ` +
      `Read more in src/docs/smartlinks/migration/step-13-global-namespacing.md`
    );
  }
  return appId;
}

/**
 * Convert a kebab-case appId ('example-app') to a JS-identifier-safe suffix
 * ('exampleApp') used in window global names.
 */
export function appIdToGlobalSuffix(appId) {
  return appId
    .split('-')
    .map((part, i) =>
      i === 0
        ? part
        : part.charAt(0).toUpperCase() + part.slice(1)
    )
    .join('')
    .replace(/[^A-Za-z0-9_$]/g, '_');
}

/**
 * Build the full UMD global name for a surface.
 *   surface: 'Widgets' | 'Containers' | 'MobileAdmin'
 */
export function umdGlobalName(surface, appId) {
  return `SmartLinks${surface}__${appIdToGlobalSuffix(appId)}`;
}
