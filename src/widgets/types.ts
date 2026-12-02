// What a host hands a panel (the standard SmartLinks widget props, as far as this app uses them, plus
// Portal's `links`). Portal shows a panel on its home page with these and the panel's own settings.
import type * as SLType from '@proveanything/smartlinks';

export interface PanelProps {
  collectionId: string;
  appId: string;
  productId?: string;
  proofId?: string;
  SL?: typeof SLType;
  user?: unknown;
  /** The host's ordinary navigation. */
  onNavigate?: (request: unknown) => void;
  /**
   * Portal's way to go somewhere by what the visitor wants (portal-framework docs/visitor-links.md).
   * Not in the SDK's types yet; checked before use (lib/host.ts). An older host passes none.
   */
  links?: unknown;
  size?: 'compact' | 'standard' | 'large';
  lang?: string;
  className?: string;
}

export interface WidgetManifest {
  version: string;
  reactVersion: string;
  widgets: Array<{ name: string; description: string; sizes: Array<'compact' | 'standard' | 'large'> }>;
}

export interface BuildInfo {
  enabled: boolean;
  files: { js: { umd: string; esm: string } | null; css: string | null };
}
