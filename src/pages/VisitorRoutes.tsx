// The visitor's screens, the same whether this is the app's own page or a piece of a host's page:
//   /explore   Explore (everything, by kind, by place)
//   /          one exhibit when the address names a product; Explore for a collection on its own
import { Routes, Route } from 'react-router-dom';
import { useContextParams } from '@/hooks/useContextParams';
import { ExhibitPage } from '@/pages/ExhibitPage';
import { ExplorePage } from '@/pages/ExplorePage';

const Home = () => {
  const { collectionId, productId, params } = useContextParams();
  const link = params.get('link');
  // Asked for by name ("browse", "place"): that is Explore, wherever the host happened to be.
  if (link === 'browse' || link === 'place') return <ExplorePage />;
  if (productId) return <ExhibitPage />;
  // No product: the collection as a whole. With no collection either, the exhibit page says what to do.
  return collectionId ? <ExplorePage /> : <ExhibitPage />;
};

export const VisitorRoutes = () => (
  <Routes>
    <Route path="/explore" element={<ExplorePage />} />
    {/* Anything else, an old or mistyped link included, still shows what its address names. */}
    <Route path="*" element={<Home />} />
  </Routes>
);
