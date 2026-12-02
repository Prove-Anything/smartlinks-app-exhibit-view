// =============================================================================
// The visitor's page as an embedded component: a host (the Portal, the Hub, a website) mounts it in its
// own page and hands it the collection and product. Same page as index.html shows, no frame.
//
// Its styles are containers.css, scoped to the wrapper class below (vite.config.container.ts), so they
// touch nothing of the host's. Colours and fonts come from the host's theme tokens.
// =============================================================================
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route, UNSAFE_LocationContext, UNSAFE_NavigationContext } from 'react-router-dom';
import { LanguageProvider } from '../i18n';
import { ExhibitPage } from '../pages/ExhibitPage';
import type { SmartLinksContainerProps } from './types';
import './styles.css';

// Its own QueryClient, so its reads never collide with the host's.
const containerQueryClient = new QueryClient();

/**
 * The page reads its context from its router's address, so it gets a MemoryRouter of its own, seeded with
 * what the host handed in. react-router-dom is shared with the host, so the parent's location and
 * navigation context are reset first: otherwise this would be a router inside a router, which throws.
 */
export const PublicContainer: React.FC<SmartLinksContainerProps> = ({ collectionId, appId, productId, proofId, lang, className }) => {
  const initialSearch = new URLSearchParams();
  if (collectionId) initialSearch.set('collectionId', collectionId);
  if (appId) initialSearch.set('appId', appId);
  if (productId) initialSearch.set('productId', productId);
  if (proofId) initialSearch.set('proofId', proofId);
  if (lang) initialSearch.set('lang', lang);
  const address = `/?${initialSearch.toString()}`;

  return (
    <div className={['smartlinks-app-exhibit-view', className].filter(Boolean).join(' ')}>
      <QueryClientProvider client={containerQueryClient}>
        <UNSAFE_LocationContext.Provider value={null as never}>
          <UNSAFE_NavigationContext.Provider value={null as never}>
            {/* Keyed by what it shows: a host that swaps the product gets a fresh page, not a stale address. */}
            <MemoryRouter key={address} initialEntries={[address]}>
              <LanguageProvider>
                <Routes>
                  <Route path="/*" element={<ExhibitPage />} />
                </Routes>
              </LanguageProvider>
            </MemoryRouter>
          </UNSAFE_NavigationContext.Provider>
        </UNSAFE_LocationContext.Provider>
      </QueryClientProvider>
    </div>
  );
};
