// The exhibits another exhibit lists, as far as a card needs them.
import { iconOf, kindIconOf, kindOf, picturesOf, type ExhibitProduct, type ExhibitsConfig, type Picture } from '@/lib/exhibit';

export interface ListedItem {
  id: string;
  name: string;
  /** Its short description. A card shows a line or two of it. */
  description: string;
  picture?: Picture;
  /** Its own icon: Font Awesome classes. */
  icon?: string;
  /** Its kind's icon (an icon name), for a card with neither a picture nor an icon of its own. */
  kindIcon?: string;
  /** What the exhibit listing it says about it, true from there only ("About 3 miles east"). */
  note?: string;
}

export const listedItem = (p: ExhibitProduct, config?: ExhibitsConfig | null): ListedItem => ({
  id: p.id,
  name: p.name?.trim() || '',
  description: typeof p.description === 'string' ? p.description.trim() : '',
  picture: picturesOf(p)[0],
  icon: iconOf(p),
  kindIcon: kindIconOf(config, kindOf(p)?.key),
});

/** Stand-ins for the settings screens' preview, when the exhibit shown there lists nothing real yet. */
export const madeUpListed = (): ListedItem[] =>
  ['First', 'Second', 'Third', 'Fourth'].map((n, i) => ({
    id: `example-${i}`,
    name: `${n} example`,
    description: 'A line or two about it, from its short description.',
  }));

/** Is there anything to draw: a list, the shape of one still loading, or the line saying it didn't load? */
export const hasListed = (l: { items: ListedItem[]; pending?: boolean; failed?: unknown } | undefined): boolean =>
  !!l && (!!l.pending || !!l.failed || l.items.length > 0);
