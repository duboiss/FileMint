import type { Language, TranslationDictionary } from './types';
import { fr } from './locales/fr';
import { en } from './locales/en';
import { es } from './locales/es';
import { de } from './locales/de';

export type { Language, TranslationDictionary };

export const translations: Record<Language, TranslationDictionary> = {
  fr,
  en,
  es,
  de,
};

export const getSystemLanguage = (): Language => {
  if (typeof navigator !== 'undefined' && navigator.language) {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('fr')) return 'fr';
    if (lang.startsWith('es')) return 'es';
    if (lang.startsWith('de')) return 'de';
  }
  return 'en';
};
