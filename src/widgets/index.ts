// The panels a host can show on a page of its own (Portal's home page shows them as live panels).
// Declared in public/app.manifest.json under widgets.components.
export type { PanelProps, WidgetManifest, BuildInfo } from './types';
export type { ExhibitsOnShowProps } from './ExhibitsOnShow';
export { ExploreByKind } from './ExploreByKind';
export { ExhibitsOnShow } from './ExhibitsOnShow';

import type { BuildInfo, WidgetManifest } from './types';
import { registerBundle } from '../lib/smartlinks-registry';
import { ExploreByKind as _ExploreByKind } from './ExploreByKind';
import { ExhibitsOnShow as _ExhibitsOnShow } from './ExhibitsOnShow';
import './styles.css';

export const WIDGET_MANIFEST: WidgetManifest = {
  version: '0.4.0',
  reactVersion: '19.x',
  widgets: [
    { name: 'ExploreByKind', description: 'A strip of the kinds of exhibit; each opens Explore narrowed to it', sizes: ['compact', 'standard', 'large'] },
    { name: 'ExhibitsOnShow', description: 'A few exhibits that are on show, as a row to swipe through', sizes: ['compact', 'standard', 'large'] },
  ],
};

// The file names here are the build's own; dist/app.manifest.json carries the content-hashed ones
// (scripts/hash-bundles.mjs), and that is what a host reads.
export const BUILD_INFO: BuildInfo = {
  enabled: true,
  files: {
    js: { umd: 'widgets.umd.js', esm: 'widgets.esm.js' },
    css: 'widgets.css',
  },
};

// Hosts read window.__SMARTLINKS__.widgets[appId] before the namespaced UMD global.
registerBundle('widgets', { ExploreByKind: _ExploreByKind, ExhibitsOnShow: _ExhibitsOnShow, WIDGET_MANIFEST, BUILD_INFO });
