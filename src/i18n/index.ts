// The app's own words: English keys in public/i18n/en.json, read with the SDK's per-app words (i18n.forApp).
//
// The other languages are in this repo too: public/i18n/<lang>.json (fr.json, de.json…), written when the
// app is translated and shipped beside the bundle. They are NOT bundled into the code: at run time the SDK
// DOWNLOADS the one in use from i18n/ beside this bundle (a static file, not an API call). So if a key shows
// English, first look it up in public/i18n/<lang>.json. If the translation is there, the file isn't being
// read: check which <lang>.json was fetched and from where (network list, filter "i18n/").
//
// Why forApp and not i18n.init / i18n.t: in Portal this app's container and widgets are mounted inside
// Portal's own page and share Portal's SDK. There i18n.t reads PORTAL's words and i18n.init fetches from
// beside Portal's page, so this app's keys were never found and stayed English (SDK 2.2.5, docs/i18n.md).
// forApp keeps this app's catalogs apart and fetches them from beside this bundle (import.meta.url).
// The language itself stays the page's: the host sets it, and these words follow.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { i18n } from '@proveanything/smartlinks';
import en from '../../public/i18n/en.json';

export type TranslationKey = string;
export type T = (key: TranslationKey, params?: Record<string, string | number>) => string;

type Words = ReturnType<typeof i18n.forApp>;
/** The SDK's i18n as the host provides it: missing on hosts older than SDK 2.2.1. */
const hostI18n = i18n as Partial<typeof i18n> | undefined;
type Catalog = { [key: string]: string | Catalog };

/**
 * A host whose SDK is older than 2.2.5 has no forApp (a container uses the HOST's SDK, not ours), and one
 * older than 2.2.1 has no i18n at all. Calling either there would stop the whole panel, so show this app's
 * English instead until the host is updated.
 */
function englishOnly(cat: Catalog): Words {
  const find = (key: string): string | undefined => {
    let at: string | Catalog | undefined = cat;
    for (const part of key.split('.')) at = typeof at === 'object' ? at[part] : undefined;
    return typeof at === 'string' ? at : undefined;
  };
  const t = ((key: string, values?: Record<string, unknown>) => {
    const count = values?.count;
    const text =
      (typeof count === 'number' ? find(`${key}_${count === 1 ? 'one' : 'other'}`) ?? find(`${key}_other`) : undefined) ??
      find(key) ??
      key;
    return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, name: string) => (values && name in values ? String(values[name]) : all));
  }) as Words['t'];
  return {
    ready: Promise.resolve(),
    t,
    has: () => false,
    language: () => hostI18n?.language?.() ?? 'en',
    subscribe: (fn) => hostI18n?.subscribe?.(fn) ?? (() => undefined),
    snapshot: () => hostI18n?.snapshot?.() ?? 0,
  };
}

// The English ships inside the bundle, so a panel mounted by a host always has words to show.
const words: Words =
  typeof hostI18n?.forApp === 'function' ? hostI18n.forApp({ catalogs: { en }, moduleUrl: import.meta.url }) : englishOnly(en as Catalog);

/**
 * For this app's own pages (index.html, admin.html), where the page is ours: start the SDK's language
 * from the host's `?lang=` and its live messages, then wait for these words. Never from a container or
 * widget: there the page, and its language, are the host's.
 */
let started: Promise<void> | undefined;
export const i18nReady = (): Promise<void> =>
  (started ??= i18n.init().then(() => words.ready).catch(() => undefined));
export const fmt = hostI18n?.format;

const t: T = (key, params) => words.t(key, params);

/** The words and the language in use; re-renders when the language changes. */
export function useLanguage(): { t: T; lang: string } {
  useSyncExternalStore(words.subscribe, words.snapshot);
  return { t, lang: words.language() };
}

/** For a container or widget a host mounts: waits for the words in the host's `lang`. Returns true once ready. */
export function useHostLanguage(lang?: string): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    // The host's language is normally set already; this covers a host that only passes the prop.
    void words.ready
      .then(() => (lang ? hostI18n?.setLanguage?.(lang.trim()) : undefined))
      .catch(() => undefined)
      .then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [lang]);
  useSyncExternalStore(words.subscribe, words.snapshot);
  return ready;
}
