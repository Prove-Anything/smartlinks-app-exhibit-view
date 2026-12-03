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
  | 'exhibit.findWhere'
  | 'exhibit.moreOfKind'
  | 'exhibit.exploreAll'
  | 'exhibit.cameraView'
  | 'exhibit.listed'
  | 'exhibit.listFailed'
  | 'exhibit.backTo'
  | 'exhibit.back'
  // The page's sections, and stepping through them
  | 'section.top'
  | 'section.about'
  | 'section.pictures'
  | 'page.onThisPage'
  | 'page.next'
  | 'page.back'
  | 'page.step'
  | 'rich.transcript'
  | 'rich.before'
  | 'rich.after'
  | 'rich.slide'
  | 'guide.recording'
  | 'guide.recordingSays'
  | 'guide.compare'
  // An exhibit as a card
  | 'card.notOnShow'
  // Explore
  | 'explore.title'
  | 'explore.search'
  | 'explore.clearSearch'
  | 'explore.browseBy'
  | 'explore.byKind'
  | 'explore.byPlace'
  | 'explore.kinds'
  | 'explore.everything'
  | 'explore.seeEverything'
  | 'explore.choosePlace'
  | 'explore.allPlaces'
  | 'explore.findPlace'
  | 'explore.found.one'
  | 'explore.found.many'
  | 'explore.empty.all'
  | 'explore.empty.kind'
  | 'explore.empty.place'
  | 'explore.empty.places'
  | 'explore.empty.search'
  | 'explore.place.missing'
  | 'explore.place.failed'
  | 'explore.more'
  | 'explore.failed.title'
  // What a screen tells a guide that talks to the visitor (never drawn on the page)
  | 'guide.kind'
  | 'guide.onShow'
  | 'guide.explore.everything'
  | 'guide.explore.kind'
  | 'guide.explore.kindUnnamed'
  | 'guide.explore.place'
  | 'guide.explore.placeIn'
  | 'guide.explore.places'
  | 'guide.explore.search'
  | 'guide.explore.names'
  | 'guide.explore.kindsOffered'
  | 'guide.explore.otherKinds'
  | 'guide.explore.placesOffered'
  | 'guide.explore.byPlaceToo'
  // Home-page panels
  | 'panel.seeAll'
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
