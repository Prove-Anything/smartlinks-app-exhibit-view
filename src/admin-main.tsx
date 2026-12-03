// =============================================================================
// SMARTLINKS TEMPLATE - ADMIN ENTRY POINT
// =============================================================================
// This is the entry point for the admin console (admin.html)
// It loads only admin-related code, keeping the bundle separate from public.
// =============================================================================

import '@/platform' // Expose window.__SMARTLINKS_PLATFORM__
import { createRoot } from 'react-dom/client'
import { AdminApp } from './AdminApp'
import '@proveanything/smartlinks/baseline.css' // shared sl-* structural helpers (CSS baseline v1)
import './index.css'
// Admin-only: shared SmartLinks UI utils styles (AdminPageHeader, pickers, etc.)
import '@proveanything/smartlinks-utils-ui/styles.css'

import { i18nReady } from './i18n'

void i18nReady().then(() => createRoot(document.getElementById("root")!).render(<AdminApp />));
