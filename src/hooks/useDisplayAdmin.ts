// What the admin screens read and save.
//
// Reads (signed in): the kinds (Core Exhibits' facet joined to its field lists), the exhibits themselves
// for the preview, and this app's display settings. Saves: this app's own config only, at the collection
// or on one product. Nothing here writes to a product or to Core Exhibits' settings.
import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as SL from '@proveanything/smartlinks';
import {
  EXHIBITS_APP_ID, KIND_FACET, SCHEMA_TYPE, includesOf, isExhibit, kindOf, listHeadingOf, picturesOf, publicFields, showStateOf,
  type ExhibitProduct, type ExhibitsConfig, type FieldDef,
} from '@/lib/exhibit';
import { includeNotesOf } from '@/lib/rich';
import { listedItem, madeUpListed, type ListedItem } from '@/lib/listed';
import type { CollectionDisplayConfig, ExhibitDisplayConfig } from '@/lib/display';
import { isNotFound } from '@/hooks/useExhibitPage';

/** The SDK keeps what it reads for a while. A screen that edits reads what is saved now. */
const forget = (pathPart: string) => {
  try {
    SL.invalidateCache(pathPart);
  } catch {
    /* an SDK without the cache: nothing to forget */
  }
};

async function adminConfig<T extends object>(opts: { collectionId: string; appId: string; productId?: string }): Promise<T> {
  forget(`/app/${encodeURIComponent(opts.appId)}`);
  try {
    return ((await SL.appConfiguration.getConfig({ ...opts, admin: true } as never)) ?? {}) as T;
  } catch (e) {
    // Never saved: that is the default, not an error.
    if (isNotFound(e)) return {} as T;
    throw e;
  }
}

// --- Kinds -------------------------------------------------------------------------------------------

export interface Kind {
  key: string;
  name: string;
  icon?: string;
  /** The fields a visitor may see, in the kind's own order. Private fields never reach these screens. */
  fields: FieldDef[];
  /** Set when exhibits of this kind list others: what the list is called ("What you can see"). */
  listHeading?: string;
}

export interface Wording {
  one: string;
  many: string;
}

const facetKey = (collectionId?: string) => ['smartlinks-app-exhibit-view', 'admin', 'kind-facet', collectionId];
const exhibitsConfigKey = (collectionId?: string) => ['smartlinks-app-exhibit-view', 'admin', 'exhibits-config', collectionId];

/** Every kind of exhibit the collection has, whoever made it, and the business's word for its exhibits. */
export const useKinds = (collectionId: string | undefined) => {
  const facetQ = useQuery({
    queryKey: facetKey(collectionId),
    queryFn: async () => {
      forget(`/facets/${KIND_FACET}`);
      try {
        return (await SL.facets.get(collectionId!, KIND_FACET, { includeValues: true } as never)) as { values?: Array<{ key: string; name: string; icon?: string | null }> };
      } catch (e) {
        // No kind has been added yet.
        if (isNotFound(e)) return null;
        throw e;
      }
    },
    enabled: !!collectionId,
    staleTime: 30_000,
  });
  const configQ = useQuery({
    queryKey: exhibitsConfigKey(collectionId),
    queryFn: () => adminConfig<ExhibitsConfig>({ collectionId: collectionId!, appId: EXHIBITS_APP_ID }),
    enabled: !!collectionId,
    staleTime: 30_000,
  });

  const kinds = useMemo<Kind[]>(
    () =>
      (facetQ.data?.values ?? [])
        .filter((v) => v && typeof v.key === 'string')
        .map((v) => ({
          key: v.key,
          name: v.name || v.key,
          icon: configQ.data?.kinds?.[v.key]?.icon ?? v.icon ?? undefined,
          fields: publicFields(configQ.data, v.key),
          listHeading: listHeadingOf(configQ.data, v.key),
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [facetQ.data, configQ.data],
  );
  const wording = useMemo<Wording>(() => {
    const w = configQ.data?.wording;
    return {
      one: (typeof w?.one === 'string' && w.one.trim()) || 'exhibit',
      many: (typeof w?.many === 'string' && w.many.trim()) || 'exhibits',
    };
  }, [configQ.data]);

  return {
    kinds,
    wording,
    isLoading: facetQ.isPending || configQ.isPending,
    failed: facetQ.isError || configQ.isError,
    retry: () => { void facetQ.refetch(); void configQ.refetch(); },
  };
};

// --- Exhibits, for the preview -------------------------------------------------------------------------

/** The collection's exhibits (the first couple of hundred are plenty to find one to preview with). */
export const useExhibits = (collectionId: string | undefined) =>
  useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'admin', 'exhibits', collectionId],
    queryFn: async (): Promise<ExhibitProduct[]> => {
      const res = (await SL.products.query(collectionId!, { query: { schemaType: [SCHEMA_TYPE] }, page: { limit: 200, offset: 0 } } as never, true)) as unknown;
      const items = Array.isArray(res) ? res : ((res as { items?: unknown[] })?.items ?? []);
      return (items as ExhibitProduct[]).filter(isExhibit);
    },
    enabled: !!collectionId,
    staleTime: 60_000,
  });

