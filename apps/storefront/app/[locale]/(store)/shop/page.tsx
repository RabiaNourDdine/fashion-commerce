import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { Listing } from '../../../../components/Listing';

export async function generateMetadata({ params }: PageProps<'/[locale]/shop'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale);
  return { title: t.store.allProducts };
}

export default async function Page({ params, searchParams }: PageProps<'/[locale]/shop'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  return (
    <Listing
      locale={locale}
      gender={undefined}
      title={t.store.allProducts}
      basePath={`/${locale}/shop`}
      searchParams={await searchParams}
    />
  );
}
