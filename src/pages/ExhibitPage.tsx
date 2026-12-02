// The visitor's page for one exhibit. Told which collection and product by the address (as a page) or by
// the host (as an embedded component): the page itself is the same either way.
import { useLocation } from 'react-router-dom';
import { useMemo } from 'react';
import { ImageOff, ScanLine, WifiOff } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { usePersistentQueryParams } from '@/hooks/usePersistentQueryParams';
import { useExhibitPage } from '@/hooks/useExhibitPage';
import { DEFAULT_APP_ID } from '@/lib/display';
import { ExhibitView } from '@/components/exhibit/ExhibitView';

const Message = ({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) => (
  <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-3 px-6 py-12 text-center">
    <div className="text-muted-foreground">{icon}</div>
    <h1 className="m-0 text-xl font-semibold text-foreground">{title}</h1>
    <p className="m-0 text-sm leading-relaxed text-muted-foreground">{body}</p>
    {action}
  </div>
);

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
  const location = useLocation();
  const { persistentQueryParams } = usePersistentQueryParams();
  const { t, lang } = useLanguage();

  const { collectionId, productId, appId } = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return {
      collectionId: params.get('collectionId') || persistentQueryParams.collectionId,
      productId: params.get('productId') || persistentQueryParams.productId,
      appId: params.get('appId') || persistentQueryParams.appId || DEFAULT_APP_ID,
    };
  }, [location.search, persistentQueryParams]);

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
        action={
          <button
            type="button"
            onClick={page.retry}
            className="mt-2 inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t('common.retry')}
          </button>
        }
      />
    );
  }

  return <ExhibitView product={page.product} exhibit={page.exhibit} kindName={page.kindName} fields={page.fields} settings={page.settings} lang={lang} t={t} />;
};