/** An exhibit to preview with: one of the kind asked for (any, when none is), with pictures if there is one. */
export const pickSample = (exhibits: ExhibitProduct[] | undefined, kindKey?: string): ExhibitProduct | undefined => {
  const pool = (exhibits ?? []).filter((e) => (kindKey ? kindOf(e)?.key === kindKey : true));
  return pool.find((e) => picturesOf(e).length > 1) ?? pool.find((e) => picturesOf(e).length > 0) ?? pool[0];
};

/**
 * What the preview lists under an exhibit that lists others: the real ones where it has some that are on
 * show, otherwise made-up ones, so the way the list is drawn can be seen either way.
 */
export const previewListed = (sample: ExhibitProduct | undefined, exhibits: ExhibitProduct[] | undefined, kinds: Kind[]): ListedItem[] => {
  const byId = new Map((exhibits ?? []).map((e) => [e.id, e] as const));
  const notes = includeNotesOf(sample);
  const real = includesOf(sample)
    .map((id) => byId.get(id))
    .filter((e): e is ExhibitProduct => !!e && showStateOf(e) === 'on_show')
    .map((e) => ({ ...listedItem(e), kindIcon: kinds.find((k) => k.key === kindOf(e)?.key)?.icon, note: notes[e.id] }));
  return real.length > 0 ? real : madeUpListed();
};

/** Something to show for a detail of a made-up exhibit. A recording or a pair of pictures can't be made up. */
const madeUpValue = (f: FieldDef): unknown => {
  switch (f.type) {
    case 'choice':
      return f.options?.[0] ?? '…';
    case 'timeline':
      return [
        { date: 'A date', title: 'Something that happened', text: 'A line or two about it.' },
        { date: 'A later date', title: 'What came next' },
      ];
    case 'quote':
      return { text: 'Something said about it goes here.', by: 'Who said it' };
    case 'facts':
      return ['A short fact goes here.', 'And another.'];
    case 'audio':
    case 'compare':
      return undefined;
    default:
      return '…';
  }
};

/** A made-up exhibit of a kind that has none yet, so its settings can still be seen at work. */
export const madeUpExhibit = (kind: Kind): ExhibitProduct => ({
  id: 'example',
  name: 'Example',
  description: 'The short description goes here: a sentence or two about it.',
  schemaType: SCHEMA_TYPE,
  facets: { [KIND_FACET]: [kind.key] },
  data: {
    oneOfAKind: true,
    exhibit: { statusKind: 'on_show', ref: '0001', details: Object.fromEntries(kind.fields.map((f) => [f.key, madeUpValue(f)])) },
  },
});

export const useAdminProduct = (collectionId: string | undefined, productId: string | undefined) =>
  useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'admin', 'product', collectionId, productId],
    queryFn: async () => {
      // Its facts may have been changed a moment ago, on the Overview screen next door.
      forget(`/products/${encodeURIComponent(productId!)}`);
      return (await SL.products.get(collectionId!, productId!, true)) as unknown as ExhibitProduct;
    },
    enabled: !!collectionId && !!productId,
    retry: (count, e) => !isNotFound(e) && count < 2,
    staleTime: 30_000,
  });

// --- This app's settings -----------------------------------------------------------------------------

const collectionKey = (collectionId?: string, appId?: string) => ['smartlinks-app-exhibit-view', 'admin', 'display', collectionId, appId];
const exhibitKey = (collectionId?: string, appId?: string, productId?: string) => ['smartlinks-app-exhibit-view', 'admin', 'display', collectionId, appId, productId];

export const useCollectionDisplay = (collectionId: string | undefined, appId: string) =>
  useQuery({
    queryKey: collectionKey(collectionId, appId),
    queryFn: () => adminConfig<CollectionDisplayConfig>({ collectionId: collectionId!, appId }),
    enabled: !!collectionId,
    staleTime: 30_000,
  });

export const useSaveCollectionDisplay = (collectionId: string | undefined, appId: string) => {
  const qc = useQueryClient();
  return useMutation({
    /** A function of what is saved NOW, so two people editing different kinds don't undo each other. */
    mutationFn: async (change: (current: CollectionDisplayConfig) => CollectionDisplayConfig) => {
      if (!collectionId) throw new Error('No collection');
      const current = await adminConfig<CollectionDisplayConfig>({ collectionId, appId });
      const config = change(current);
      await SL.appConfiguration.setConfig({ collectionId, appId, admin: true, config } as never);
      return config;
    },
    onSuccess: (config) => qc.setQueryData(collectionKey(collectionId, appId), config),
  });
};

export const useExhibitDisplay = (collectionId: string | undefined, appId: string, productId: string | undefined) =>
  useQuery({
    queryKey: exhibitKey(collectionId, appId, productId),
    queryFn: () => adminConfig<ExhibitDisplayConfig>({ collectionId: collectionId!, appId, productId: productId! }),
    enabled: !!collectionId && !!productId,
    staleTime: 30_000,
  });

export const useSaveExhibitDisplay = (collectionId: string | undefined, appId: string, productId: string | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (change: (current: ExhibitDisplayConfig) => ExhibitDisplayConfig) => {
      if (!collectionId || !productId) throw new Error('No exhibit');
      const current = await adminConfig<ExhibitDisplayConfig>({ collectionId, appId, productId });
      const config = change(current);
      await SL.appConfiguration.setConfig({ collectionId, appId, productId, admin: true, config } as never);
      return config;
    },
    onSuccess: (config) => qc.setQueryData(exhibitKey(collectionId, appId, productId), config),
  });
};
