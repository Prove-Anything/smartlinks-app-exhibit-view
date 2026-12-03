// The app's own words: English keys in public/i18n/en.json, read with the SDK's i18n helper.
// The platform adds the other languages at publish time; the host says which one is in use.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { i18n } from '@proveanything/smartlinks';
import en from '../../public/i18n/en.json';

export type TranslationKey = string;
export type T = (key: TranslationKey, params?: Record<string, string | number>) => string;

// The English ships inside the bundle too, so a panel mounted by a host always has words to show.
let started: Promise<void> | undefined;
export const i18nReady = (): Promise<void> => (started ??= i18n.init({ catalogs: { en } }).catch(() => undefined));
export const fmt = i18n.format;

const t: T = (key, params) => i18n.t(key, params);

/** The words and the language in use; re-renders when the language changes. */
export function useLanguage(): { t: T; lang: string } {
  useSyncExternalStore(i18n.subscribe, i18n.snapshot);
  return { t, lang: i18n.language() };
}

/** For a container or widget a host mounts: waits for the words, and sets the host's `lang` as the language in use. Returns true once ready. */
export function useHostLanguage(lang?: string): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void i18nReady().then(() => (lang ? i18n.setLanguage(lang.trim()) : undefined)).catch(() => undefined).then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [lang]);
  useSyncExternalStore(i18n.subscribe, i18n.snapshot);
  return ready;
}
