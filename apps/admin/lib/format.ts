import { formatMoney, money } from '@fc/domain';
import { FORMATTING_LOCALE, type Locale } from '@fc/i18n';

/** Display only; every amount comes from the database (ADR-05). */
export function dzd(minor: number | null | undefined, locale: Locale): string {
  if (minor === null || minor === undefined) return '—';
  return formatMoney(money(minor, 'DZD'), FORMATTING_LOCALE[locale]);
}

export function dateTime(value: string | null | undefined, locale: Locale): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat(FORMATTING_LOCALE[locale], {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

/** Major units typed by staff ("1500" or "1500.50") to minor units; null if not a valid amount. */
export function toMinor(input: FormDataEntryValue | null): number | null {
  const text = String(input ?? '')
    .trim()
    .replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  return Math.round(Number(text) * 100);
}

export function fromMinor(minor: number | null | undefined): string {
  return minor === null || minor === undefined ? '' : String(minor / 100);
}
