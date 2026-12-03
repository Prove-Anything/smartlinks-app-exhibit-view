// =============================================================================
// How an exhibit is shown: this app's own settings.
//
// Saved as this app's config, at two levels:
//
//   the collection   { defaults: DisplayChoices, kinds: { [kind key]: DisplayChoices } }
//   one exhibit      { display: DisplayChoices }            (config on the product)
//
// A page is made of sections (the details at the top, the description, the pictures, the other details,
// the exhibits it lists, the buttons that lead on). The choices say which are shown, in what order, under
// what names, how the page is read (one page, a jump bar, a card at a time, folded) and its colour and
// lettering. A ready-made design (lib/templates.ts) is only a set of these choices.
//
// Each level saves only what it sets. What a visitor sees is worked out from the general settings, then
// the kind's, then the exhibit's own: the nearest one that says anything wins, choice by choice.
//
// Both configs are read without sign-in (the visitor's page reads them), so nothing private goes in:
// they hold field KEYS and layout choices, never an exhibit's values.
// =============================================================================
import type { FieldDef } from '@/lib/exhibit';
import { isRich } from '@/lib/rich';

/** This app's id when the host doesn't say (it normally does, in the page's address). */
export const DEFAULT_APP_ID = 'smartlinks-app-exhibit-view';

export type Layout = 'picture-first' | 'text-first';
export const LAYOUTS: Layout[] = ['picture-first', 'text-first'];

/**
 * How a picture that leads the page is drawn:
 *   whole    shown whole, nothing cropped (an artwork)
 *   banner   across the top, cropped to fit, with the name laid over it
 */
export type Hero = 'whole' | 'banner';
export const HEROES: Hero[] = ['whole', 'banner'];

/**
 * The page's sections: the parts under the name. Each can be moved, switched off and given a name.
 *   top       the details at the top
 *   about     the short description
 *   links     the buttons that lead on (find where it is, see more like it)
 *   pictures  the pictures, when the picture doesn't lead the page
 *   details   the other details
 *   listed    the exhibits it lists
 */
export type BuiltInSection = 'top' | 'about' | 'links' | 'pictures' | 'details' | 'listed';
/**
 * A section is one of those, or one of the kind's richer details (a timeline, a quote, an audio guide):
 * `detail:<the field's key>`. Which of those a page has depends on its kind, so they are never in the general
 * settings: a page gets them from its kind's fields (`sectionsFor`).
 */
export type SectionId = BuiltInSection | `detail:${string}`;
/** Every section every page has, in the order they come until someone chooses. */
export const SECTION_IDS: BuiltInSection[] = ['top', 'about', 'links', 'pictures', 'details', 'listed'];
const RICH = 'detail:';
export const richSection = (key: string): SectionId => `${RICH}${key}`;
/** The field a section draws, when it is a richer detail's. */
export const richKeyOf = (id: string): string | undefined => (id.startsWith(RICH) && id.length > RICH.length ? id.slice(RICH.length) : undefined);
export interface SectionChoice {
  id: SectionId;
  off?: boolean;
}
/** The sections a business can name. The buttons have no heading; the list is named in Exhibits. */
export const NAMEABLE: BuiltInSection[] = ['top', 'about', 'pictures', 'details'];
/** A richer detail's section is called what the detail is called: that name is set in Exhibits. */
export const isNameable = (id: SectionId): id is BuiltInSection => (NAMEABLE as SectionId[]).includes(id);
/** A section's name is a heading: a few words. */
export const MAX_LABEL = 40;

/**
 * How the page is read:
 *   scroll   one page, top to bottom
 *   jump     one page, with the sections' names at the top to jump to
 *   cards    one section at a time, stepped or swiped through
 *   fold     each section under its name, opened with a tap
 */
export type Mode = 'scroll' | 'jump' | 'cards' | 'fold';
export const MODES: Mode[] = ['scroll', 'jump', 'cards', 'fold'];

/** The lettering. `site` is whatever the site the page sits in uses. */
export type TypeStyle = 'site' | 'classic' | 'modern' | 'friendly';
export const TYPE_STYLES: TypeStyle[] = ['site', 'classic', 'modern', 'friendly'];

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
  /** How a picture that leads the page is drawn. */
  hero?: Hero;
  /** How the page is read. */
  mode?: Mode;
  /** The sections, in order. One not named here keeps its usual place at the end. */
  sections?: SectionChoice[];
  /** Names the business has given sections ("About the work"). */
  labels?: Partial<Record<BuiltInSection, string>>;
  /** The page's own colour, as #rrggbb. Empty: the site's own. */
  accent?: string;
  type?: TypeStyle;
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

const BUILT_IN = {
  layout: 'picture-first', showGallery: true, showKind: true, showRef: false, listLayout: 'cards',
  hero: 'whole', mode: 'scroll', accent: '', type: 'site',
} as const;

const isBuiltIn = (v: unknown): v is BuiltInSection => SECTION_IDS.includes(v as BuiltInSection);
const isSection = (v: unknown): v is SectionId => isBuiltIn(v) || (typeof v === 'string' && v.length <= 120 && richKeyOf(v) !== undefined);

/** Every section once: the saved ones in their saved order, then any the save doesn't mention. */
export const allSections = (saved: SectionChoice[] | undefined): Array<Required<SectionChoice>> => {
  const out: Array<Required<SectionChoice>> = [];
  for (const s of saved ?? []) if (isSection(s.id) && !out.some((o) => o.id === s.id)) out.push({ id: s.id, off: !!s.off });
  for (const id of SECTION_IDS) if (!out.some((o) => o.id === id)) out.push({ id, off: false });
  return out;
};

