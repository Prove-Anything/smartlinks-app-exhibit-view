// =============================================================================
// SMARTLINKS TEMPLATE - SHARED APP UTILITIES
// =============================================================================
// This file exports shared providers and initialization used by both:
// - PublicApp.tsx (loaded by index.html)
// - AdminApp.tsx (loaded by admin.html)
//
// IMPORTANT: This file should NOT import AdminPage or PublicPage directly.
// Each app shell imports only what it needs for proper tree-shaking.
// =============================================================================

import { ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useSmartLinksTheme } from "@/hooks/useSmartLinksTheme";
import { useDeepLinkSync } from "@/hooks/useDeepLinkSync";
import { initializeAPI } from "@/utils/smartlinks/initialization";

// Shared QueryClient instance
const queryClient = new QueryClient();

/**
 * AppProviders - Wraps the app with all required providers
 * Used by both PublicApp and AdminApp
 */
export const AppProviders = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      {/* Toast notifications */}
      <Toaster />
      <Sonner />
      {children}
    </TooltipProvider>
  </QueryClientProvider>
);

/**
 * AppInitialization - Initializes theme and SmartLinks API
 * Call this inside your route component (not at module level)
 */
export const AppInitialization = () => {
  // Initialize dark mode support (fallback for ?dark=1 param)
  useDarkMode();

  // Initialize SmartLinks theme system (URL params + postMessage)
  useSmartLinksTheme();

  // Sync route changes to parent platform for deep linking
  useDeepLinkSync();

  // Initialize SmartLinks API with proper iframe detection
  initializeAPI();
};
