// Which collection, which exhibit (if one) and which app this admin page was opened for, and moving
// between its screens without losing that.
import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as SL from '@proveanything/smartlinks';
import { usePersistentQueryParams } from '@/hooks/usePersistentQueryParams';
import { DEFAULT_APP_ID } from '@/lib/display';

export const useAdminContext = () => {
  const { persistentQueryParams, getPathWithParams } = usePersistentQueryParams();
  const navigate = useNavigate();

  const { collectionId, productId, appId } = persistentQueryParams;
  const context = useMemo(() => {
    // The router's address first; then wherever else the host put it (the page's own query string).
    const fromPage = SL.readContext();
    return {
      collectionId: collectionId || fromPage.collectionId || undefined,
      productId: productId || fromPage.productId || undefined,
      appId: appId || fromPage.appId || DEFAULT_APP_ID,
    };
  }, [collectionId, productId, appId]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const go = useCallback((path: string) => navigate(getPathWithParams(path)), [navigate, collectionId, productId, appId]);

  return { ...context, go };
};
