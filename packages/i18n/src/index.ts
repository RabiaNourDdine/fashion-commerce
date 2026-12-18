import ar from './messages/ar.json';
import en from './messages/en.json';
import type { Locale } from './locales';

export * from './locales';

export type Messages = typeof en;

const CATALOGS: Record<Locale, Messages> = { ar, en };

export function getMessages(locale: Locale): Messages {
  return CATALOGS[locale];
}
