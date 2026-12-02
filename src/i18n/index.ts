// =============================================================================
// I18N MODULE EXPORTS
// =============================================================================
// Central export point for all i18n utilities.
// Import from '@/i18n' in your components.
// =============================================================================

export { LanguageProvider, useLanguage, createTranslator } from './LanguageContext';
export type {
  TranslationKey,
  Translations,
  PartialTranslations,
  LanguageContextValue,
  I18nConfig,
} from './types';
