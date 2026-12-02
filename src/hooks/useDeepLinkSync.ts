import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { isRunningInIframe } from '@/utils/iframe-detection';

// =============================================================================
// DEEP LINK SYNC
// =============================================================================
// Notifies parent platform of route/state changes for deep linking.
// Sends: path (hash route) + all params except 'theme' (too large).
// Parent can update browser URL, enable back/forward, share deep links.
// =============================================================================

/** Reserved context params - excluded from app state in messages */
const CONTEXT_PARAMS = ["dark", "appId", "collectionId", "productId", "proofId", "lang", "theme"];

interface RouteChangeMessage {
  type: 'smartlinks-route-change';
  /** The hash route path, e.g., "/settings", "/products/123" */
  path: string;
  /** Context params (collectionId, appId, etc.) */
  context: Record<string, string>;
  /** App-specific state params (tab, filter, selectedId, etc.) */
  state: Record<string, string>;
  /** Convenience: the appId from context */
  appId?: string;
}

/**
 * Syncs route changes to the parent platform via postMessage.
 * 
 * Sends both the hash path and all query params (split into context vs state).
 * Apps can use any param names for state - they all pass through.
 */
export function useDeepLinkSync() {
  const location = useLocation();
  const lastPostedRef = useRef<string>('');
  
  useEffect(() => {
    if (!isRunningInIframe()) return;
    
    // Get the hash route path
    const path = location.pathname;
    
    // Collect all params from search and hash query string
    const allParams = new URLSearchParams(location.search);
    
    if (location.hash?.includes('?')) {
      const hashQuery = location.hash.substring(location.hash.indexOf('?'));
      const hashParams = new URLSearchParams(hashQuery);
      hashParams.forEach((value, key) => {
        if (!allParams.has(key)) allParams.set(key, value);
      });
    }
    
    // Split into context vs app state (exclude 'theme' - too large)
    const context: Record<string, string> = {};
    const state: Record<string, string> = {};
    
    allParams.forEach((value, key) => {
      if (key === 'theme') return; // Skip theme (too large for sync)
      
      if (CONTEXT_PARAMS.includes(key)) {
        context[key] = value;
      } else {
        state[key] = value;
      }
    });
    
    // Dedupe: create signature from path + all params
    const signature = `${path}?${allParams.toString()}`;
    if (signature === lastPostedRef.current) return;
    lastPostedRef.current = signature;
    
    // Post to parent
    const message: RouteChangeMessage = {
      type: 'smartlinks-route-change',
      path,
      context,
      state,
      appId: context.appId,
    };
    
    window.parent.postMessage(message, '*');
    
  }, [location.pathname, location.search, location.hash]);
}

