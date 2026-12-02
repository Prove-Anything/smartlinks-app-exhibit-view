// =============================================================================
// How an exhibit is shown: this app's own settings.
//
// Saved as this app's config, at two levels:
//
//   the collection   { defaults: DisplayChoices, kinds: { [kind key]: DisplayChoices } }
//   one exhibit      { display: DisplayChoices }            (config on the product)
//
// Each level saves only what it sets. What a visitor sees is worked out from the general settings, then
// the kind's, then the exhibit's own: the nearest one that says anything wins, choice by choice.
//
// Both configs are read without sign-in (the visitor's page reads them), so nothing private goes in:
// they hold field KEYS and layout choices, never an exhibit's values.
// =============================================================================
import type { FieldDef } from '@/lib/exhibit';

/** This app's id when the host doesn't say (it normally does, in the page's address). */
export const DEFAULT_APP_ID = 'smartlinks-app-exhibit-view';

export type Layout = 'picture-first' | 'text-first';
export const LAYOUTS: Layout[] = ['picture-first', 'text-first'];

/**
 * How the exhibits an exhibit lists are drawn (a viewpoint and what you can see from it):
 *   cards   a picture where it has one, otherwise its icon, then its name and short description
 *   icons   a small icon, its name and a line of description
 *   list    a plain list, one to a row
 */
export type ListLayout = 'cards' | 'icons' | 'list';
export const LIST_LAYOUTS: ListLayout[] = ['cards', 'icons', 'list'];

/** What one level may set. Anything left out is taken from the level above. */
export interface DisplayChoices {
  layout?: Layout;
  /** Show the other pictures under the main one. */
  showGallery?: boolean;
  /** Show the kind's name ("Artwork") above the exhibit's name. */
  showKind?: boolean;
  /** Show the business's own number for it. */
  showRef?: boolean;
  /** Field keys shown large, at the top, in this order. */
  featured?: string[];
  /** Field keys not shown at all. */
  hidden?: string[];
  /** How the exhibits it lists are drawn. Only matters for an exhibit that lists others. */
  listLayout?: ListLayout;
}

/** Every choice made. */
export type DisplaySettings = Required<DisplayChoices>;

export interface CollectionDisplayConfig {
  defaults?: DisplayChoices;
  kinds?: Record<string, DisplayChoices>;
  [key: string]: unknown;
}

export interface ExhibitDisplayConfig {
  display?: DisplayChoices;
  [key: string]: unknown;
}

/** How many details sit at the top when nobody has chosen: the first few of the kind's own list. */
export const FEATURED_BY_DEFAULT = 2;
/** More than this at the top stops being "at the top". */
export const MAX_FEATURED = 4;
/** The details that say where something is in the world (Core Exhibits' point of interest has them). */
const POSITION_KEYS = ['latitude', 'longitude'];

const BUILT_IN = { layout: 'picture-first', showGallery: true, showKind: true, showRef: false, listLayout: 'cards' } as const;

const strings = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length > 0) : undefined;

/** Read saved choices defensively: a config edited by hand, or by an older version, never breaks the page. */
export const cleanChoices = (raw: unknown): DisplayChoices => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const out: DisplayChoices = {};
  if (LAYOUTS.includes(o.layout as Layout)) out.layout = o.layout as Layout;
  if (typeof o.showGallery === 'boolean') out.showGallery = o.showGallery;
  if (typeof o.showKind === 'boolean') out.showKind = o.showKind;
  if (typeof o.showRef === 'boolean') out.showRef = o.showRef;
  const featured = strings(o.featured);
  if (featured) out.featured = featured;
  const hidden = strings(o.hidden);
  if (hidden) out.hidden = hidden;
  if (LIST_LAYOUTS.includes(o.listLayout as ListLayout)) out.listLayout = o.listLayout as ListLayout;
  return out;
};

/**
 * The settings in force, from the widest level to the nearest. `fields` is the kind's public field list:
 * it decides the details at the top when no level has chosen, and drops keys of fields that no longer exist.
 */
export const resolveDisplay = (fields: FieldDef[], ...levels: Array<DisplayChoices | undefined | null>): DisplaySettings => {
  const merged: DisplayChoices = {};
  for (const level of levels) Object.assign(merged, cleanChoices(level));
  const known = new Set(fields.map((f) => f.key));
  // Until someone chooses, a position's two numbers are left off the page: they are there for a map or a
  // camera view to read, not for a visitor. A business that wants them shown moves them back.
  const hidden = (merged.hidden ?? POSITION_KEYS).filter((k) => known.has(k));
  const featured = (merged.featured ?? fields.slice(0, FEATURED_BY_DEFAULT).map((f) => f.key))
    .filter((k, i, all) => known.has(k) && !hidden.includes(k) && all.indexOf(k) === i)
    .slice(0, MAX_FEATURED);
  return {
    layout: merged.layout ?? BUILT_IN.layout,
    showGallery: merged.showGallery ?? BUILT_IN.showGallery,
    showKind: merged.showKind ?? BUILT_IN.showKind,
    showRef: merged.showRef ?? BUILT_IN.showRef,
    featured,
    hidden,
    listLayout: merged.listLayout ?? BUILT_IN.listLayout,
  };
};

/** Where one detail goes. */
export type Placement = 'top' | 'list' | 'off';

export const placementOf = (settings: DisplaySettings, key: string): Placement =>
  settings.hidden.includes(key) ? 'off' : settings.featured.includes(key) ? 'top' : 'list';

/** Move one detail. Details at the top keep the kind's own order, so the screen has no drag handles to explain. */
export const place = (settings: DisplaySettings, fields: FieldDef[], key: string, to: Placement): Pick<DisplaySettings, 'featured' | 'hidden'> => {
  const top = new Set(settings.featured.filter((k) => k !== key));
  const off = new Set(settings.hidden.filter((k) => k !== key));
  if (to === 'top') top.add(key);
  if (to === 'off') off.add(key);
  const order = fields.map((f) => f.key);
  return { featured: order.filter((k) => top.has(k)), hidden: order.filter((k) => off.has(k)) };
};

/** Has this level set anything of its own? */
export const hasChoices = (c: DisplayChoices | undefined | null): boolean => Object.keys(cleanChoices(c)).length > 0;

/** Layout, gallery, the kind's name and the number: the choices that don't depend on a kind's fields. */
export type GeneralSettings = Pick<DisplaySettings, 'layout' | 'showGallery' | 'showKind' | 'showRef'>;
const GENERAL_KEYS = ['layout', 'showGallery', 'showKind', 'showRef'] as const;

export const generalOf = (s: DisplaySettings): GeneralSettings => ({ layout: s.layout, showGallery: s.showGallery, showKind: s.showKind, showRef: s.showRef });

/** Has this level set its own layout, gallery, kind line or number? */
export const hasGeneral = (c: DisplayChoices | undefined | null): boolean => {
  const clean = cleanChoices(c);
  return GENERAL_KEYS.some((k) => clean[k] !== undefined);
};
