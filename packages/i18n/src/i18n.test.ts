import { describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, LOCALES, directionOf, getMessages, isLocale, interpolate } from './index';

function keyPaths(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object') return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
}

describe('i18n', () => {
  it('Arabic is RTL, English is LTR', () => {
    expect(directionOf('ar')).toBe('rtl');
    expect(directionOf('en')).toBe('ltr');
  });

  it('validates locales', () => {
    expect(isLocale('ar')).toBe(true);
    expect(isLocale('xx')).toBe(false);
    expect(LOCALES).toContain(DEFAULT_LOCALE);
  });

  it('every locale has exactly the same message keys, none empty', () => {
    const reference = keyPaths(getMessages('en')).sort();
    for (const locale of LOCALES) {
      const messages = getMessages(locale);
      expect(keyPaths(messages).sort()).toEqual(reference);
      for (const path of reference) {
        const v = path
          .split('.')
          .reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], messages);
        expect(typeof v === 'string' && v.trim().length > 0, `${locale}:${path}`).toBe(true);
      }
    }
  });
});

describe('interpolate', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(interpolate('{count} pieces, {x}', { count: 3 })).toBe('3 pieces, {x}');
  });
});
