// The business's own words (exhibit names and descriptions, kind names, place names, detail labels and
// values), put into the visitor's language by the platform's translations (translations.resolve). The
// platform translates once, caches it, and a business can correct it in Studio. Anything that can't be
// translated stays exactly as saved: a failed or slow lookup never hides the content.
import * as SL from '@proveanything/smartlinks';
import type { ExhibitProduct, FieldDef } from '@/lib/exhibit';

const URLISH = /^(https?:\/\/|www\.|mailto:|tel:)/i;
const DATEISH = /^\d{4}-\d{2}-\d{2}([T ].*)?$/;

/** Words worth sending: something with a letter in it that isn't an address or a calendar date. */
const worth = (s: unknown): s is string => typeof s === 'string' && s.trim() !== '' && /\p{L}/u.test(s) && !URLISH.test(s.trim()) && !DATEISH.test(s.trim());

/** Each distinct text translated once, by field (the same word can mean different things in different places). */
export async function translateTexts(collectionId: string, lang: string, texts: string[], field: string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const unique = [...new Set(texts.filter(worth))];
  if (!lang || unique.length === 0) return out;
  try {
    const res = await SL.translations.resolve({
      collectionId,
      targetLanguage: lang,
      contentType: 'text/plain',
      context: { surface: 'exhibit-view', field },
      texts: unique,
    });
    for (const item of res.items ?? []) {
      if (typeof item.translatedText === 'string' && item.translatedText.trim() !== '') out.set(item.sourceText ?? unique[item.index], item.translatedText);
    }
  } catch {
    // Show it as saved.
  }
  return out;
}

const swap = (m: Map<string, string>, s: string | undefined | null) => (typeof s === 'string' ? (m.get(s) ?? s) : s);
const SKIP = new Set(['url', 'id', 'thumbnail', 'image', 'file']);
/** Every piece of wording inside a richer detail (timeline, quote, facts, transcript, labels), leaving files and addresses alone. */
function collect(v: unknown, out: string[]): void {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => collect(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) collect(x, out);
}
function replace(m: Map<string, string>, v: unknown): unknown {
  if (typeof v === 'string') return swap(m, v);
  if (Array.isArray(v)) return v.map((x) => replace(m, x));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SKIP.has(k) ? x : replace(m, x)]));
  return v;
}

const bag = (o: unknown): Record<string, unknown> => (o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : {});

/** The exhibits with their name, description and text details in the visitor's language. */
export async function translateProducts<P extends ExhibitProduct>(collectionId: string, lang: string, products: P[]): Promise<P[]> {
  if (!lang || products.length === 0) return products;
  const names: string[] = [];
  const descriptions: string[] = [];
  const details: string[] = [];
  for (const p of products) {
    if (p.name) names.push(p.name);
    if (p.description) descriptions.push(p.description);
    for (const v of Object.values(bag(bag(bag(p.data).exhibit).details))) collect(v, details);
  }
  const [n, d, v] = await Promise.all([
    translateTexts(collectionId, lang, names, 'exhibit-name'),
    translateTexts(collectionId, lang, descriptions, 'exhibit-description'),
    translateTexts(collectionId, lang, details, 'exhibit-detail'),
  ]);
  return products.map((p) => {
    const exhibit = bag(bag(p.data).exhibit);
    const values = bag(exhibit.details);
    const swapped = Object.fromEntries(Object.entries(values).map(([k, val]) => [k, replace(v, val)]));
    return {
      ...p,
      name: swap(n, p.name) ?? p.name,
      description: swap(d, p.description),
      data: p.data ? { ...p.data, exhibit: { ...exhibit, details: swapped } } : p.data,
    };
  });
}

/** Names the business gave (a kind's, a place's), in the visitor's language. */
export async function translateNames<T extends { name?: string }>(collectionId: string, lang: string, items: T[], field: string): Promise<T[]> {
  const m = await translateTexts(collectionId, lang, items.map((i) => i.name ?? ''), field);
  return m.size ? items.map((i) => (i.name ? { ...i, name: swap(m, i.name) ?? i.name } : i)) : items;
}

/** A kind's field labels, help, choices and list heading, in the visitor's language. */
export async function translateKindFields<K extends { fields?: FieldDef[]; listHeading?: string }>(collectionId: string, lang: string, kinds: Record<string, K> | undefined): Promise<Record<string, K> | undefined> {
  if (!kinds || !lang) return kinds;
  const texts: string[] = [];
  for (const k of Object.values(kinds)) {
    if (k?.listHeading) texts.push(k.listHeading);
    for (const f of k?.fields ?? []) texts.push(f.label, ...(f.help ? [f.help] : []), ...(f.options ?? []));
  }
  const m = await translateTexts(collectionId, lang, texts, 'exhibit-field');
  if (!m.size) return kinds;
  return Object.fromEntries(
    Object.entries(kinds).map(([key, k]) => [
      key,
      {
        ...k,
        listHeading: swap(m, k?.listHeading) ?? undefined,
        fields: (k?.fields ?? []).map((f) => ({ ...f, label: swap(m, f.label) ?? f.label, help: swap(m, f.help) ?? undefined, options: f.options?.map((o) => swap(m, o) ?? o) })),
      },
    ]),
  ) as Record<string, K>;
}
