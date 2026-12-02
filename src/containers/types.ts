// What a host hands the embedded page (the standard SmartLinks container props, as far as this app uses them).
import type * as SLType from '@proveanything/smartlinks';

export interface SmartLinksContainerProps {
  collectionId: string;
  appId: string;
  productId?: string;
  proofId?: string;
  /** The host's SDK, already signed in or proxied. */
  SL?: typeof SLType;
  user?: unknown;
  onNavigate?: (target: unknown) => void;
  lang?: string;
  translations?: Record<string, string>;
  /** A class for the wrapper element, for the host to size or place it. */
  className?: string;
}

export interface ContainerManifest {
  version: string;
  reactVersion: string;
  containers: Array<{ name: string; description: string }>;
}

export interface BuildInfo {
  enabled: boolean;
  files: { js: { umd: string; esm: string } | null; css: string | null };
}
