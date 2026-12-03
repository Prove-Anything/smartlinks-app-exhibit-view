// The exhibits an exhibit lists, read in one go by their ids and put back in the saved order.
// One that no longer exists doesn't come back; one that isn't on show is dropped here.
import { useQuery } from '@tanstack/react-query';
import * as SL from '@proveanything/smartlinks';
import type { ExhibitProduct } from '@/lib/exhibit';
import { useLanguage } from '@/i18n';
import { translateProducts } from '@/lib/content';
import { onShow } from '@/lib/explore';

/** A list longer than this is cut: it is a list on a phone, not a catalogue. */
const MOST_LISTED = 120;
const AT_A_TIME = 60;

export const useListed = (collectionId: string | undefined, ids: string[]) => {
  const { lang } = useLanguage();
  const wanted = ids.slice(0, MOST_LISTED);
  return useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'listed', collectionId, wanted.join('|'), lang],
    queryFn: async (): Promise<ExhibitProduct[]> => {
      const found = new Map<string, ExhibitProduct>();
      for (let i = 0; i < wanted.length; i += AT_A_TIME) {
        const some = wanted.slice(i, i + AT_A_TIME);
        const res = (await SL.products.query(collectionId!, { query: { productIds: some }, page: { limit: some.length, offset: 0 } } as never)) as unknown;
        const items = (Array.isArray(res) ? res : ((res as { items?: unknown[] })?.items ?? [])) as ExhibitProduct[];
        for (const item of items) if (item && typeof item.id === 'string') found.set(item.id, item);
      }
      return translateProducts(collectionId!, lang, wanted.map((id) => found.get(id)).filter((e): e is ExhibitProduct => !!e && onShow(e)));
    },
    enabled: !!collectionId && wanted.length > 0,
    retry: 1,
    staleTime: 60_000,
  });
};
