// What Explore and the home-page panels read, all without sign-in:
//   the exhibits, the kinds (names from the facet, icons and fields from Core Exhibits), this app's
//   display settings, the places, and what is in a place.
// Only the exhibits are needed to draw anything. If the kinds, the settings or the places can't be read,
// Explore still shows the exhibits, without what couldn't be read.
import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import * as SL from '@proveanything/smartlinks';
import { KIND_FACET, PLACE_TYPE, SCHEMA_TYPE, isExhibit, publicFields, type ExhibitProduct } from '@/lib/exhibit';
import type { CollectionDisplayConfig } from '@/lib/display';
import type { KindInfo, Place } from '@/lib/explore';
import { configOrEmpty, exhibitsConfigIn, isNotFound } from '@/hooks/useExhibitPage';
import { useLanguage } from '@/i18n';
import { translateNames, translateProducts, translateTexts } from '@/lib/content';

const PAGE = 200;
/** Explore reads this many exhibits and filters them itself. Past it, it says there are more than it shows. */
export const MOST_EXHIBITS = 600;

interface QueryPage {
  items: ExhibitProduct[];
  hasMore: boolean;
}

/** One page of exhibits. `query` narrows it (a kind, some ids). */
export async function exhibitsPage(collectionId: string, query: Record<string, unknown>, limit: number, offset = 0): Promise<QueryPage> {
  const res = (await SL.products.query(collectionId, { query: { schemaType: [SCHEMA_TYPE], ...query }, page: { limit, offset } } as never)) as unknown;
  const items = (Array.isArray(res) ? res : ((res as { items?: unknown[] })?.items ?? [])) as ExhibitProduct[];
  const hasMore = !Array.isArray(res) && items.length > 0 && !!(res as { page?: { hasMore?: boolean } })?.page?.hasMore;
  return { items: items.filter(isExhibit), hasMore };
}

/** Every exhibit, up to MOST_EXHIBITS. `more` says the collection has more than that. */
export const useAllExhibits = (collectionId: string | undefined) => {
  const { lang } = useLanguage();
  return useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'explore', 'exhibits', collectionId, lang],
    queryFn: async () => {
      const exhibits: ExhibitProduct[] = [];
      let more = true;
      for (let offset = 0; more && offset < MOST_EXHIBITS; offset += PAGE) {
        const page = await exhibitsPage(collectionId!, {}, PAGE, offset);
        exhibits.push(...page.items);
        more = page.hasMore;
      }
      return { exhibits: await translateProducts(collectionId!, lang, exhibits), more };
    },
    enabled: !!collectionId,
    retry: 1,
    staleTime: 60_000,
  });
};

/** A few exhibits for a panel: one page, narrowed to a kind when asked. */
export const useSomeExhibits = (collectionId: string | undefined, kindKey: string | undefined, limit: number) => {
  const { lang } = useLanguage();
  return useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'panel', 'exhibits', collectionId, kindKey ?? null, limit, lang],
    queryFn: async () => translateProducts(collectionId!, lang, (await exhibitsPage(collectionId!, kindKey ? { facetEquals: { [KIND_FACET]: kindKey } } : {}, limit)).items),
    enabled: !!collectionId,
    retry: 1,
    staleTime: 60_000,
  });
};

/** The kinds, by name. An empty list when none has been added, or when they can't be read. */
export function useKindsPublic(collectionId: string | undefined) {
  const { lang } = useLanguage();
  const valuesQ = useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'kinds', collectionId, lang],
    queryFn: async () => {
      try {
        const res = (await SL.facets.publicListValues(collectionId!, KIND_FACET)) as { items?: Array<{ key?: string; name?: string; icon?: string | null }> } | undefined;
        return await translateNames(collectionId!, lang, res?.items ?? [], 'kind-name');
      } catch (e) {
        // No kind has been added yet.
        if (isNotFound(e)) return [];
        throw e;
      }
    },
    enabled: !!collectionId,
    retry: 1,
    staleTime: 5 * 60_000,
  });
  // The same read (and the same cache) as the exhibit's own page.
  const configQ = useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'exhibits-config', collectionId, lang],
    queryFn: () => exhibitsConfigIn(collectionId!, lang),
    enabled: !!collectionId,
    retry: 1,
    staleTime: 60_000,
  });

  const kinds = useMemo<KindInfo[]>(
    () =>
      (valuesQ.data ?? [])
        .filter((v): v is { key: string; name?: string; icon?: string | null } => !!v && typeof v.key === 'string' && !!v.key)
        // A kind with no name can't be shown: its key is never put on screen.
        .filter((v) => typeof v.name === 'string' && !!v.name.trim())
        .map((v) => ({
          key: v.key,
          name: v.name!.trim(),
          icon: configQ.data?.kinds?.[v.key]?.icon ?? v.icon ?? undefined,
          fields: publicFields(configQ.data, v.key),
        })),
    [valuesQ.data, configQ.data],
  );
  return { kinds, isPending: valuesQ.isPending || configQ.isPending };
}

