// The exhibits an exhibit lists (a viewpoint and what you can see from it, a showcase and its objects),
// under the kind's own heading. Drawing only: the page reads them and says what a tap does.
//
// Three ways to draw them, chosen in the kind's display settings:
//   cards   a picture where it has one, otherwise its icon; then its name and short description
//   icons   a small icon, its name and a line of description
//   list    a plain list, one to a row
// A listed exhibit may carry a note from the one listing it ("About 3 miles east"): it sits under its name.
import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import type { ListLayout } from '@/lib/display';
import type { ListedItem } from '@/lib/listed';
import { ExhibitIcon } from '@/components/exhibit/ExhibitIcon';
import { KindIcon } from '@/components/exhibit/KindIcon';
import { cn } from '@/lib/utils';

export interface ListedExhibitsProps {
  heading: string;
  items: ListedItem[];
  layout: ListLayout;
  /** Still being read: the shape of the list is shown. */
  pending?: boolean;
  /** Couldn't be read: a line saying so, with `retry`. */
  failed?: { text: string; retryLabel: string; retry: () => void };
  /** Left out, the cards are not buttons: there is nowhere to open them (the settings screens' preview). */
  onOpen?: (item: ListedItem) => void;
  /** Without its heading: the page has drawn one over it (a card, or a section that folds). */
  bare?: boolean;
}


const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';
const GRID = 'm-0 grid list-none grid-cols-2 gap-3 p-0 @2xl:grid-cols-3 @4xl:grid-cols-4';

/** A card or a row: a button where it opens something, a plain box where it doesn't. */
const Tappable = ({ item, onOpen, className, children }: { item: ListedItem; onOpen?: (item: ListedItem) => void; className: string; children: ReactNode }) =>
  onOpen ? (
    <button type="button" onClick={() => onOpen(item)} className={cn(className, 'transition-colors hover:border-primary/60', FOCUS)}>
      {children}
    </button>
  ) : (
    <div className={className}>{children}</div>
  );

/** Its icon: its own, or its kind's. `size` is for the kind's icon; its own takes the text size around it. */
const Icon = ({ item, size }: { item: ListedItem; size: string }) => (
  <ExhibitIcon classes={item.icon} fallback={<KindIcon name={item.kindIcon} className={size} />} />
);

const Picture = ({ item }: { item: ListedItem }) => <img src={item.picture!.thumbnail} alt="" loading="lazy" className="block h-full w-full object-cover" />;

const PictureCard = ({ item, onOpen }: Pick<ListedExhibitsProps, 'onOpen'> & { item: ListedItem }) => (
  <Tappable item={item} onOpen={onOpen} className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-card p-0 text-left">
    <span className="block aspect-[4/3] w-full overflow-hidden bg-muted">
      {item.picture ? (
        <Picture item={item} />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-primary/10 text-3xl text-primary">
          <Icon item={item} size="h-9 w-9" />
        </span>
      )}
    </span>
    <span className="flex min-w-0 flex-1 flex-col gap-1 p-3">
      <span className="text-sm font-semibold leading-snug text-foreground">{item.name}</span>
      {item.note && <span data-listed-note className="text-xs font-medium leading-snug text-primary">{item.note}</span>}
      {item.description && <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{item.description}</span>}
    </span>
  </Tappable>
);

/** The small square at the start of an icon card or a row: its icon, or its picture where it has no icon. */
const Chip = ({ item, pictureFirst, className }: { item: ListedItem; pictureFirst?: boolean; className: string }) => {
  const picture = item.picture && (pictureFirst || !item.icon);
  return (
    <span className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-lg text-primary', className)}>
      {picture ? <Picture item={item} /> : <Icon item={item} size="h-5 w-5" />}
    </span>
  );
};

const IconCard = ({ item, onOpen }: Pick<ListedExhibitsProps, 'onOpen'> & { item: ListedItem }) => (
  <Tappable item={item} onOpen={onOpen} className="flex h-full w-full flex-col gap-2 rounded-xl border border-border bg-card p-3 text-left">
    <Chip item={item} className="h-10 w-10" />
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="text-sm font-semibold leading-snug text-foreground">{item.name}</span>
      {item.note && <span data-listed-note className="text-xs font-medium leading-snug text-primary">{item.note}</span>}
      {item.description && <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">{item.description}</span>}
    </span>
  </Tappable>
);

const Row = ({ item, onOpen }: Pick<ListedExhibitsProps, 'onOpen'> & { item: ListedItem }) => (
  <Tappable item={item} onOpen={onOpen} className="flex w-full items-center gap-3 rounded-md border border-transparent bg-transparent px-0 py-3 text-left">
    <Chip item={item} pictureFirst className="h-11 w-11" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-sm font-medium text-foreground">{item.name}</span>
      {item.note && <span data-listed-note className="truncate text-xs font-medium text-primary">{item.note}</span>}
      {item.description && <span className="truncate text-sm text-muted-foreground">{item.description}</span>}
    </span>
    {onOpen && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
  </Tappable>
);

const Waiting = ({ layout }: { layout: ListLayout }) =>
  layout === 'list' ? (
    <div className="animate-pulse divide-y divide-border border-y border-border" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <div className="h-11 w-11 rounded-lg bg-muted" />
          <div className="h-3 w-1/2 rounded bg-muted" />
        </div>
      ))}
    </div>
  ) : (
    <div className={cn(GRID, 'animate-pulse')} aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex flex-col gap-2 rounded-xl border border-border p-3">
          <div className={cn('rounded-lg bg-muted', layout === 'cards' ? 'aspect-[4/3] w-full' : 'h-10 w-10')} />
          <div className="h-3 w-3/4 rounded bg-muted" />
          <div className="h-3 w-1/2 rounded bg-muted" />
        </div>
      ))}
    </div>
  );

export const ListedExhibits = ({ heading, items, layout, pending, failed, onOpen, bare }: ListedExhibitsProps) => {
  // Nothing to list (none saved, or none of them on show) is not worth a heading.
  if (!pending && !failed && items.length === 0) return null;
  return (
    <section aria-label={bare ? heading : undefined} aria-labelledby={bare ? undefined : 'exhibit-listed'} className="min-w-0">
      {!bare && (
        <h2 id="exhibit-listed" className="m-0 mb-3 text-xl font-semibold leading-tight text-foreground">
          {heading}
        </h2>
      )}
      {failed ? (
        <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {failed.text}
          <button type="button" onClick={failed.retry} className={cn('rounded font-medium text-primary underline underline-offset-4', FOCUS)}>
            {failed.retryLabel}
          </button>
        </p>
      ) : pending ? (
        <Waiting layout={layout} />
      ) : layout === 'list' ? (
        <ul className="m-0 list-none divide-y divide-border border-y border-border p-0">
          {items.map((item) => (
            <li key={item.id}>
              <Row item={item} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={GRID}>
          {items.map((item) => (
            <li key={item.id} className="min-w-0">
              {layout === 'icons' ? <IconCard item={item} onOpen={onOpen} /> : <PictureCard item={item} onOpen={onOpen} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
