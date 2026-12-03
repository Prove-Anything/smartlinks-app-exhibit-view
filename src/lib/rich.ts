// =============================================================================
// The richer kinds of detail Core Exhibits can hold on an exhibit (its contract: "Richer details").
//
//   timeline   [{ date, title, text? }]                     in the order saved; `date` is free text
//   quote      { text, by?, role? }
//   facts      string[]                                      "did you know"
//   audio      { file: { id, url, thumbnail }, transcript? } an audio guide
//   compare    { before: { image, label? }, after: { … } }   drawn only when both sides are there
//
// The value sits where every detail sits, under the field's key. The readers here take whatever was saved
// and give back the shape or nothing, so a half-made value never breaks a page.
//
// On the page each one is a section of its own (lib/display.ts), not a line among the details.
// =============================================================================
import type { ExhibitProduct, FieldDef } from '@/lib/exhibit';

export type RichType = 'timeline' | 'quote' | 'facts' | 'audio' | 'compare';
export const RICH_TYPES: RichType[] = ['timeline', 'quote', 'facts', 'audio', 'compare'];

export interface TimelineEntry {
  date: string;
  title: string;
  text?: string;
}
export interface QuoteValue {
  text: string;
  by?: string;
  role?: string;
}
export interface AudioValue {
  url: string;
  transcript?: string;
}
export interface ComparePicture {
  url: string;
  label?: string;
}

export type Rich =
  | { type: 'timeline'; entries: TimelineEntry[] }
  | { type: 'quote'; quote: QuoteValue }
  | { type: 'facts'; facts: string[] }
  | { type: 'audio'; audio: AudioValue }
  | { type: 'compare'; before: ComparePicture; after: ComparePicture };

export interface RichDetail {
  field: FieldDef;
  rich: Rich;
}

export const isRich = (field: Pick<FieldDef, 'type'>): boolean => RICH_TYPES.includes(field.type as RichType);
/** A kind's fields that are drawn as lines of detail. */
export const plainFields = (fields: FieldDef[]): FieldDef[] => fields.filter((f) => !isRich(f));
/** A kind's fields that are drawn as sections of their own. */
export const richFields = (fields: FieldDef[]): FieldDef[] => fields.filter(isRich);

const bag = (o: unknown): Record<string, unknown> => (o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

/** A file a page may load: a web address, or a path on the same site. Nothing else (no script, no data). */
const fileUrl = (v: unknown): string => {
  const a = bag(v);
  const url = str(a.url) || (typeof v === 'string' ? v.trim() : '');
  return /^https?:\/\//i.test(url) || /^\/[^/]/.test(url) ? url : '';
};

const timelineOf = (v: unknown): TimelineEntry[] =>
  (Array.isArray(v) ? v : [])
    .map((e) => ({ date: str(bag(e).date), title: str(bag(e).title), text: str(bag(e).text) || undefined }))
    .filter((e) => e.date || e.title || e.text);

const quoteOf = (v: unknown): QuoteValue | undefined => {
  if (typeof v === 'string') return v.trim() ? { text: v.trim() } : undefined;
  const q = bag(v);
  const text = str(q.text);
  return text ? { text, by: str(q.by) || undefined, role: str(q.role) || undefined } : undefined;
};

const factsOf = (v: unknown): string[] =>
  typeof v === 'string' ? v.split('\n').map((s) => s.trim()).filter(Boolean) : (Array.isArray(v) ? v : []).map(str).filter(Boolean);

const audioOf = (v: unknown): AudioValue | undefined => {
  const a = bag(v);
  const url = fileUrl(a.file);
  return url ? { url, transcript: str(a.transcript) || undefined } : undefined;
};

const comparePictureOf = (v: unknown): ComparePicture | undefined => {
  const p = bag(v);
  const url = fileUrl(p.image);
  return url ? { url, label: str(p.label) || undefined } : undefined;
};

/** One value, read as its field's type. Nothing when there is nothing to show. */
export const richOf = (type: string | undefined, value: unknown): Rich | undefined => {
  switch (type) {
    case 'timeline': {
      const entries = timelineOf(value);
      return entries.length > 0 ? { type, entries } : undefined;
    }
    case 'quote': {
      const quote = quoteOf(value);
      return quote ? { type, quote } : undefined;
    }
    case 'facts': {
      const facts = factsOf(value);
      return facts.length > 0 ? { type, facts } : undefined;
    }
    case 'audio': {
      const audio = audioOf(value);
      return audio ? { type, audio } : undefined;
    }
    case 'compare': {
      const before = comparePictureOf(bag(value).before);
      const after = comparePictureOf(bag(value).after);
      // One side may have been saved while it is still being made: it is shown when both are there.
      return before && after ? { type, before, after } : undefined;
    }
    default:
      return undefined;
  }
};

/** The exhibit's richer details that have something in them, in the kind's own order. */
export const richDetailsOf = (p: ExhibitProduct | undefined | null, fields: FieldDef[]): RichDetail[] => {
  const values = bag(bag(bag(p?.data).exhibit).details);
  const out: RichDetail[] = [];
  for (const field of richFields(fields)) {
    const rich = richOf(field.type, values[field.key]);
    if (rich) out.push({ field, rich });
  }
  return out;
};

/** Any saved value as plain words: for search, and for a type this app doesn't know yet. */
export const detailText = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) {
    return v.map((e) => (typeof e === 'string' ? e : [str(bag(e).date), str(bag(e).title), str(bag(e).text)].filter(Boolean).join(' '))).filter(Boolean).join('\n');
  }
  const o = bag(v);
  if ('before' in o || 'after' in o) return [str(bag(o.before).label), str(bag(o.after).label)].filter(Boolean).join(' / ');
  if ('file' in o) return str(o.transcript);
  return [str(o.text), str(o.by), str(o.role)].filter(Boolean).join(', ');
};

/** The words in a richer detail, for searching. */
export const richWords = (rich: Rich): string => {
  switch (rich.type) {
    case 'timeline':
      return rich.entries.map((e) => [e.date, e.title, e.text].filter(Boolean).join(' ')).join(' ');
    case 'quote':
      return [rich.quote.text, rich.quote.by, rich.quote.role].filter(Boolean).join(' ');
    case 'facts':
      return rich.facts.join(' ');
    case 'audio':
      return rich.audio.transcript ?? '';
    case 'compare':
      return [rich.before.label, rich.after.label].filter(Boolean).join(' ');
  }
};

/** The note the listing exhibit keeps about each one it lists ("About 3 miles east"), by the listed one's id. */
export const includeNotesOf = (p: ExhibitProduct | undefined | null): Record<string, string> => {
  const notes = bag(bag(bag(p?.data).exhibit).includeNotes);
  const out: Record<string, string> = {};
  for (const [id, note] of Object.entries(notes)) if (typeof note === 'string' && note.trim()) out[id] = note.trim();
  return out;
};
