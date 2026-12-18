import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { CartView } from '../../../../components/CartView';

export async function generateMetadata({ params }: PageProps<'/[locale]/cart'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getMessages(locale).shop.yourBag, robots: { index: false } };
}

export default async function Page({ params }: PageProps<'/[locale]/cart'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="fc-display mb-8 text-4xl text-ink">{getMessages(locale).shop.yourBag}</h1>
      <CartView locale={locale} />
    </div>
  );
}
