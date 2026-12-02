// =============================================================================
// SMARTLINKS THEME HOOK
// =============================================================================
// React hook for managing SmartLinks theme state and updates.
// Handles URL parameter parsing and postMessage-based live updates.

import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  SmartLinksTheme,
  applyTheme,
  getThemeFromUrl,
  decodeTheme,
  sendThemeAck,
} from '@/utils/theme';

interface ThemeMessage {
  type: 'smartlinks-theme';
  theme: SmartLinksTheme;
}

function isThemeMessage(data: unknown): data is ThemeMessage {
  return (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    (data as ThemeMessage).type === 'smartlinks-theme' &&
    'theme' in data
  );
}

/**
 * Hook for SmartLinks theme management
 * 
 * Features:
 * - Parses theme from URL parameter on mount
 * - Listens for postMessage theme updates
 * - Applies theme changes to document root
 * - Sends acknowledgment to parent frame
 */
export function useSmartLinksTheme() {
  const location = useLocation();
  const [currentTheme, setCurrentTheme] = useState<SmartLinksTheme | null>(null);

  // Apply theme from URL on mount and when location changes
  useEffect(() => {
    const urlTheme = getThemeFromUrl();
    if (urlTheme) {
      applyTheme(urlTheme);
      setCurrentTheme(urlTheme);
      sendThemeAck(true);
    }
  }, [location.search, location.hash]);

  // Listen for postMessage theme updates
  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (!isThemeMessage(event.data)) {
        return;
      }

      try {
        const { theme } = event.data;
        applyTheme(theme);
        setCurrentTheme(theme);
        sendThemeAck(true);
        
      } catch (error) {
        console.error('Failed to apply theme from postMessage:', error);
        sendThemeAck(false, error instanceof Error ? error.message : 'Unknown error');
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return {
    theme: currentTheme,
    applyTheme: (theme: SmartLinksTheme) => {
      applyTheme(theme);
      setCurrentTheme(theme);
    },
  };
}
