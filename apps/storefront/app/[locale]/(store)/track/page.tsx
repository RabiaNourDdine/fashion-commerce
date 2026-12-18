import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { TrackOrder } from '../../../../components/TrackOrder';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/track'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getMessages(locale).shop.trackTitle };
}

export default async function Page({ params, searchParams }: PageProps<'/[locale]/track'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { order, phone } = await searchParams;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="fc-display mb-8 text-4xl text-ink">{getMessages(locale).shop.trackTitle}</h1>
      <TrackOrder
        locale={locale}
        initialOrder={typeof order === 'string' ? order : ''}
        initialPhone={typeof phone === 'string' ? phone : ''}
      />
    </div>
  );
}
