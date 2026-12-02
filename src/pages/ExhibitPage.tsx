// The visitor's page for one exhibit. Told which collection and product by the address (as a page) or by
// the host (as an embedded component): the page itself is the same either way.
import { Compass, ImageOff, MapPin, ScanLine, WifiOff } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { useContextParams } from '@/hooks/useContextParams';
import { useExhibitPage } from '@/hooks/useExhibitPage';
import { kindOf, showStateOf } from '@/lib/exhibit';
import { canOpen, open, useHost } from '@/lib/host';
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

  const page = useExhibitPage(collectionId, productId, appId);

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

  // Where to go from here, asked of the host by name: it knows whether anything answers. With no map there
  // is no "Find where it is"; with no host that links by name (an older one), there are no buttons at all.
  const kindKey = page.exhibit ? kindOf(page.product)?.key : undefined;
  const findable = canOpen(links, 'where') && showStateOf(page.product) === 'on_show';
  const browsable = canOpen(links, 'browse');
  const actions =
    findable || browsable ? (
      <div className="flex flex-wrap gap-2">
        {findable && (
          <ActionButton onClick={() => open(links, 'where', { product: productId })}>
            <MapPin className="h-4 w-4" aria-hidden />
            {t('exhibit.findWhere')}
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

  return (
    <ExhibitView product={page.product} exhibit={page.exhibit} kindName={page.kindName} fields={page.fields} settings={page.settings} lang={lang} t={t} actions={actions} />
  );
};
