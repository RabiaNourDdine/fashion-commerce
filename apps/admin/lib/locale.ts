import 'server-only';
import { cookies } from 'next/headers';
import { getMessages, isLocale, type Locale } from '@fc/i18n';

export const LOCALE_COOKIE = 'fc_admin_locale';

/** Staff UI language: Arabic by default, English on request (cookie). */
export async function adminLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return value && isLocale(value) ? value : 'ar';
}

export async function adminText() {
  const locale = await adminLocale();
  return { locale, t: getMessages(locale).admin, m: getMessages(locale) };
}
