// The visitor's page for one exhibit. Told which collection and product by the address (as a page) or by
// the host (as an embedded component): the page itself is the same either way.
import { useMemo } from 'react';
import { ArrowLeft, Camera, Compass, ImageOff, MapPin, ScanLine, WifiOff } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { useContextParams, useOpenExhibit } from '@/hooks/useContextParams';
import { useExhibitPage } from '@/hooks/useExhibitPage';
import { useListed } from '@/hooks/useListed';
import { useGuideContent } from '@/hooks/useGuideContent';
import { resolveDisplay, sectionOn } from '@/lib/display';
import { includesOf, kindOf, listHeadingOf, positionOf, publicFields, showStateOf } from '@/lib/exhibit';
import { exhibitWords } from '@/lib/guideText';
import { canOpen, open, useHost } from '@/lib/host';
import { listedItem, type ListedItem } from '@/lib/listed';
import { includeNotesOf } from '@/lib/rich';
import { cameFrom, forgetCameFrom, rememberCameFrom } from '@/lib/trail';
import { ExhibitView } from '@/components/exhibit/ExhibitView';
import { ActionButton, Message } from '@/components/exhibit/Message';

const Loading = ({ label }: { label: string }) => (
  <div className="mx-auto max-w-2xl animate-pulse space-y-5 px-4 py-6" role="status" aria-label={label}>
    <div className="aspect-[4/3] w-full rounded-lg bg-muted" />
    <div className="h-3 w-24 rounded bg-muted" />
    <div className="h-8 w-3/4 rounded bg-muted" />
    <div className="space-y-2">
      <div className="h-4 w-full rounded bg-muted" />
      <div className="h-4 w-5/6 rounded bg-muted" />
    </div>
  </div>
);

