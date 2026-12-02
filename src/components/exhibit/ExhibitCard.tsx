// One exhibit as a card: its picture, name, and the details its kind puts at the top of its page. Used by
// Explore and by the home-page panels. Drawing only.
import { EyeOff } from 'lucide-react';
import { detailsOf, picturesOf, showStateOf, type Detail, type ExhibitProduct } from '@/lib/exhibit';
import type { DisplaySettings } from '@/lib/display';
import type { KindInfo } from '@/lib/explore';
import { showValue } from '@/lib/format';
import { KindIcon } from '@/components/exhibit/KindIcon';
import { cn } from '@/lib/utils';
import type { TranslationKey } from '@/i18n';

interface ExhibitCardProps {
  product: ExhibitProduct;
  kind?: KindInfo;
  /** The kind's display settings: whether the kind is named, and which details lead. */
  settings: DisplaySettings;
  lang: string;
  t: (key: TranslationKey, params?: Record<string, string>) => string;
  /** Left out, the card is not a button: there is nowhere to open it. */
  onOpen?: () => void;
  /** Name the kind on the card. Off where the cards are already all one kind. */
  showKind?: boolean;
  /** A smaller card, for a panel's row. */
  small?: boolean;
  className?: string;
}

export const ExhibitCard = ({ product, kind, settings, lang, t, onOpen, showKind = true, small, className }: ExhibitCardProps) => {
  const name = product.name?.trim() || '';
  const picture = picturesOf(product)[0];
  const details = detailsOf(product, kind?.fields ?? []).filter((d) => !settings.hidden.includes(d.field.key));
  // The same details that sit at the top of its page, as one quiet line.
  const line = settings.featured
    .map((key) => details.find((d) => d.field.key === key))
    .filter((d): d is Detail => !!d)
    .slice(0, 2)
    .map((d) => showValue(d, lang, { yes: t('exhibit.yes'), no: t('exhibit.no') }))
    .filter((shown) => shown.as === 'text')
    .map((shown) => shown.text)
    .join(' · ');
  const away = showStateOf(product) !== 'on_show';

  const body = (
    <>
      <span className={cn('block w-full overflow-hidden bg-muted', small ? 'aspect-square' : 'aspect-[4/3]')}>
        {picture ? (
          <img src={picture.thumbnail} alt="" loading="lazy" className="block h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-muted-foreground">
            <KindIcon name={kind?.icon} className={small ? 'h-6 w-6' : 'h-8 w-8'} />
          </span>
        )}
      </span>
      <span className={cn('flex min-w-0 flex-1 flex-col gap-0.5', small ? 'p-2' : 'p-3')}>
        {showKind && settings.showKind && kind && !small && (
          <span className="text-[0.6875rem] font-medium uppercase tracking-wider text-muted-foreground">{kind.name}</span>
        )}
        <span className={cn('font-semibold leading-snug text-foreground', small ? 'line-clamp-2 text-xs' : 'text-sm')}>{name}</span>
        {line && !small && <span className="truncate text-xs text-muted-foreground">{line}</span>}
        {away && (
          <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
            <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {t('card.notOnShow')}
          </span>
        )}
      </span>
    </>
  );

  const shape = cn('flex h-full w-full flex-col overflow-hidden rounded-lg border border-border bg-card text-left', className);
  if (!onOpen) return <div className={shape}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        shape,
        'p-0 transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
      )}
    >
      {body}
    </button>
  );
};

/** A card's shape while the exhibits are being read. */
export const ExhibitCardSkeleton = ({ small }: { small?: boolean }) => (
  <div className="flex h-full w-full animate-pulse flex-col overflow-hidden rounded-lg border border-border" aria-hidden>
    <div className={cn('w-full bg-muted', small ? 'aspect-square' : 'aspect-[4/3]')} />
    <div className={cn('flex flex-col gap-2', small ? 'p-2' : 'p-3')}>
      <div className="h-3 w-3/4 rounded bg-muted" />
      {!small && <div className="h-3 w-1/2 rounded bg-muted" />}
    </div>
  </div>
);
