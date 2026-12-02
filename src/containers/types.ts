// What a host hands the embedded screens (the standard SmartLinks container props, as far as this app uses them).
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
  /**
   * Portal's way to go somewhere by what the visitor wants (portal-framework docs/visitor-links.md).
   * Not in the SDK's types yet; checked before use (lib/host.ts). An older host passes none.
   */
  links?: unknown;
  /** The screen to open on, for a host that says so by prop rather than by its router: "/explore". */
  initialPath?: string;
  pageId?: string;
  /** What the screen was opened about, when the host links by name. */
  kind?: string;
  place?: string;
  link?: string;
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