/**
 * The sections of a page of this kind: `allSections`, with the kind's richer details in. One the save
 * places stays where it was put; one it doesn't mention (a detail added to the kind since, or a kind
 * following the general settings) comes after the description, in the kind's own order. A section for a
 * detail the kind no longer has is dropped.
 */
export const sectionsFor = (saved: SectionChoice[] | undefined, fields: FieldDef[]): Array<Required<SectionChoice>> => {
  const rich = fields.filter(isRich).map((f) => richSection(f.key));
  const out = allSections(saved).filter((s) => richKeyOf(s.id) === undefined || rich.includes(s.id));
  const missing = rich.filter((id) => !out.some((s) => s.id === id)).map((id) => ({ id, off: false }));
  if (missing.length > 0) out.splice(out.findIndex((s) => s.id === 'about') + 1, 0, ...missing);
  return out;
};

const cleanSections = (v: unknown): SectionChoice[] | undefined => {
  if (!Array.isArray(v)) return undefined;
  const out: SectionChoice[] = [];
  for (const raw of v) {
    const id = raw && typeof raw === 'object' ? (raw as { id?: unknown }).id : raw;
    if (!isSection(id) || out.some((o) => o.id === id)) continue;
    out.push((raw as { off?: unknown })?.off === true ? { id, off: true } : { id });
  }
  return out;
};

const cleanLabels = (v: unknown): Partial<Record<BuiltInSection, string>> | undefined => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const out: Partial<Record<BuiltInSection, string>> = {};
  for (const id of NAMEABLE) {
    const label = (v as Record<string, unknown>)[id];
    if (typeof label === 'string' && label.trim()) out[id] = label.trim().slice(0, MAX_LABEL);
  }
  return out;
};

/** A colour a page can take: #rrggbb. */
export const isColour = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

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
  if (HEROES.includes(o.hero as Hero)) out.hero = o.hero as Hero;
  if (MODES.includes(o.mode as Mode)) out.mode = o.mode as Mode;
  const sections = cleanSections(o.sections);
  if (sections) out.sections = sections;
  const labels = cleanLabels(o.labels);
  if (labels) out.labels = labels;
  if (o.accent === '' || isColour(o.accent)) out.accent = (o.accent as string).toLowerCase();
  if (TYPE_STYLES.includes(o.type as TypeStyle)) out.type = o.type as TypeStyle;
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
  // The details that can sit at the top or in the list. A richer one is a section of its own.
  const plain = fields.filter((f) => !isRich(f));
  // Until someone chooses, a position's two numbers are left off the page: they are there for a map or a
  // camera view to read, not for a visitor. A business that wants them shown moves them back.
  const hidden = (merged.hidden ?? POSITION_KEYS).filter((k) => known.has(k));
  const featured = (merged.featured ?? plain.slice(0, FEATURED_BY_DEFAULT).map((f) => f.key))
    .filter((k, i, all) => plain.some((f) => f.key === k) && !hidden.includes(k) && all.indexOf(k) === i)
    .slice(0, MAX_FEATURED);
  return {
    layout: merged.layout ?? BUILT_IN.layout,
    showGallery: merged.showGallery ?? BUILT_IN.showGallery,
    showKind: merged.showKind ?? BUILT_IN.showKind,
    showRef: merged.showRef ?? BUILT_IN.showRef,
    featured,
    hidden,
    listLayout: merged.listLayout ?? BUILT_IN.listLayout,
    hero: merged.hero ?? BUILT_IN.hero,
    mode: merged.mode ?? BUILT_IN.mode,
    sections: sectionsFor(merged.sections, fields),
    labels: merged.labels ?? {},
    accent: merged.accent ?? BUILT_IN.accent,
    type: merged.type ?? BUILT_IN.type,
  };
};

/** Is this section switched on? */
export const sectionOn = (settings: Pick<DisplaySettings, 'sections'>, id: SectionId): boolean =>
  !settings.sections.some((s) => s.id === id && s.off);

/** Move one section up (-1) or down (+1). At either end it stays where it is. */
export const moveSection = (sections: SectionChoice[], id: SectionId, by: -1 | 1): SectionChoice[] => {
  const all = allSections(sections);
  const from = all.findIndex((s) => s.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= all.length) return all;
  const next = [...all];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
};

export const switchSection = (sections: SectionChoice[], id: SectionId, on: boolean): SectionChoice[] =>
  allSections(sections).map((s) => (s.id === id ? { ...s, off: !on } : s));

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

/**
 * The page itself: where the picture goes, how the page is read, its sections, its colour and lettering,
 * the kind's name and the number. The choices that don't depend on a kind's fields.
 */
const GENERAL_KEYS = ['layout', 'hero', 'showGallery', 'showKind', 'showRef', 'mode', 'sections', 'labels', 'accent', 'type'] as const;
export type GeneralSettings = Pick<DisplaySettings, (typeof GENERAL_KEYS)[number]>;

export const generalOf = (s: GeneralSettings): GeneralSettings => ({
  layout: s.layout, hero: s.hero, showGallery: s.showGallery, showKind: s.showKind, showRef: s.showRef,
  mode: s.mode, sections: s.sections, labels: s.labels, accent: s.accent, type: s.type,
});

/** Has this level set its own layout, gallery, kind line or number? */
export const hasGeneral = (c: DisplayChoices | undefined | null): boolean => {
  const clean = cleanChoices(c);
  return GENERAL_KEYS.some((k) => clean[k] !== undefined);
};
