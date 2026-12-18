import { notFound } from 'next/navigation';
import { DIRECTIONS, isDirection } from '@fc/design-system';
import { LOCALES, isLocale } from '@fc/i18n';
import { StyleGuide } from '@fc/storefront-ui';

export const dynamicParams = false;
export const metadata = { title: 'Style guide' };

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => DIRECTIONS.map((direction) => ({ locale, direction })));
}

export default async function StyleGuidePage({
  params,
}: PageProps<'/[locale]/design/[direction]'>) {
  const { locale, direction } = await params;
  if (!isLocale(locale) || !isDirection(direction)) notFound();
  return <StyleGuide locale={locale} direction={direction} />;
}
