// A richer detail, drawn as a section of the page: a timeline, a quote, a list of short facts, an audio
// guide, or two pictures to compare (lib/rich.ts reads them). Drawing only. The section's heading is the
// detail's own label, drawn by the page around this.
import { useState } from 'react';
import { ChevronsLeftRight, Lightbulb } from 'lucide-react';
import type { ComparePicture, QuoteValue, Rich, TimelineEntry } from '@/lib/rich';
import { cn } from '@/lib/utils';

export interface RichWords {
  /** What opens the written-out words of a recording. */
  transcript: string;
  /** The two sides of a comparison, where the pictures have no labels of their own. */
  before: string;
  after: string;
  /** What the slider between the two pictures is for. */
  slide: string;
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const Timeline = ({ entries }: { entries: TimelineEntry[] }) => (
  <ol className="m-0 list-none p-0" data-rich="timeline">
    {entries.map((e, i) => (
      <li key={i} className="relative pb-5 pl-7 last:pb-0">
        {i < entries.length - 1 && <span aria-hidden className="absolute bottom-0 left-[5px] top-4 w-px bg-border" />}
        <span aria-hidden className="absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 border-primary bg-background" />
        {e.date && <p className="m-0 text-xs font-semibold uppercase tracking-wider text-primary">{e.date}</p>}
        {e.title && <p className="m-0 mt-0.5 text-base font-medium leading-snug text-foreground">{e.title}</p>}
        {e.text && <p className="m-0 mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{e.text}</p>}
      </li>
    ))}
  </ol>
);

/** Typed with its own quotation marks or without: it is shown with one pair. */
const bareQuote = (text: string) => text.replace(/^["“”«»‘'\s]+/, '').replace(/["“”«»’'\s]+$/, '');

const Quote = ({ quote }: { quote: QuoteValue }) => {
  const who = [quote.by, quote.role].filter(Boolean).join(', ');
  return (
    <figure className="m-0 border-l-4 border-primary pl-4" data-rich="quote">
      <blockquote className="m-0 whitespace-pre-line text-lg italic leading-relaxed text-foreground">“{bareQuote(quote.text)}”</blockquote>
      {who && <figcaption className="mt-2 text-sm text-muted-foreground">{who}</figcaption>}
    </figure>
  );
};

const Facts = ({ facts }: { facts: string[] }) => (
  <ul className="m-0 grid list-none gap-2 p-0" data-rich="facts">
    {facts.map((fact, i) => (
      <li key={i} className="flex gap-3 rounded-lg bg-primary/5 p-3 text-sm leading-relaxed text-foreground">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
        <span className="min-w-0">{fact}</span>
      </li>
    ))}
  </ul>
);

const Audio = ({ url, transcript, label, words }: { url: string; transcript?: string; label: string; words: RichWords }) => (
  <div data-rich="audio">
    {/* Nothing is fetched until the visitor presses play: a page of exhibits shouldn't spend their data. */}
    <audio controls preload="none" src={url} aria-label={label} className="block w-full" />
    {transcript && (
      <details className="mt-2 text-sm">
        <summary className={cn('cursor-pointer rounded font-medium text-primary', FOCUS)}>{words.transcript}</summary>
        <p className="m-0 mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{transcript}</p>
      </details>
    )}
  </div>
);

const CHIP = 'pointer-events-none absolute top-2 max-w-[45%] truncate rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white';

/** Two pictures of the same view, one over the other, with a line to slide between them. */
const Compare = ({ before, after, label, words }: { before: ComparePicture; after: ComparePicture; label: string; words: RichWords }) => {
  const [at, setAt] = useState(50);
  const beforeLabel = before.label || words.before;
  const afterLabel = after.label || words.after;
  return (
    <div className="relative aspect-[4/3] select-none overflow-hidden rounded-lg bg-muted" data-rich="compare">
      <img src={after.url} alt={afterLabel} loading="lazy" draggable={false} className="absolute inset-0 block h-full w-full object-cover" />
      <img
        src={before.url}
        alt={beforeLabel}
        loading="lazy"
        draggable={false}
        className="absolute inset-0 block h-full w-full object-cover"
        style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}
      />
      <span className={cn(CHIP, 'left-2')}>{beforeLabel}</span>
      <span className={cn(CHIP, 'right-2')}>{afterLabel}</span>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.25)]" style={{ left: `${at}%` }}>
        <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-md">
          <ChevronsLeftRight className="h-5 w-5" />
        </span>
      </span>
      {/* The whole picture is the slider: drag anywhere, or use the arrow keys. Up and down still scroll the page. */}
      <input
        type="range"
        min={0}
        max={100}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        aria-label={`${label}: ${words.slide}`}
        aria-valuetext={`${beforeLabel} ${at}%, ${afterLabel} ${100 - at}%`}
        className="peer absolute inset-0 m-0 h-full w-full cursor-ew-resize opacity-0"
        style={{ touchAction: 'pan-y' }}
      />
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-lg ring-ring ring-offset-2 ring-offset-background peer-focus-visible:ring-2" />
    </div>
  );
};

export const RichDetailView = ({ rich, label, words }: { rich: Rich; label: string; words: RichWords }) => {
  switch (rich.type) {
    case 'timeline':
      return <Timeline entries={rich.entries} />;
    case 'quote':
      return <Quote quote={rich.quote} />;
    case 'facts':
      return <Facts facts={rich.facts} />;
    case 'audio':
      return <Audio url={rich.audio.url} transcript={rich.audio.transcript} label={label} words={words} />;
    case 'compare':
      return <Compare before={rich.before} after={rich.after} label={label} words={words} />;
  }
};
