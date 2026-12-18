import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { CatalogError } from '../../../../components/CatalogState';
import { publicSupabase } from '../../../../lib/supabase-public';
import { AccountView } from '../../../../components/AccountView';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/account'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getMessages(locale).shop.account, robots: { index: false } };
}

export default async function Page({ params }: PageProps<'/[locale]/account'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="fc-display mb-8 text-4xl text-ink">{getMessages(locale).shop.account}</h1>
      {publicSupabase() ? <AccountView locale={locale} /> : <CatalogError locale={locale} />}
    </div>
  );
}