export const ExhibitPage = () => {
  const { collectionId, productId, appId } = useContextParams();
  const { t, lang } = useLanguage();
  const { links } = useHost();
  const openExhibit = useOpenExhibit();

  const page = useExhibitPage(collectionId, productId, appId);

  // The exhibits this one lists (a viewpoint and what you can see from it). Read beside the page, not
  // before it: the exhibit's own facts show at once, and its list fills in under them.
  // A page whose list is switched off doesn't read it.
  const listedOn = sectionOn(page.settings, 'listed');
  const includes = useMemo(() => (page.exhibit && listedOn ? includesOf(page.product) : []), [page.exhibit, page.product, listedOn]);
  const listedQ = useListed(collectionId, includes);
  // What this exhibit says about each one it lists ("About 3 miles east"): true from here only.
  const notes = useMemo(() => includeNotesOf(page.product), [page.product]);
  const items = useMemo(() => (listedQ.data ?? []).map((e) => ({ ...listedItem(e, page.config), note: notes[e.id] })), [listedQ.data, page.config, notes]);

  // Did the visitor get here from another exhibit's list? Then that is the way back.
  const from = useMemo(() => cameFrom(collectionId, productId), [collectionId, productId]);

  // What this page shows, in words, for a guide that talks to the visitor: asked for when the guide needs
  // it, answered from what the page has already read. Only what the page itself shows goes in.
  useGuideContent(() => {
    const shown = page.product;
    if (!collectionId || !productId || page.status !== 'ready' || !shown) return null;
    const ownKind = page.exhibit ? kindOf(shown)?.key : undefined;
    const others = listedQ.data ?? [];
    return exhibitWords({
      product: shown,
      exhibit: page.exhibit,
      kindName: page.kindName,
      fields: page.fields,
      settings: page.settings,
      lang,
      listed:
        others.length > 0
          ? {
              heading: listHeadingOf(page.config, ownKind) ?? t('exhibit.listed'),
              // Each listed exhibit brings the details its own kind puts at the top of a page.
              items: others.map((e) => {
                const key = kindOf(e)?.key;
                const fields = publicFields(page.config, key);
                return { product: e, note: notes[e.id], fields, settings: resolveDisplay(fields, page.display?.defaults, key ? page.display?.kinds?.[key] : undefined) };
              }),
            }
          : undefined,
      words: {
        yes: t('exhibit.yes'),
        no: t('exhibit.no'),
        kind: (name) => t('guide.kind', { name }),
        onShow: t('guide.onShow'),
        notOnShow: t('exhibit.notOnShow'),
        onLoan: t('exhibit.onLoan'),
        gone: t('exhibit.gone'),
        reference: t('exhibit.reference'),
        recording: t('guide.recording'),
        recordingSays: t('guide.recordingSays'),
        compare: (before, after) => t('guide.compare', { before, after }),
        before: t('rich.before'),
        after: t('rich.after'),
      },
    });
  });

  if (!collectionId || !productId) {
    return <Message icon={<ScanLine className="h-10 w-10" aria-hidden />} title={t('state.none.title')} body={t('state.none.body')} />;
  }
  if (page.status === 'loading') return <Loading label={t('state.loading')} />;
  if (page.status === 'not-found') {
    return <Message icon={<ImageOff className="h-10 w-10" aria-hidden />} title={t('state.notFound.title')} body={t('state.notFound.body')} />;
  }
  if (page.status === 'failed' || !page.product) {
    return (
      <Message
        icon={<WifiOff className="h-10 w-10" aria-hidden />}
        title={t('state.failed.title')}
        body={t('state.failed.body')}
        action={<ActionButton onClick={page.retry}>{t('common.retry')}</ActionButton>}
      />
    );
  }

  const product = page.product;

  // Where to go from here, asked of the host by name: it knows whether anything answers. With no map there
  // is no "Find where it is", with no camera view no "See it in the camera view"; with no host that links
  // by name (an older one), there are no buttons at all.
  const kindKey = page.exhibit ? kindOf(product)?.key : undefined;
  const findable = canOpen(links, 'where') && showStateOf(product) === 'on_show';
  const inCamera = page.exhibit && !!positionOf(product) && canOpen(links, 'camera');
  const browsable = canOpen(links, 'browse');
  const actions =
    findable || inCamera || browsable ? (
      <div className="flex flex-wrap gap-2">
        {findable && (
          <ActionButton onClick={() => open(links, 'where', { product: productId })}>
            <MapPin className="h-4 w-4" aria-hidden />
            {t('exhibit.findWhere')}
          </ActionButton>
        )}
        {inCamera && (
          <ActionButton quiet={findable} onClick={() => open(links, 'camera', { product: productId })}>
            <Camera className="h-4 w-4" aria-hidden />
            {t('exhibit.cameraView')}
          </ActionButton>
        )}
        {browsable && (
          <ActionButton quiet onClick={() => open(links, 'browse', kindKey ? { kind: kindKey } : undefined)}>
            <Compass className="h-4 w-4" aria-hidden />
            {kindKey ? t('exhibit.moreOfKind') : t('exhibit.exploreAll')}
          </ActionButton>
        )}
      </div>
    ) : undefined;

  const lead = from ? (
    <button
      type="button"
      onClick={() => {
        forgetCameFrom(collectionId, productId);
        openExhibit(from.id);
      }}
      className="-ml-1 inline-flex min-h-9 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{from.name ? t('exhibit.backTo', { name: from.name }) : t('exhibit.back')}</span>
    </button>
  ) : undefined;

  const listed =
    includes.length > 0
      ? {
          heading: listHeadingOf(page.config, kindKey) ?? t('exhibit.listed'),
          items,
          pending: listedQ.isPending,
          failed: listedQ.isError ? { text: t('exhibit.listFailed'), retryLabel: t('common.retry'), retry: () => void listedQ.refetch() } : undefined,
          onOpen: (item: ListedItem) => {
            rememberCameFrom(collectionId, item.id, { id: productId, name: product.name?.trim() || '' });
            openExhibit(item.id);
          },
        }
      : undefined;

  return (
    <ExhibitView
      product={product}
      exhibit={page.exhibit}
      kindName={page.kindName}
      fields={page.fields}
      settings={page.settings}
      lang={lang}
      t={t}
      actions={actions}
      lead={lead}
      listed={listed}
    />
  );
};
