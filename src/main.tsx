// =============================================================================
// SMARTLINKS TEMPLATE - PUBLIC ENTRY POINT
// =============================================================================
// This is the entry point for the public portal (index.html)
// It loads PublicApp which excludes all admin code from the bundle.
// =============================================================================

import '@/platform' // Expose window.__SMARTLINKS_PLATFORM__
import { createRoot } from 'react-dom/client'
import { PublicApp } from './PublicApp'
import '@proveanything/smartlinks/baseline.css' // shared sl-* structural helpers (CSS baseline v1)
import './index.css'

import { i18nReady } from './i18n'

// The words are loaded before the first render, so nothing flashes in English.
void i18nReady().then(() => createRoot(document.getElementById("root")!).render(<PublicApp />));
