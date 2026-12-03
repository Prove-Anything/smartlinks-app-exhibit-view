// =============================================================================
// The sections of an exhibit's page, drawn the way the settings say the page is read:
//
//   scroll   one page, top to bottom
//   jump     one page, with the sections' names at the top to jump to
//   cards    one section at a time: numbered steps, Next and Back, or a swipe
//   fold     each section under its name, opened with a tap
//
// Drawing only. A section with nothing in it is never handed in, so no heading stands over nothing.
// The buttons that lead on (`plain`) are never folded away or made a card: they stay in view.
// =============================================================================
import { useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Mode, SectionId } from '@/lib/display';
import { cn } from '@/lib/utils';

export interface Block {
  id: SectionId;
  /** Its name: what the jump bar, a card or a fold calls it. */
  label: string;
  /** On a plain page, the small heading over it. Most sections have none there. */
  small?: string;
  /** Never folded or made a card (the buttons that lead on). */
  plain?: boolean;
  /** Draws its own heading when it isn't asked to go without (the exhibits it lists). */
  own?: boolean;
  /** `bare`: without a heading of its own, because one is drawn over it. */
  render: (bare: boolean) => ReactNode;
}

export interface SectionWords {
  onThisPage: string;
  next: (name: string) => string;
  back: string;
  step: (n: number, total: number) => string;
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';
const SMALL = 'm-0 mb-1 text-sm font-semibold uppercase tracking-wider text-muted-foreground';
const BIG = 'm-0 mb-3 text-xl font-semibold leading-tight text-foreground';

const Scroll = ({ blocks }: { blocks: Block[] }) => (
  <>
    {blocks.map((b) => (
      <section key={b.id} data-section={b.id} className="min-w-0">
        {b.small && <h2 className={SMALL}>{b.small}</h2>}
        {b.render(false)}
      </section>
    ))}
  </>
);

const Jump = ({ blocks, words }: { blocks: Block[]; words: SectionWords }) => {
  const at = useRef(new Map<SectionId, HTMLElement>());
  const named = blocks.filter((b) => !b.plain);
  return (
    <>
      {named.length > 1 && (
        <nav aria-label={words.onThisPage} data-section-jump>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {named.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => at.current.get(b.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className={cn('inline-flex min-h-9 items-center rounded-full border border-primary/40 bg-primary/5 px-3.5 text-sm font-medium text-primary hover:bg-primary/10', FOCUS)}
                >
                  {b.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {blocks.map((b) => (
        <section
          key={b.id}
          data-section={b.id}
          ref={(el) => {
            if (el) at.current.set(b.id, el);
            else at.current.delete(b.id);
          }}
          className="min-w-0 scroll-mt-4"
        >
          {!b.plain && !b.own && <h2 className={BIG}>{b.label}</h2>}
          {b.render(false)}
        </section>
      ))}
    </>
  );
};

const Cards = ({ blocks, words }: { blocks: Block[]; words: SectionWords }) => {
  const deck = blocks.filter((b) => !b.plain);
  const [picked, setPicked] = useState(0);
  const at = Math.min(picked, Math.max(deck.length - 1, 0));
  const touch = useRef<{ x: number; y: number } | null>(null);

  // The buttons that lead on stay in view: over the cards, unless they were put after every section.
  const lastCard = blocks.reduce((last, b, i) => (b.plain ? last : i), -1);
  const before = blocks.filter((b, i) => b.plain && i < lastCard);
  const after = blocks.filter((b, i) => b.plain && i > lastCard);

  const go = (to: number) => setPicked(Math.max(0, Math.min(deck.length - 1, to)));
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch.current = t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const from = touch.current;
    const t = e.changedTouches[0];
    touch.current = null;
    if (!from || !t) return;
    const dx = t.clientX - from.x;
    const dy = t.clientY - from.y;
    // A sideways swipe, not a scroll that drifted.
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
  };

  const current = deck[at];
  return (
    <>
      {before.map((b) => (
        <div key={b.id} data-section={b.id}>{b.render(false)}</div>
      ))}
      {current && (
        <section data-section-deck className="min-w-0" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {deck.length > 1 && (
            <ol className="m-0 mb-3 flex list-none flex-wrap gap-2 p-0">
              {deck.map((b, i) => {
                const on = i === at;
                return (
                  <li key={b.id}>
                    <button
                      type="button"
                      aria-current={on ? 'step' : undefined}
                      onClick={() => go(i)}
                      className={cn(
                        'inline-flex min-h-9 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 text-sm font-medium transition-colors',
                        on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground hover:border-primary/60',
                        FOCUS,
                      )}
                    >
                      <span className={cn('flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold', on ? 'bg-primary-foreground/20' : 'bg-muted text-muted-foreground')}>
                        {i + 1}
                      </span>
                      {b.label}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <div data-section={current.id} className="rounded-xl border border-border bg-card p-4 @3xl:p-5" aria-live="polite">
            <h2 className={BIG}>{current.label}</h2>
            {current.render(true)}
          </div>
          {deck.length > 1 && (
            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => go(at - 1)}
                disabled={at === 0}
                className={cn('inline-flex h-10 items-center gap-1 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:border-primary/60 disabled:invisible', FOCUS)}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                {words.back}
              </button>
              <span className="text-xs text-muted-foreground">{words.step(at + 1, deck.length)}</span>
              <button
                type="button"
                onClick={() => go(at + 1)}
                disabled={at === deck.length - 1}
                className={cn('inline-flex h-10 min-w-0 items-center gap-1 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:invisible', FOCUS)}
              >
                <span className="min-w-0 truncate">{deck[at + 1] ? words.next(deck[at + 1].label) : ''}</span>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
              </button>
            </div>
          )}
        </section>
      )}
      {after.map((b) => (
        <div key={b.id} data-section={b.id}>{b.render(false)}</div>
      ))}
    </>
  );
};

const Fold = ({ blocks }: { blocks: Block[] }) => {
  // The first one starts open, so the page never opens on a column of closed headings.
  const first = blocks.find((b) => !b.plain)?.id;
  const [open, setOpen] = useState<SectionId[]>(first ? [first] : []);
  const toggle = (id: SectionId) => setOpen((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id]));
  return (
    <>
      {blocks.map((b) => {
        if (b.plain) return <div key={b.id} data-section={b.id}>{b.render(false)}</div>;
        const isOpen = open.includes(b.id);
        return (
          <section key={b.id} data-section={b.id} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
            <h2 className="m-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(b.id)}
                className={cn('flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-base font-semibold text-foreground hover:bg-primary/5', FOCUS)}
              >
                {b.label}
                <ChevronDown className={cn('h-5 w-5 shrink-0 text-primary transition-transform', isOpen && 'rotate-180')} aria-hidden />
              </button>
            </h2>
            {isOpen && <div className="border-t border-border px-4 py-4">{b.render(true)}</div>}
          </section>
        );
      })}
    </>
  );
};

export const PageSections = ({ blocks, mode, words }: { blocks: Block[]; mode: Mode; words: SectionWords }) => {
  if (blocks.length === 0) return null;
  // With one section to show there is nothing to step through or fold: it is simply shown.
  const many = blocks.filter((b) => !b.plain).length > 1;
  if (mode === 'jump' && many) return <Jump blocks={blocks} words={words} />;
  if (mode === 'cards' && many) return <Cards blocks={blocks} words={words} />;
  if (mode === 'fold' && many) return <Fold blocks={blocks} />;
  return <Scroll blocks={blocks} />;
};
