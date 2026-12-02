// =============================================================================
// Reading an exhibit (the contract is Core Exhibits': prove server/docs/design/exhibits.md)
//
//   exhibit  = product      schemaType "exhibit", data.oneOfAKind true
//                           name, description (the short one), heroImage, additionalImages
//   kind     = a value of the product facet `exhibit-kind` (artwork, fossil, animal, or one a business made)
//   details  = the kind's own fields. The field LIST is Core Exhibits' public app config
//              (data id `exhibits`): kinds[<kind key>].fields. The VALUES are on the product:
//              data.exhibit.details[field.key]
//   status   = data.exhibit.status + statusKind. Only the kind matters here: "on_show" or not.
//
// This app only READS all of that. It never writes to the product, and no kind is named in its code:
// whatever fields a kind has are what gets drawn.
// =============================================================================

/** Core Exhibits' names. If they change before its first release, they change here and nowhere else. */
export const SCHEMA_TYPE = 'exhibit';
export const KIND_FACET = 'exhibit-kind';
/** Core Exhibits' data id: where each kind's field list is saved. */
export const EXHIBITS_APP_ID = 'exhibits';
/** A place (a room, a gallery, an enclosure) is a container of this type. An exhibit's item sits in one. */
export const PLACE_TYPE = 'place';

export type FieldType = 'text' | 'longtext' | 'number' | 'date' | 'choice' | 'link';

export interface FieldDef {
  key: string;
  label: string;
  /** Anything this app doesn't know is drawn as plain text. */
  type?: FieldType | string;
  options?: string[];
  help?: string;
  /** Kept inside the business. Never drawn, whatever the product holds. */
  private?: boolean;
}

export interface KindSettings {
  icon?: string;
  fields?: FieldDef[];
}

/** Core Exhibits' app config, as far as this app reads it. */
export interface ExhibitsConfig {
  kinds?: Record<string, KindSettings>;
  wording?: { one?: string; many?: string };
  [key: string]: unknown;
}

export type DetailValue = string | number | boolean | null | undefined;

export interface AssetRef {
  id?: string;
  url?: string;
  thumbnail?: string | null;
}

/** A product, as far as this app reads it. */
export interface ExhibitProduct {
  id: string;
  name?: string;
  description?: string | null;
  schemaType?: string | null;
  heroImage?: AssetRef | string | null;
  additionalImages?: Array<AssetRef | string> | null;
  facets?: Record<string, unknown> | null;
  data?: Record<string, unknown> | null;
  [key: string]: unknown;
}

const bag = (o: unknown): Record<string, unknown> => (o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : {});

export const isExhibit = (p: ExhibitProduct | undefined | null): boolean =>
  String(p?.schemaType ?? '').toLowerCase() === SCHEMA_TYPE || bag(p?.data).oneOfAKind === true;

/** `product.data.exhibit`. */
export const exhibitFields = (p: ExhibitProduct | undefined | null) =>
  bag(bag(p?.data).exhibit) as { ref?: unknown; statusKind?: unknown; details?: unknown };

/** The kind's key, and its name when the product read already carries it. Facets arrive as keys or as full values. */
export const kindOf = (p: ExhibitProduct | undefined | null): { key: string; name?: string } | undefined => {
  const values = bag(p?.facets)[KIND_FACET];
  const v = Array.isArray(values) ? values[0] : values;
  if (typeof v === 'string') return v ? { key: v } : undefined;
  const key = (v as { key?: unknown } | null | undefined)?.key;
  if (typeof key !== 'string' || !key) return undefined;
  const name = (v as { name?: unknown }).name;
  return { key, name: typeof name === 'string' && name ? name : undefined };
};

/** The fields a visitor may see, in the kind's own order. A field marked private is dropped here, once, for every caller. */
export const publicFields = (config: ExhibitsConfig | undefined | null, kindKey: string | undefined): FieldDef[] => {
  if (!kindKey) return [];
  const fields = bag(config?.kinds)[kindKey] as KindSettings | undefined;
  return (Array.isArray(fields?.fields) ? fields.fields : []).filter(
    (f): f is FieldDef => !!f && typeof f.key === 'string' && f.key.length > 0 && f.private !== true,
  );
};

export const isEmpty = (v: unknown): boolean =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

export interface Detail {
  field: FieldDef;
  value: Exclude<DetailValue, null | undefined>;
}

/** The exhibit's public details that have a value, by walking the kind's field list. */
export const detailsOf = (p: ExhibitProduct | undefined | null, fields: FieldDef[]): Detail[] => {
  const values = bag(exhibitFields(p).details);
  const out: Detail[] = [];
  for (const field of fields) {
    const value = values[field.key];
    if (isEmpty(value)) continue;
    // A detail is a short fact. Anything else in there (a list, an object) is drawn as its text.
    out.push({ field, value: typeof value === 'object' ? JSON.stringify(value) : (value as Detail['value']) });
  }
  return out;
};

/** Is it on show? An exhibit with no status saved yet counts as on show: the quiet line is for a known "no". */
export type ShowState = 'on_show' | 'on_loan' | 'gone' | 'off_show';
export const showStateOf = (p: ExhibitProduct | undefined | null): ShowState => {
  const kind = exhibitFields(p).statusKind;
  if (typeof kind !== 'string' || !kind || kind === 'on_show') return 'on_show';
  if (kind === 'on_loan') return 'on_loan';
  if (kind === 'gone') return 'gone';
  return 'off_show';
};

/** The business's own number for it (an accession number, a catalogue number). */
export const refOf = (p: ExhibitProduct | undefined | null): string | undefined => {
  const ref = exhibitFields(p).ref;
  return typeof ref === 'string' && ref.trim() ? ref.trim() : typeof ref === 'number' ? String(ref) : undefined;
};

export interface Picture {
  url: string;
  thumbnail: string;
}

const pictureOf = (a: AssetRef | string | null | undefined): Picture | null => {
  if (!a) return null;
  if (typeof a === 'string') return { url: a, thumbnail: a };
  const url = a.url ?? a.thumbnail ?? null;
  return url ? { url, thumbnail: a.thumbnail ?? url } : null;
};

/** The main picture first, then the gallery, with no picture twice. */
export const picturesOf = (p: ExhibitProduct | undefined | null): Picture[] => {
  const all = [pictureOf(p?.heroImage), ...(Array.isArray(p?.additionalImages) ? p!.additionalImages!.map(pictureOf) : [])];
  const seen = new Set<string>();
  return all.filter((x): x is Picture => !!x && !seen.has(x.url) && !!seen.add(x.url));
};
