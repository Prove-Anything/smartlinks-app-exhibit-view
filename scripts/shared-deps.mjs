// =============================================================================
// Shared-dependency contract (v7) — the libraries the R5 host provides as
// singletons, which every bundle MUST externalize (never bundle a second copy).
//
// This MIRRORS `@proveanything/smartlinks` → SHARED_DEPENDENCIES. The SDK is the
// source of truth, but it only became Node-importable in 2.0.7 (the extensionless
// ESM bug). Once this app is on SDK >= 2.0.7 you can delete this file and do:
//
//   import { SHARED_DEPENDENCY_SPECIFIERS, SHARED_DEPENDENCIES } from '@proveanything/smartlinks'
//
// building `external` and `globals` from it. Until then, keep this list in sync.
// Verify with `npm run doctor` (smartlinks-doctor) after building.
// =============================================================================

/** [bare specifier, host window global] — the 29-entry v7 contract. */
export const SHARED_DEPENDENCIES = [
  ['react', 'React'],
  ['react-dom', 'ReactDOM'],
  ['react-dom/client', 'ReactDOMClient'],
  ['react/jsx-runtime', 'jsxRuntime'],
  ['react/jsx-dev-runtime', 'jsxDevRuntime'],
  ['@proveanything/smartlinks', 'SL'],
  ['@proveanything/smartlinks-auth-ui', 'SmartlinksAuthUI'],
  ['react-router-dom', 'ReactRouterDOM'],
  ['@tanstack/react-query', 'ReactQuery'],
  ['lucide-react', 'LucideReact'],
  ['date-fns', 'dateFns'],
  ['liquidjs', 'LiquidJS'],
  ['marked', 'marked'],
  ['dompurify', 'DOMPurify'],
  ['clsx', 'clsx'],
  ['tailwind-merge', 'tailwindMerge'],
  ['class-variance-authority', 'CVA'],
  ['@radix-ui/react-slot', 'RadixSlot'],
  ['@radix-ui/react-dialog', 'RadixDialog'],
  ['@radix-ui/react-popover', 'RadixPopover'],
  ['@radix-ui/react-tooltip', 'RadixTooltip'],
  ['@radix-ui/react-tabs', 'RadixTabs'],
  ['@radix-ui/react-accordion', 'RadixAccordion'],
  ['@radix-ui/react-select', 'RadixSelect'],
  ['@radix-ui/react-scroll-area', 'RadixScrollArea'],
  ['@radix-ui/react-label', 'RadixLabel'],
  ['@radix-ui/react-toast', 'RadixToast'],
  ['@radix-ui/react-progress', 'RadixProgress'],
  ['@radix-ui/react-avatar', 'RadixAvatar'],
];

export const SHARED_CONTRACT_VERSION = 'v7';
/** rollup `external` list. */
export const SHARED_EXTERNAL = SHARED_DEPENDENCIES.map(([spec]) => spec);
/** rollup UMD `output.globals` map (specifier → window global). */
export const SHARED_GLOBALS = Object.fromEntries(SHARED_DEPENDENCIES);
