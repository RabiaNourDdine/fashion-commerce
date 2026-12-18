/**
 * Supported locales. Adding French (decision Q2) = add 'fr' here + a messages/fr.json file.
 * Formatting locales use the Algerian region so numbers/currency follow local conventions.
 */
export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ar'; // Pending owner decision Q3.

const RTL_LOCALES: ReadonlySet<string> = new Set(['ar']);

export const FORMATTING_LOCALE: Record<Locale, string> = {
  ar: 'ar-DZ',
  en: 'en-DZ',
};

export type TextDirection = 'rtl' | 'ltr';

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function directionOf(locale: Locale): TextDirection {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr';
}
