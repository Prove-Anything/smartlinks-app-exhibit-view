// Who a page is for and what it was opened about, read from its own router's address. As a page that is
// the browser's address; as an embedded piece it is the address the host seeded (PublicContainer).
import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePersistentQueryParams } from '@/hooks/usePersistentQueryParams';
import { DEFAULT_APP_ID } from '@/lib/display';
import { open, useHost } from '@/lib/host';

export function useContextParams() {
  const location = useLocation();
  const { persistentQueryParams } = usePersistentQueryParams();
  return useMemo(() => {
    const params = new URLSearchParams(location.search);
    const get = (key: string): string | undefined => params.get(key) || persistentQueryParams[key] || undefined;
    return { collectionId: get('collectionId'), productId: get('productId'), appId: get('appId') || DEFAULT_APP_ID, params };
  }, [location.search, persistentQueryParams]);
}

/** What stays the same wherever this app goes inside itself. */
const KEPT = ['collectionId', 'appId', 'lang', 'theme', 'dark'];

/** Go to another of this app's own screens, keeping who it is for and dropping what the last screen was about. */
export function useGo() {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(
    (pathname: string, about: Record<string, string | undefined> = {}) => {
      const now = new URLSearchParams(location.search);
      const next = new URLSearchParams();
      for (const key of KEPT) {
        const v = now.get(key);
        if (v) next.set(key, v);
      }
      for (const [key, v] of Object.entries(about)) if (v) next.set(key, v);
      navigate({ pathname, search: `?${next.toString()}` });
    },
    [navigate, location.search],
  );
}

/**
 * Open one exhibit. The host is asked first, by name ("open this thing"), so the visitor lands wherever
 * the business has set a product to open. A host with no `links` is asked the ordinary way. With no host
 * at all (this app's own page), it is this app's own exhibit page.
 */
export function useOpenExhibit() {
  const { links, onNavigate } = useHost();
  const go = useGo();
  return useCallback(
    (productId: string) => {
      if (open(links, 'item', { product: productId })) return;
      if (!links && onNavigate) {
        try {
          onNavigate({ productId });
          return;
        } catch {
          // Fall through to this app's own page.
        }
      }
      go('/', { productId });
    },
    [links, onNavigate, go],
  );
}
