// How one detail's value is drawn, by the field's type. A type this app doesn't know is plain text, so a
// field type added to Core Exhibits later still shows.
import type { Detail } from '@/lib/exhibit';
import { markdownHtml, markdownText } from '@/lib/markdown';

export type Shown =
  | { as: 'text'; text: string }
  | { as: 'lines'; text: string }
  | { as: 'formatted'; text: string; html: string }
  | { as: 'link'; text: string; href: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;

/** A web address a visitor can safely follow: http or https only. A bare "example.org/page" gets https. */
const webAddress = (raw: string): URL | null => {
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.') ? url : null;
  } catch {
    return null;
  }
};

/** The visitor's own region for the page's language ("en-GB" for "en"), so a date reads the way they write it. */
const localeFor = (lang: string): string => {
  const own = typeof navigator !== 'undefined' ? navigator.language : '';
  return own && own.toLowerCase().split('-')[0] === lang.toLowerCase().split('-')[0] ? own : lang;
};

export function showValue({ field, value }: Detail, pageLang: string, words: { yes: string; no: string }): Shown {
  const lang = localeFor(pageLang);
  if (typeof value === 'boolean') return { as: 'text', text: value ? words.yes : words.no };

  if (typeof value === 'number') {
    return { as: 'text', text: Number.isFinite(value) ? value.toLocaleString(lang) : String(value) };
  }

  const text = String(value).trim();
  switch (field.type) {
    case 'number': {
      const n = Number(text);
      return { as: 'text', text: text !== '' && Number.isFinite(n) ? n.toLocaleString(lang) : text };
    }
    case 'date': {
      // Only a real calendar date is reformatted. "c. 1503–19" stays exactly as it was typed.
      if (!ISO_DATE.test(text)) return { as: 'text', text };
      const d = new Date(text.length === 10 ? `${text}T00:00:00Z` : text);
      return {
        as: 'text',
        text: Number.isNaN(d.getTime())
          ? text
          : d.toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: text.length === 10 ? 'UTC' : undefined }),
      };
    }
    case 'link': {
      const url = webAddress(text);
      if (!url) return { as: 'text', text };
      const path = url.pathname.replace(/\/$/, '');
      return { as: 'link', href: url.toString(), text: url.hostname.replace(/^www\./, '') + (path.length > 1 && path.length <= 24 ? path : '') };
    }
    case 'longtext':
      // Formatted text (Markdown). `text` is its plain words, for cards and the guide.
      return { as: 'formatted', text: markdownText(text), html: markdownHtml(text) };
    default:
      return text.includes('\n') ? { as: 'lines', text } : { as: 'text', text };
  }
}
