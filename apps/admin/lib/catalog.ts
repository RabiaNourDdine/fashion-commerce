import 'server-only';
import type { Locale } from '@fc/i18n';
import type { Db } from './supabase';

/** Category options with the name in the staff member's language (falls back to Arabic). */
export async function categoryOptions(supabase: Db, locale: Locale) {
  const { data } = await supabase
    .from('categories')
    .select('id, slug, is_active, position, category_translations(locale, name)')
    .order('position');
  return (data ?? []).map((c) => {
    const names = c.category_translations as { locale: string; name: string }[];
    return {
      id: c.id,
      slug: c.slug,
      active: c.is_active,
      name:
        names.find((n) => n.locale === locale)?.name ??
        names.find((n) => n.locale === 'ar')?.name ??
        c.slug,
    };
  });
}

export function nameIn(
  rows: { locale: string; name: string }[] | null | undefined,
  locale: Locale,
  fallback: string,
) {
  return (
    rows?.find((r) => r.locale === locale)?.name ??
    rows?.find((r) => r.locale === 'ar')?.name ??
    fallback
  );
}
