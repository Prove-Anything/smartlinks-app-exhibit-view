// "Explore by kind": a strip of the kinds that have something in them. Tapping one opens Explore narrowed
// to it, by asking the host for "browse" (never by naming an app). Where nothing answers "browse", or the
// host can't be asked, the strip isn't shown: buttons that go nowhere help no one.
import { Compass } from 'lucide-react';
import { useKindCounts, useKindsPublic } from '../hooks/useExplore';
import { canOpen, open } from '../lib/host';
import { KindIcon } from '../components/exhibit/KindIcon';
import { cn } from '../lib/utils';
import { PanelRow, PanelShell, type PanelTools } from './PanelShell';
import type { PanelProps } from './types';

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const Strip = ({ props, t, links }: { props: PanelProps } & PanelTools) => {
  const { kinds, isPending } = useKindsPublic(props.collectionId);
  const countsQ = useKindCounts(props.collectionId);
  const compact = props.size === 'compact';

  if (!props.collectionId || !canOpen(links, 'browse')) return null;
  if (isPending || countsQ.isPending) {
    return (
      <div className="flex gap-2.5 overflow-hidden" role="status" aria-label={t('state.loading')}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={cn('shrink-0 animate-pulse rounded-lg bg-muted', compact ? 'h-9 w-24 rounded-full' : 'h-20 w-24')} />
        ))}
      </div>
    );
  }
  // A kind with nothing in it isn't offered. When that can't be asked, every kind is.
  const offered = kinds.filter((k) => !countsQ.data || (countsQ.data[k.key] ?? 0) > 0);
  if (offered.length === 0) return null;

  const tile = (key: string, icon: React.ReactNode, name: string, onClick: () => void) => (
    <li key={key} className="shrink-0">
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'border border-border bg-card text-foreground transition-colors hover:border-primary/60',
          FOCUS,
          compact
            ? 'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm'
            : 'flex h-full w-24 flex-col items-center gap-1.5 rounded-lg px-2 py-2.5 text-center',
        )}
      >
        <span className={cn('flex shrink-0 items-center justify-center text-primary', !compact && 'h-9 w-9 rounded-full bg-primary/10')}>{icon}</span>
        <span className={cn(compact ? 'whitespace-nowrap' : 'line-clamp-2 text-xs font-medium leading-tight')}>{name}</span>
      </button>
    </li>
  );
  const size = compact ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <PanelRow label={t('explore.kinds')}>
      {offered.map((k) => tile(k.key, <KindIcon name={k.icon} className={size} />, k.name, () => open(links, 'browse', { kind: k.key })))}
      {tile('everything', <Compass className={size} aria-hidden />, t('explore.everything'), () => open(links, 'browse'))}
    </PanelRow>
  );
};

export const ExploreByKind = (props: PanelProps) => <PanelShell props={props}>{(tools) => <Strip props={props} {...tools} />}</PanelShell>;
