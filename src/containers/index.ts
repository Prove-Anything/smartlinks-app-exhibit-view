// The entry of the containers bundle: the visitor's page as a component a host mounts in its own page.
export type { SmartLinksContainerProps, ContainerManifest, BuildInfo } from './types';
export { PublicContainer } from './PublicContainer';

import type { BuildInfo, ContainerManifest } from './types';
import { registerBundle } from '../lib/smartlinks-registry';
import { PublicContainer as _PublicContainer } from './PublicContainer';

export const CONTAINER_MANIFEST: ContainerManifest = {
  version: '0.4.0',
  reactVersion: '19.x',
  containers: [{ name: 'PublicContainer', description: "The visitor's screens: one exhibit's page, and Explore" }],
};

// The file names here are the ones before the build adds content hashes (scripts/hash-bundles.mjs).
// Hosts read the real names from the published app.manifest.json, not from here.
export const BUILD_INFO: BuildInfo = {
  enabled: true,
  files: {
    js: { umd: 'containers.umd.js', esm: 'containers.esm.js' },
    css: 'containers.css',
  },
};

// Self-registration into window.__SMARTLINKS__.containers[appId], so a host finds the bundle by app id.
registerBundle('containers', { PublicContainer: _PublicContainer, CONTAINER_MANIFEST, BUILD_INFO });
