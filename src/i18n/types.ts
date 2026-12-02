// =============================================================================
// I18N TYPE DEFINITIONS
// =============================================================================
// Type-safe translation keys and interfaces for the i18n system.
// Add new translation keys here as you extend the translations.
// =============================================================================

/**
 * All available translation keys.
 * Add new keys here to get type-safety in components.
 */
export type TranslationKey =
  | 'common.retry'
  // The visitor's page
  | 'exhibit.details'
  | 'exhibit.reference'
  | 'exhibit.notOnShow'
  | 'exhibit.onLoan'
  | 'exhibit.gone'
  | 'exhibit.pictureOf'
  | 'exhibit.showPicture'
  | 'exhibit.yes'
  | 'exhibit.no'
  // What the page says when it has nothing to draw
  | 'state.loading'
  | 'state.notFound.title'
  | 'state.notFound.body'
  | 'state.failed.title'
  | 'state.failed.body'
  | 'state.none.title'
  | 'state.none.body';

/**
 * Translations object type - maps keys to translated strings
 */
export type Translations = Record<TranslationKey, string>;

/**
 * Partial translations for dynamic overrides
 */
export type PartialTranslations = Partial<Translations>;

/**
 * Language context value interface
 */
export interface LanguageContextValue {
  /** Current language code (e.g., 'en', 'de', 'fr') */
  lang: string;
  /** Update the current language */
  setLang: (lang: string) => void;
  /** Translation function with optional parameter interpolation */
  t: (key: TranslationKey, params?: Record<string, string>) => string;
  /** List of supported language codes */
  supportedLanguages: string[];
}

/**
 * Dynamic i18n configuration stored in SmartLinks appConfig
 */
export interface I18nConfig {
  supportedLanguages?: string[];
  defaultLanguage?: string;
  translations?: Record<string, PartialTranslations>;
}
