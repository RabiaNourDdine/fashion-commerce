'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isLocale } from '@fc/i18n';
import { LOCALE_COOKIE } from './locale';
import { serverSupabase } from './supabase';

export async function signOut() {
  await (await serverSupabase()).auth.signOut();
  redirect('/login');
}

export async function setLanguage(form: FormData) {
  const locale = String(form.get('locale'));
  if (isLocale(locale)) {
    (await cookies()).set(LOCALE_COOKIE, locale, {
      path: '/',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  const back = (await headers()).get('referer');
  redirect(back ? new URL(back).pathname + new URL(back).search : '/');
}
