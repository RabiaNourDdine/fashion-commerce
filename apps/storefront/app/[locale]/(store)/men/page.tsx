import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { Listing } from '../../../../components/Listing';

export async function generateMetadata({ params }: PageProps<'/[locale]/men'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale);
  return { title: t.shop.men };
}

export default async function Page({ params, searchParams }: PageProps<'/[locale]/men'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  return (
    <Listing
      locale={locale}
      gender={'men'}
      title={t.shop.men}
      basePath={`/${locale}/men`}
      searchParams={await searchParams}
    />
  );
}
