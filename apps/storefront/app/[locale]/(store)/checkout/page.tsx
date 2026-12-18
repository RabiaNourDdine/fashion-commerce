import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { CatalogError } from '../../../../components/CatalogState';
import { publicSupabase } from '../../../../lib/supabase-public';
import { CheckoutForm } from '../../../../components/CheckoutForm';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/checkout'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getMessages(locale).shop.checkout, robots: { index: false } };
}

export default async function Page({ params }: PageProps<'/[locale]/checkout'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="fc-display mb-8 text-4xl text-ink">{getMessages(locale).shop.checkout}</h1>
      {publicSupabase() ? <CheckoutForm locale={locale} /> : <CatalogError locale={locale} />}
    </div>
  );
}
