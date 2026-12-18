import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { OrderPlaced } from '../../../../../components/OrderPlaced';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/checkout/done'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getMessages(locale).store.orderPlacedTitle, robots: { index: false } };
}

export default async function Page({ params, searchParams }: PageProps<'/[locale]/checkout/done'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { order } = await searchParams;
  const number = typeof order === 'string' && /^[A-Z]{1,6}-\d{4}-\d{6}$/.test(order) ? order : null;
  if (!number) notFound();
  return <OrderPlaced locale={locale} orderNumber={number} />;
}
