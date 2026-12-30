// Everything the visitor's page reads, all without sign-in:
//   the product, Core Exhibits' field lists, the kind's name, and this app's display settings
//   (the collection's, then the exhibit's own).
// Only the product is needed to draw a page. If any of the rest can't be read, the page still shows,
// with the built-in settings and without what couldn't be labelled.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import * as SL from '@proveanything/smartlinks';
import { EXHIBITS_APP_ID, KIND_FACET, isExhibit, kindOf, publicFields, type ExhibitProduct, type ExhibitsConfig, type FieldDef } from '@/lib/exhibit';
import { useLanguage } from '@/i18n';
import { translateKindFields, translateProducts, translateTexts } from '@/lib/content';
import { resolveDisplay, type CollectionDisplayConfig, type DisplaySettings, type ExhibitDisplayConfig } from '@/lib/display';

const statusOf = (e: unknown): number | undefined => {
  const o = e as { statusCode?: number; status?: number; code?: number } | null;
  return o?.statusCode ?? o?.status ?? (typeof o?.code === 'number' ? o.code : undefined);
};
export const isNotFound = (e: unknown): boolean => statusOf(e) === 404;

/** A config nobody has saved yet is the default, not an error. */
export async function configOrEmpty<T extends object>(opts: { collectionId: string; appId: string; productId?: string }): Promise<T> {
  try {
    return ((await SL.appConfiguration.getConfig(opts)) ?? {}) as T;
  } catch (e) {
    if (isNotFound(e)) return {} as T;
    throw e;
  }
}

/** Core Exhibits' settings, with each kind's labels and list heading in the visitor's language. */
export async function exhibitsConfigIn(collectionId: string, lang: string): Promise<ExhibitsConfig> {
  const config = await configOrEmpty<ExhibitsConfig>({ collectionId, appId: EXHIBITS_APP_ID });
  const kinds = await translateKindFields(collectionId, lang, config.kinds);
  return kinds ? { ...config, kinds } : config;
}

export interface ExhibitPage {
  status: 'loading' | 'not-found' | 'failed' | 'ready';
  retry: () => void;
  product?: ExhibitProduct;
  exhibit: boolean;
  kindName?: string;
  fields: FieldDef[];
  settings: DisplaySettings;
  /** Core Exhibits' settings, when they could be read: each kind's icon and the heading for its lists. */
  config?: ExhibitsConfig;
  /** This collection's display settings, when they could be read: how each kind's exhibits are shown. */
  display?: CollectionDisplayConfig;
}

export function useExhibitPage(collectionId: string | undefined, productId: string | undefined, appId: string): ExhibitPage {
  const { lang } = useLanguage();
  const on = !!collectionId && !!productId;

  const productQ = useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'product', collectionId, productId, lang],
    queryFn: async () => {
      const found = (await SL.products.get(productId!, { collectionId: collectionId! })) as unknown as ExhibitProduct;
      return (await translateProducts(collectionId!, lang, [found]))[0];
    },
    enabled: on,
    retry: (count, e) => !isNotFound(e) && count < 2,
    staleTime: 60_000,
  });

  const product = productQ.data;
  const exhibit = isExhibit(product);
  const kind = kindOf(product);

  // The settings are read alongside the product, not after it: one round of waiting, not two.
  const fieldsQ = useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'exhibits-config', collectionId, lang],
    queryFn: () => exhibitsConfigIn(collectionId!, lang),
    enabled: on,
    retry: 1,
    staleTime: 60_000,
  });
  const collectionQ = useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'display', collectionId, appId],
    queryFn: () => configOrEmpty<CollectionDisplayConfig>({ collectionId: collectionId!, appId }),
    enabled: on,
    retry: 1,
    staleTime: 60_000,
  });
  const ownQ = useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'display', collectionId, appId, productId],
    queryFn: () => configOrEmpty<ExhibitDisplayConfig>({ collectionId: collectionId!, appId, productId: productId! }),
    enabled: on,
    retry: 1,
    staleTime: 60_000,
  });
  // The kind's name, when the product read gave only its key.
  const kindNameQ = useQuery({
    queryKey: ['smartlinks-app-exhibit-view', 'kind-name', collectionId, kind?.key, lang],
    queryFn: async () => {
      const name = kind!.name ?? ((await SL.facets.getValue(kind!.key, { collectionId: collectionId!, facetKey: KIND_FACET })) as { item?: { name?: string } } | undefined)?.item?.name;
      return name ? ((await translateTexts(collectionId!, lang, [name], 'kind-name')).get(name) ?? name) : null;
    },
    enabled: on && exhibit && !!kind,
    retry: 1,
    staleTime: 5 * 60_000,
  });

  const fields = useMemo(() => (exhibit ? publicFields(fieldsQ.data, kind?.key) : []), [exhibit, fieldsQ.data, kind?.key]);
  const settings = useMemo(
    () => resolveDisplay(fields, collectionQ.data?.defaults, kind ? collectionQ.data?.kinds?.[kind.key] : undefined, ownQ.data?.display),
    [fields, collectionQ.data, ownQ.data, kind],
  );

  const waiting = productQ.isPending || fieldsQ.isPending || collectionQ.isPending || ownQ.isPending || (kindNameQ.isPending && kindNameQ.fetchStatus !== 'idle');
  const status: ExhibitPage['status'] = !on
    ? 'ready'
    : productQ.isError
      ? isNotFound(productQ.error) ? 'not-found' : 'failed'
      : waiting
        ? 'loading'
        : 'ready';

  return {
    status,
    retry: () => {
      void productQ.refetch();
      if (fieldsQ.isError) void fieldsQ.refetch();
      if (collectionQ.isError) void collectionQ.refetch();
      if (ownQ.isError) void ownQ.refetch();
    },
    product,
    exhibit,
    kindName: kindNameQ.data ?? kind?.name ?? undefined,
    fields,
    settings,
    config: fieldsQ.data,
    display: collectionQ.data,
  };
}
