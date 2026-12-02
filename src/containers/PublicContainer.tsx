// =============================================================================
// The visitor's screens as an embedded component: a host (the Portal, the Hub, a website) mounts it in
// its own page and hands it the collection, and the product when there is one. The same screens
// index.html shows, with no frame: one exhibit's page, and Explore.
//
// Its styles are containers.css, scoped to the wrapper class below (vite.config.container.ts), so they
// touch nothing of the host's. Colours and fonts come from the host's theme tokens.
// =============================================================================
import { useContext, useMemo } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, UNSAFE_LocationContext, UNSAFE_NavigationContext } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { HostProvider, asLinks, type Host } from '../lib/host';
import { VisitorRoutes } from '../pages/VisitorRoutes';
import type { SmartLinksContainerProps } from './types';
import './styles.css';

// Its own QueryClient, so its reads never collide with the host's.
const containerQueryClient = new QueryClient();

/** What a screen can be opened about, handed in as plain props by a host that links by name. */
const ABOUT = ['kind', 'place', 'link', 'view'] as const;

/**
 * The screens read their context from their router's address, so they get a MemoryRouter of their own,
 * seeded with what the host handed in. react-router-dom is shared with the host, so the parent's location
 * and navigation context are reset first: otherwise this would be a router inside a router, which throws.
 *
 * Which screen: the host says by path. Portal opens a deep link (a `linkable` entry in the manifest, such
 * as /explore) by putting this component in a router of its own that starts at that path, with what was
 * asked about in the query (/explore?kind=artwork&link=browse) and again as props. So the path is read
 * from the host's router before it is set aside; `initialPath` and `pageId` props say the same for a host
 * that passes them instead.
 */
export const PublicContainer: React.FC<SmartLinksContainerProps> = (props) => {
  const { collectionId, appId, productId, proofId, lang, className, links, onNavigate, initialPath, pageId } = props;
  const hostLocation = (useContext(UNSAFE_LocationContext) as { location?: { pathname?: string; search?: string } } | null)?.location;
  const hostAddress = hostLocation?.pathname ? `${hostLocation.pathname}${hostLocation.search ?? ''}` : undefined;

  const start = (typeof initialPath === 'string' && initialPath) || (typeof pageId === 'string' && pageId ? `/${pageId}` : '') || hostAddress || '/';
  const [pathOnly, query = ''] = start.split('?', 2);
  const search = new URLSearchParams(query);
  for (const key of ABOUT) {
    const v = (props as unknown as Record<string, unknown>)[key];
    if (typeof v === 'string' && v && !search.has(key)) search.set(key, v);
  }
  // Who it is for always comes from the host's props, whatever the path carried.
  for (const key of ['collectionId', 'appId', 'productId', 'proofId']) search.delete(key);
  if (collectionId) search.set('collectionId', collectionId);
  if (appId) search.set('appId', appId);
  if (productId) search.set('productId', productId);
  if (proofId) search.set('proofId', proofId);
  if (lang) search.set('lang', lang);
  const address = `${pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`}?${search.toString()}`;

  const usable = asLinks(links);
  const host = useMemo<Host>(() => ({ links: usable, onNavigate: typeof onNavigate === 'function' ? onNavigate : undefined }), [usable, onNavigate]);

  return (
    // 'exhibit-view' here is the stylesheet's wrapper class, not the app's id: it must stay the scope that
    // vite.config.container.ts gives containers.css, whatever the app is called.
    <div className={['exhibit-view', className].filter(Boolean).join(' ')}>
      <QueryClientProvider client={containerQueryClient}>
        <HostProvider value={host}>
          <UNSAFE_LocationContext.Provider value={null as never}>
            <UNSAFE_NavigationContext.Provider value={null as never}>
              {/* Keyed by what it shows: a host that swaps the product or the screen gets a fresh one, not a stale address. */}
              <MemoryRouter key={address} initialEntries={[address]}>
                <LanguageProvider>
                  <VisitorRoutes />
                </LanguageProvider>
              </MemoryRouter>
            </UNSAFE_NavigationContext.Provider>
          </UNSAFE_LocationContext.Provider>
        </HostProvider>
      </QueryClientProvider>
    </div>
  );
};
