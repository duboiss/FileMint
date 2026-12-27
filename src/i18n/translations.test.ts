import { describe, it, expect } from 'vitest';
import { translations, type Language } from './translations';

const LANGUAGES: Language[] = ['fr', 'en', 'es', 'de'];

describe('i18n translations', () => {
  const referenceKeys = Object.keys(translations.fr).sort();

  it('has identical keys across all supported languages', () => {
    for (const lang of LANGUAGES) {
      const keys = Object.keys(translations[lang]).sort();
      const missing = referenceKeys.filter((k) => !keys.includes(k));
      const extra = keys.filter((k) => !referenceKeys.includes(k));

      expect(missing, `Missing keys in "${lang}"`).toEqual([]);
      expect(extra, `Extra keys in "${lang}"`).toEqual([]);
    }
  });

  it('has non-empty trimmed string values for every key in every language', () => {
    for (const lang of LANGUAGES) {
      const dict = translations[lang];
      for (const key of referenceKeys) {
        const value = dict[key as keyof typeof dict];
        expect(typeof value, `${lang}.${key} should be a string`).toBe('string');
        expect(value.trim().length, `${lang}.${key} should not be empty`).toBeGreaterThan(0);
      }
    }
  });

  it('localizes presetNone properly in every language', () => {
    expect(translations.fr.presetNone).toBe('Aucun');
    expect(translations.en.presetNone).toBe('None');
    expect(translations.es.presetNone).toBe('Ninguno');
    expect(translations.de.presetNone).toBe('Keine');
  });

  it('preserves runtime placeholder tokens across all languages', () => {
    const tokenAliases: Record<string, string> = {
      '{nom}': '{name}',
      '{largeur}': '{width}',
      '{hauteur}': '{height}',
      '{qualite}': '{quality}',
      '{qualité}': '{quality}',
      '{profil}': '{profile}',
      '{annee}': '{year}',
      '{année}': '{year}',
      '{mois}': '{month}',
      '{jour}': '{day}',
      '{compteur}': '{count}',
    };
    const extractPlaceholders = (s: string) =>
      Array.from(s.matchAll(/\{[a-zA-Z0-9_é]+\}/g), (m) => tokenAliases[m[0]] ?? m[0]).sort();

    for (const key of referenceKeys) {
      const frPlaceholders = extractPlaceholders(
        translations.fr[key as keyof typeof translations.fr]
      );
      if (frPlaceholders.length === 0) continue;

      for (const lang of LANGUAGES) {
        if (lang === 'fr') continue;
        const langPlaceholders = extractPlaceholders(
          translations[lang][key as keyof typeof translations.fr]
        );
        expect(
          langPlaceholders,
          `Placeholder mismatch for "${key}" between "fr" and "${lang}"`
        ).toEqual(frPlaceholders);
      }
    }
  });
});
