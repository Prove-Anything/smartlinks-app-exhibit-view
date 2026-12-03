// Explore's own logic, with no drawing and no reading: which exhibits a view shows, and searching them.
import { detailsOf, kindOf, showStateOf, type ExhibitProduct, type FieldDef } from '@/lib/exhibit';
import { richDetailsOf, richWords } from '@/lib/rich';
import { markdownText } from '@/lib/markdown';

/** A kind, as Explore and the panels use it: its name from the facet, its icon and public fields from Core Exhibits. */
export interface KindInfo {
  key: string;
  name: string;
  icon?: string;
  fields: FieldDef[];
}

/** A place: a room, a gallery, an enclosure. Its id is never shown. */
export interface Place {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
}

export const onShow = (p: ExhibitProduct): boolean => showStateOf(p) === 'on_show';

/** Lower case, accents dropped: "Musée" is found by "musee". */
export const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Everything about an exhibit a visitor could search for: its name, description, kind and public details. */
export const searchText = (p: ExhibitProduct, kind: KindInfo | undefined): string =>
  fold(
    [
      p.name,
      typeof p.description === 'string' ? p.description : '',
      kind?.name,
      ...detailsOf(p, kind?.fields ?? []).map((d) => (d.field.type === 'longtext' ? markdownText(String(d.value)) : String(d.value))),
      // A timeline's entries, a quote, what an audio guide says: found by searching, like any detail.
      ...richDetailsOf(p, kind?.fields ?? []).map((d) => richWords(d.rich)),
    ]
      .filter(Boolean)
      .join(' '),
  );

/** Every word typed must be there, in any order. */
export const matches = (text: string, query: string): boolean =>
  fold(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));

export const kindKeyOf = (p: ExhibitProduct): string | undefined => kindOf(p)?.key;

/** A place and everything inside it: a floor shows what is in its rooms. */
export const withinPlace = (places: Place[], id: string): string[] => {
  const out = [id];
  for (let i = 0; i < out.length; i++) {
    for (const p of places) if (p.parentId === out[i] && !out.includes(p.id)) out.push(p.id);
  }
  return out;
};

/** Places as a visitor reads them: the top ones in order, each with the places inside it (two levels shown). */
export const placeTree = (places: Place[]): Array<{ place: Place; inside: Place[] }> => {
  const ids = new Set(places.map((p) => p.id));
  const top = places.filter((p) => !p.parentId || !ids.has(p.parentId));
  return top.map((place) => ({
    place,
    inside: withinPlace(places, place.id)
      .slice(1)
      .map((id) => places.find((p) => p.id === id)!)
      .filter(Boolean),
  }));
};
