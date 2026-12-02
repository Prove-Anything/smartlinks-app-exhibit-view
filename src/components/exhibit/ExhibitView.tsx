// =============================================================================
// One exhibit, as a visitor sees it. Drawing only: everything it shows is handed in, so the visitor's
// page and the admin screen's preview are the same component.
//
// It is sized by its own box, not the window (container queries), so it lays out the same in a phone
// frame, in a host's page and on its own.
// =============================================================================
import type { ReactNode } from 'react';
import { EyeOff, ExternalLink } from 'lucide-react';
import { detailsOf, picturesOf, refOf, showStateOf, type Detail, type ExhibitProduct, type FieldDef } from '@/lib/exhibit';
import type { DisplaySettings } from '@/lib/display';
import { showValue } from '@/lib/format';
import { Pictures } from '@/components/exhibit/Pictures';
import { ListedExhibits, type ListedExhibitsProps } from '@/components/exhibit/ListedExhibits';
import { cn } from '@/lib/utils';
import type { TranslationKey } from '@/i18n';

export interface ExhibitViewProps {
  product: ExhibitProduct;
  /** False for a product that isn't an exhibit: a plain page, with no details and no status line. */
  exhibit: boolean;
  kindName?: string;
  /** The kind's fields a visitor may see, in the kind's own order. */
  fields: FieldDef[];
  settings: DisplaySettings;
  lang: string;
  t: (key: TranslationKey, params?: Record<string, string>) => string;
  /** Buttons that lead on from this exhibit (find it, see more like it), under the description. */
  actions?: ReactNode;
  /** Above everything: the way back to where the visitor came from. */
  lead?: ReactNode;
  /** The exhibits this one lists, drawn under its own facts. How they are drawn is `settings.listLayout`. */
  listed?: Omit<ListedExhibitsProps, 'layout'>;
  className?: string;
}

const Value = ({ detail, lang, t }: { detail: Detail; lang: string; t: ExhibitViewProps['t'] }) => {
  const shown = showValue(detail, lang, { yes: t('exhibit.yes'), no: t('exhibit.no') });
  if (shown.as === 'link') {
    return (
      <a href={shown.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-primary underline underline-offset-4">
        {shown.text}
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
      </a>
    );
  }
  return <span className={shown.as === 'lines' ? 'whitespace-pre-line' : undefined}>{shown.text}</span>;
};

export const ExhibitView = ({ product, exhibit, kindName, fields, settings, lang, t, actions, lead, listed, className }: ExhibitViewProps) => {
  const name = product.name?.trim() || '';
  const description = typeof product.description === 'string' ? product.description.trim() : '';
  const pictures = picturesOf(product);

  const details = exhibit ? detailsOf(product, fields).filter((d) => !settings.hidden.includes(d.field.key)) : [];
  // The details at the top come in the order they were chosen in; the rest keep the kind's own order.
  const top = settings.featured.map((key) => details.find((d) => d.field.key === key)).filter((d): d is Detail => !!d);
  const rest = details.filter((d) => !top.includes(d));
  const ref = exhibit && settings.showRef ? refOf(product) : undefined;

  const state = exhibit ? showStateOf(product) : 'on_show';
  const notOnShow = state === 'on_show' ? null : state === 'on_loan' ? t('exhibit.onLoan') : state === 'gone' ? t('exhibit.gone') : t('exhibit.notOnShow');

  const textFirst = settings.layout === 'text-first';
  const hasPictures = pictures.length > 0;
  const hasList = rest.length > 0 || !!ref;
  // The way back and the listed exhibits sit in the same column as the rest of the page.
  const column = cn('mx-auto px-4 @3xl:px-8', hasPictures ? 'max-w-5xl' : 'max-w-2xl');

  return (
    <article className={cn('@container w-full text-foreground', className)}>
      {lead && <div className={cn(column, 'pt-4')}>{lead}</div>}
      <div
        className={cn(
          'mx-auto grid gap-6 px-4 py-6 @3xl:gap-x-10 @3xl:px-8 @3xl:py-10',
          hasPictures ? 'max-w-5xl @3xl:grid-cols-2 @3xl:grid-rows-[auto_1fr]' : 'max-w-2xl',
        )}
      >
        {hasPictures && (
          <Pictures
            pictures={pictures}
            gallery={settings.showGallery}
            name={name}
            words={{
              pictureOf: (n, total) => t('exhibit.pictureOf', { n: String(n), total: String(total) }),
              showPicture: (n) => t('exhibit.showPicture', { n: String(n) }),
            }}
            className={cn('@3xl:row-span-2 @3xl:row-start-1', textFirst ? 'order-2 @3xl:col-start-2' : 'order-1 @3xl:col-start-1')}
          />
        )}

        <header className={cn('flex min-w-0 flex-col gap-4', hasPictures && (textFirst ? 'order-1 @3xl:col-start-1 @3xl:row-start-1' : 'order-2 @3xl:col-start-2 @3xl:row-start-1'))}>
          <div className="flex flex-col gap-1.5">
            {exhibit && settings.showKind && kindName && (
              <p className="m-0 text-xs font-medium uppercase tracking-wider text-muted-foreground">{kindName}</p>
            )}
            {name && <h1 className="m-0 text-balance text-3xl font-semibold leading-tight @3xl:text-4xl">{name}</h1>}
            {notOnShow && (
              <p className="m-0 flex items-center gap-1.5 text-sm text-muted-foreground">
                <EyeOff className="h-4 w-4 shrink-0" aria-hidden />
                {notOnShow}
              </p>
            )}
          </div>

          {top.length > 0 && (
            <dl className={cn('m-0 grid gap-x-6 gap-y-4', top.length > 1 && 'grid-cols-2')}>
              {top.map((d) => (
                <div key={d.field.key} className="min-w-0">
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">{d.field.label}</dt>
                  <dd className="m-0 mt-0.5 break-words text-lg font-medium leading-snug">
                    <Value detail={d} lang={lang} t={t} />
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {description && <p className="m-0 whitespace-pre-line text-base leading-relaxed">{description}</p>}

          {actions}
        </header>

        {hasList && (
          <section
            aria-labelledby="exhibit-details"
            className={cn('min-w-0', hasPictures && (textFirst ? 'order-3 @3xl:col-start-1 @3xl:row-start-2' : 'order-3 @3xl:col-start-2 @3xl:row-start-2'))}
          >
            <h2 id="exhibit-details" className="m-0 mb-1 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t('exhibit.details')}
            </h2>
            <dl className="m-0 divide-y divide-border border-y border-border">
              {rest.map((d) => (
                <div key={d.field.key} className="grid grid-cols-[minmax(6.5rem,36%)_1fr] gap-x-4 py-2.5 text-sm">
                  <dt className="text-muted-foreground">{d.field.label}</dt>
                  <dd className="m-0 min-w-0 break-words">
                    <Value detail={d} lang={lang} t={t} />
                  </dd>
                </div>
              ))}
              {ref && (
                <div className="grid grid-cols-[minmax(6.5rem,36%)_1fr] gap-x-4 py-2.5 text-sm">
                  <dt className="text-muted-foreground">{t('exhibit.reference')}</dt>
                  <dd className="m-0 min-w-0 break-words">{ref}</dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </div>
      {listed && (
        <div className={cn(column, 'pb-8 empty:hidden')}>
          <ListedExhibits {...listed} layout={settings.listLayout} />
        </div>
      )}
    </article>
  );
};
