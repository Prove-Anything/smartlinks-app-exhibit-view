// =============================================================================
// LANGUAGE CONTEXT
// =============================================================================
// React context for managing language state and translations.
// Provides the `t()` function for type-safe translations.
// =============================================================================

import React, { createContext, useContext, useState, useCallback, useMemo, ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { LanguageContextValue, TranslationKey, PartialTranslations } from './types';

// Import static translations
import en from './locales/en.json';
import de from './locales/de.json';
import fr from './locales/fr.json';

// Static translations map
const staticTranslations: Record<string, PartialTranslations> = {
  en: en as PartialTranslations,
  de: de as PartialTranslations,
  fr: fr as PartialTranslations,
};

// Supported languages (add more as needed)
const SUPPORTED_LANGUAGES = ['en', 'de', 'fr'];
const DEFAULT_LANGUAGE = 'en';

// Create context with undefined default (must be used within provider)
const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

/**
 * Detect language from various sources in priority order:
 * 1. URL parameter (?lang=de)
 * 2. localStorage preference
 * 3. Browser language
 * 4. Default fallback
 */
function detectLanguage(urlLang: string | null): string {
  // Priority 1: URL parameter
  if (urlLang && SUPPORTED_LANGUAGES.includes(urlLang)) {
    return urlLang;
  }

  // Priority 2: localStorage
  const storedLang = localStorage.getItem('smartlinks-lang');
  if (storedLang && SUPPORTED_LANGUAGES.includes(storedLang)) {
    return storedLang;
  }

  // Priority 3: Browser language
  const browserLang = navigator.language.split('-')[0];
  if (SUPPORTED_LANGUAGES.includes(browserLang)) {
    return browserLang;
  }

  // Priority 4: Default
  return DEFAULT_LANGUAGE;
}

interface LanguageProviderProps {
  children: ReactNode;
  /** Optional dynamic translations from SmartLinks appConfig */
  dynamicTranslations?: Record<string, PartialTranslations>;
}

/**
 * Language provider component.
 * Wrap your app with this to enable translations.
 */
export const LanguageProvider: React.FC<LanguageProviderProps> = ({
  children,
  dynamicTranslations = {},
}) => {
  const [searchParams] = useSearchParams();
  const urlLang = searchParams.get('lang');

  // Initialize language from detection
  const [lang, setLangState] = useState(() => detectLanguage(urlLang));

  // Update language and persist to localStorage
  const setLang = useCallback((newLang: string) => {
    if (SUPPORTED_LANGUAGES.includes(newLang)) {
      setLangState(newLang);
      localStorage.setItem('smartlinks-lang', newLang);
    }
  }, []);

  // Build merged translations: static defaults + dynamic overrides
  const translations = useMemo(() => {
    return {
      ...(staticTranslations[DEFAULT_LANGUAGE] || {}), // English fallback
      ...(staticTranslations[lang] || {}),              // Static for current lang
      ...(dynamicTranslations[lang] || {}),             // Dynamic overrides
    };
  }, [lang, dynamicTranslations]);

  // Translation function with parameter interpolation
  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string>): string => {
      let text = translations[key] || key;

      // Interpolate parameters: {{name}} -> value
      if (params) {
        Object.entries(params).forEach(([param, value]) => {
          text = text.replace(new RegExp(`{{${param}}}`, 'g'), value);
        });
      }

      return text;
    },
    [translations]
  );

  const value: LanguageContextValue = useMemo(
    () => ({
      lang,
      setLang,
      t,
      supportedLanguages: SUPPORTED_LANGUAGES,
    }),
    [lang, setLang, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

/**
 * Hook to access language context.
 * Must be used within a LanguageProvider.
 */
export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

/**
 * Standalone translation function for widgets that receive translations as props.
 * Use this when you can't use the React context (e.g., in widgets).
 */
export function createTranslator(
  lang: string = 'en',
  overrides: PartialTranslations = {}
) {
  const translations = {
    ...(staticTranslations[DEFAULT_LANGUAGE] || {}),
    ...(staticTranslations[lang] || {}),
    ...overrides,
  };

  return (key: TranslationKey, params?: Record<string, string>): string => {
    let text = translations[key] || key;

    if (params) {
      Object.entries(params).forEach(([param, value]) => {
        text = text.replace(new RegExp(`{{${param}}}`, 'g'), value);
      });
    }

    return text;
  };
}
