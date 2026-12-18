import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { Listing } from '../../../../components/Listing';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/women'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale);
  return { title: t.shop.women };
}

export default async function Page({ params, searchParams }: PageProps<'/[locale]/women'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getMessages(locale);
  return (
    <Listing
      locale={locale}
      gender={'women'}
      title={t.shop.women}
      basePath={`/${locale}/women`}
      searchParams={await searchParams}
    />
  );
}
