// "On show": a few exhibits, as a row to swipe through. Tapping one opens it, by asking the host to "open
// this thing" (so it lands wherever the business has set a product to open). The row ends in "See all"
// where something answers "browse". With nothing on show the panel isn't shown.
//
// Its own settings (all optional): `kind` narrows it to one kind, `count` says how many.
import { ArrowRight } from 'lucide-react';
import { useSomeExhibits } from '../hooks/useExplore';
import { resolveDisplay } from '../lib/display';
import { picturesOf } from '../lib/exhibit';
import { onShow } from '../lib/explore';
import { canOpen, open } from '../lib/host';
import { ExhibitCard, ExhibitCardSkeleton } from '../components/exhibit/ExhibitCard';
import { cn } from '../lib/utils';
import { PanelRow, PanelShell, type PanelTools } from './PanelShell';
import type { PanelProps } from './types';

export interface ExhibitsOnShowProps extends PanelProps {
  /** Only this kind (a value of the kinds facet). */
  kind?: string;
  /** How many to show: 1 to 12. Left out, it follows the panel's size. */
  count?: number;
}

const BY_SIZE = { compact: 4, standard: 6, large: 10 } as const;
// A card in a panel shows a picture and a name: no kind line, no details.
const PLAIN = resolveDisplay([]);
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const Row = ({ props, t, lang, links }: { props: ExhibitsOnShowProps } & PanelTools) => {
  const kind = typeof props.kind === 'string' && props.kind ? props.kind : undefined;
  const wanted = Number(props.count);
  const count = Number.isFinite(wanted) && wanted >= 1 ? Math.min(12, Math.floor(wanted)) : BY_SIZE[props.size ?? 'standard'] ?? BY_SIZE.standard;
  // More than is shown are read: the ones not on show are dropped from what comes back.
  const exhibitsQ = useSomeExhibits(props.collectionId, kind, 24);
  const width = props.size === 'compact' ? 'w-28' : 'w-36';

  if (!props.collectionId || exhibitsQ.isError) return null;
  if (exhibitsQ.isPending) {
    return (
      <div className="flex gap-2.5 overflow-hidden" role="status" aria-label={t('state.loading')}>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className={cn('shrink-0', width)}>
            <ExhibitCardSkeleton small />
          </div>
        ))}
      </div>
    );
  }

  const showing = exhibitsQ.data.filter(onShow);
  // The ones with a picture lead: a row of pictures reads better than a row of blanks.
  const list = [...showing.filter((e) => picturesOf(e).length > 0), ...showing.filter((e) => picturesOf(e).length === 0)].slice(0, count);
  if (list.length === 0) return null;

  // How one is opened: by name where the host can be asked, the ordinary way where it can't, and not at
  // all with no host to ask (then the cards are pictures, not buttons).
  const openOne = links
    ? (id: string) => void open(links, 'item', { product: id })
    : typeof props.onNavigate === 'function'
      ? (id: string) => props.onNavigate!({ productId: id })
      : undefined;

  return (
    <PanelRow>
      {list.map((e) => (
        <li key={e.id} className={cn('shrink-0', width)}>
          <ExhibitCard product={e} settings={PLAIN} lang={lang} t={t} small onOpen={openOne ? () => openOne(e.id) : undefined} />
        </li>
      ))}
      {canOpen(links, 'browse') && (
        <li className={cn('shrink-0', width)}>
          <button
            type="button"
            onClick={() => open(links, 'browse', kind ? { kind } : undefined)}
            className={cn(
              'flex h-full min-h-24 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background p-2 text-xs font-medium text-primary transition-colors hover:border-primary/60',
              FOCUS,
            )}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
              <ArrowRight className="h-5 w-5" aria-hidden />
            </span>
            {t('panel.seeAll')}
          </button>
        </li>
      )}
    </PanelRow>
  );
};

export const ExhibitsOnShow = (props: ExhibitsOnShowProps) => <PanelShell props={props}>{(tools) => <Row props={props} {...tools} />}</PanelShell>;
