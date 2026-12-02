// =============================================================================
// A page's own colour and lettering, on top of the site's.
//
// The colour is handed to the stylesheet as two variables on the page's own element (--ev-accent and the
// colour that reads on it); tokens.css turns them into the page's accent, and lightens the colour where
// the page is dark. Nothing is set when the business hasn't chosen: the site's own theme stands.
//
// The lettering uses what the visitor's phone already has. No font is fetched.
// =============================================================================
import type { CSSProperties } from 'react';
import { isColour, type DisplaySettings, type TypeStyle } from '@/lib/display';

/** The colours offered. Each is dark enough for white words on it and for use as words on white. */
export const ACCENTS: Array<{ value: string; name: string }> = [
  { value: '#b45309', name: 'Amber' },
  { value: '#9a3412', name: 'Terracotta' },
  { value: '#be123c', name: 'Rose' },
  { value: '#047857', name: 'Green' },
  { value: '#0f766e', name: 'Teal' },
  { value: '#0369a1', name: 'Sky blue' },
  { value: '#1d4ed8', name: 'Blue' },
  { value: '#6d28d9', name: 'Violet' },
  { value: '#334155', name: 'Slate' },
];

const SERIF = "Georgia, 'Iowan Old Style', 'Palatino Linotype', 'Times New Roman', serif";
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
const ROUND = "ui-rounded, 'SF Pro Rounded', 'Nunito', 'Quicksand', 'Trebuchet MS', system-ui, sans-serif";

/** The headings' and the words' lettering for each style. `site` sets neither. */
export const TYPE_FONTS: Record<TypeStyle, { heading?: string; body?: string }> = {
  site: {},
  classic: { heading: SERIF },
  modern: { heading: SANS, body: SANS },
  friendly: { heading: ROUND, body: ROUND },
};

/** Black or white, whichever reads on this colour. */
export const readsOn = (hex: string): string => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#111827' : '#ffffff';
};

/** #rrggbb as the "h s% l%" the app's own palette is written in (tokens.css). */
const hslOf = (hex: string): string => {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const hue = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return `${Math.round((hue * 60 + 360) % 360)} ${Math.round(sat * 100)}% ${Math.round(l * 100)}%`;
};

/** What the page's own element carries: a class when it has its own colour, and the variables. */
export const lookOf = (settings: Pick<DisplaySettings, 'accent' | 'type'>): { className: string; style: CSSProperties } => {
  const style: Record<string, string> = {};
  const coloured = isColour(settings.accent);
  if (coloured) {
    style['--ev-accent'] = settings.accent;
    style['--ev-on-accent'] = readsOn(settings.accent);
    // The same colour for anything on the page still reading the app's own palette rather than the site's
    // tokens (the admin screens' stylesheet does).
    style['--primary'] = hslOf(settings.accent);
    style['--primary-foreground'] = hslOf(readsOn(settings.accent));
    style['--ring'] = hslOf(settings.accent);
  }
  const fonts = TYPE_FONTS[settings.type] ?? {};
  if (fonts.heading) style['--sl-font-heading'] = fonts.heading;
  if (fonts.body) style.fontFamily = fonts.body;
  return { className: coloured ? 'exhibit-look' : '', style: style as CSSProperties };
};
