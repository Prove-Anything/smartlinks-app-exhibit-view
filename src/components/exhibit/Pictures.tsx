// The main picture, and the others to pick from underneath.
//
// Two ways to draw the main one. Whole: nothing is cropped, so an artwork is seen as it is. Banner: across
// the top of the page, cropped to fit, with the name laid over the foot of it (`over`).
import { useState, type ReactNode } from 'react';
import type { Picture } from '@/lib/exhibit';
import { cn } from '@/lib/utils';

interface PicturesProps {
  pictures: Picture[];
  /** Show the others under the main one. Off: the main picture only. */
  gallery: boolean;
  name: string;
  words: { pictureOf: (n: number, total: number) => string; showPicture: (n: number) => string };
  /** Across the top, cropped, instead of shown whole. */
  banner?: boolean;
  /** Laid over the foot of a banner: the kind's name and the exhibit's. */
  over?: ReactNode;
  className?: string;
}

export const Pictures = ({ pictures, gallery, name, words, banner, over, className }: PicturesProps) => {
  const shown = gallery ? pictures : pictures.slice(0, 1);
  // A different exhibit, or the gallery switched off in the preview: back to the main picture. The choice
  // is kept with the set of pictures it was made for, so it can't outlive them.
  const set = `${shown[0]?.url ?? ''}|${shown.length}`;
  const [picked, setPicked] = useState({ set, at: 0 });
  const at = picked.set === set ? picked.at : 0;
  const setAt = (i: number) => setPicked({ set, at: i });

  if (shown.length === 0) return null;
  const current = shown[Math.min(at, shown.length - 1)];

  return (
    <figure className={cn('m-0 min-w-0', className)}>
      {banner ? (
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted @2xl:aspect-[2/1] @4xl:aspect-[5/2] @5xl:rounded-lg" data-picture="banner">
          <img
            key={current.url}
            src={current.url}
            alt={shown.length > 1 ? `${name}. ${words.pictureOf(at + 1, shown.length)}` : name}
            className="block h-full w-full object-cover"
          />
          {over && (
            <>
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/25 to-transparent" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white @3xl:p-8">{over}</div>
            </>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg bg-muted" data-picture="whole">
          <img
            key={current.url}
            src={current.url}
            alt={shown.length > 1 ? `${name}. ${words.pictureOf(at + 1, shown.length)}` : name}
            className="mx-auto block h-auto max-h-[75vh] w-full object-contain"
          />
        </div>
      )}
      {shown.length > 1 && (
        <ul className={cn('m-0 mt-3 flex list-none flex-wrap gap-2 p-0', banner && 'mx-auto w-full max-w-3xl px-4 @3xl:px-8')}>
          {shown.map((p, i) => (
            <li key={p.url}>
              <button
                type="button"
                onClick={() => setAt(i)}
                aria-label={words.showPicture(i + 1)}
                aria-pressed={i === at}
                className={cn(
                  'block h-16 w-16 overflow-hidden rounded-md border-2 bg-muted p-0 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  i === at ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100',
                )}
              >
                <img src={p.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
};