/** This app's settings for the collection: what a card shows follows each kind's display settings. */
export const useDisplayPublic = (collectionId: string | undefined, appId: string) =>
  useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'display', collectionId, appId],
    queryFn: () => configOrEmpty<CollectionDisplayConfig>({ collectionId: collectionId!, appId }),
    enabled: !!collectionId,
    retry: 1,
    staleTime: 60_000,
  });

/** How many exhibits each kind has, or null when that can't be asked (then every kind is offered). */
export const useKindCounts = (collectionId: string | undefined) =>
  useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'kind-counts', collectionId],
    queryFn: async (): Promise<Record<string, number> | null> => {
      try {
        const res = (await SL.facets.publicQuery(collectionId!, { facetKeys: [KIND_FACET], query: { schemaType: [SCHEMA_TYPE] } } as never)) as
          | { buckets?: Array<{ facetKey?: string; valueKey?: string; count?: number }> }
          | undefined;
        if (!Array.isArray(res?.buckets)) return null;
        const counts: Record<string, number> = {};
        for (const b of res.buckets) if (b?.facetKey === KIND_FACET && typeof b.valueKey === 'string') counts[b.valueKey] = Number(b.count) || 0;
        return counts;
      } catch {
        return null;
      }
    },
    enabled: !!collectionId,
    retry: 0,
    staleTime: 5 * 60_000,
  });

/** The places a visitor may see. An empty list when there are none, or when they can't be read. */
export const usePlaces = (collectionId: string | undefined) => {
  const { lang } = useLanguage();
  return useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'places', collectionId, lang],
    queryFn: async (): Promise<Place[]> => {
      const res = (await SL.containers.publicList(collectionId!, { containerType: PLACE_TYPE, limit: 500 } as never)) as
        | { containers?: Array<{ id?: string; containerType?: string; name?: string; ref?: string; description?: string; parentContainerId?: string; deletedAt?: unknown }> }
        | undefined;
      const places = (res?.containers ?? [])
        .filter((c) => !!c && typeof c.id === 'string' && c.containerType === PLACE_TYPE && !c.deletedAt)
        .map((c) => ({
          id: c.id!,
          // Its name, or the business's own label for it. Never its id.
          name: (typeof c.name === 'string' && c.name.trim()) || (typeof c.ref === 'string' && c.ref.trim()) || '',
          description: typeof c.description === 'string' && c.description.trim() ? c.description.trim() : undefined,
          parentId: typeof c.parentContainerId === 'string' && c.parentContainerId ? c.parentContainerId : undefined,
        }))
        .filter((p) => !!p.name);
      const named = await translateNames(collectionId!, lang, places, 'place-name');
      const words = await translateTexts(collectionId!, lang, named.map((p) => p.description ?? ''), 'place-description');
      return named.map((p) => (p.description ? { ...p, description: words.get(p.description) ?? p.description } : p));
    },
    enabled: !!collectionId,
    retry: 1,
    staleTime: 5 * 60_000,
  });
};

/** The ids of the products in these places (a place and the places inside it). */
export function usePlaceProductIds(collectionId: string | undefined, placeIds: string[]) {
  const results = useQueries({
    queries: placeIds.map((id) => ({
      queryKey: ['smartlinks-app-exhibit-view', 'place-items', collectionId, id],
      queryFn: async (): Promise<string[]> => {
        const res = (await SL.containers.publicListItems(collectionId!, id, { limit: 500 })) as { items?: Array<{ productId?: string; removedAt?: unknown }> } | undefined;
        return (res?.items ?? []).filter((i) => !!i && !i.removedAt && typeof i.productId === 'string').map((i) => i.productId!);
      },
      enabled: !!collectionId,
      retry: 1,
      staleTime: 60_000,
    })),
  });
  const key = results.map((r) => r.dataUpdatedAt).join('|');
  const ids = useMemo(
    () => new Set(results.flatMap((r) => r.data ?? [])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return {
    ids,
    isPending: results.some((r) => r.isPending),
    // The place asked for is the first: if that one can't be read, the view has nothing to show.
    failed: results.length > 0 && results[0].isError,
    notFound: results.length > 0 && results[0].isError && isNotFound(results[0].error),
    retry: () => results.forEach((r) => r.isError && void r.refetch()),
  };
}
