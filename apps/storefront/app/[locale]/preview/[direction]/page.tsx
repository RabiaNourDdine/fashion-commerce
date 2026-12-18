import { notFound } from 'next/navigation';
import { DIRECTIONS, isDirection } from '@fc/design-system';
import { LOCALES, isLocale } from '@fc/i18n';
import { PreviewStorefront } from '@fc/storefront-ui';

export const dynamicParams = false;
export const metadata = { title: 'Store preview' };

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => DIRECTIONS.map((direction) => ({ locale, direction })));
}

export default async function PreviewPage({ params }: PageProps<'/[locale]/preview/[direction]'>) {
  const { locale, direction } = await params;
  if (!isLocale(locale) || !isDirection(direction)) notFound();
  const other = locale === 'ar' ? 'en' : 'ar';
  return (
    <PreviewStorefront
      locale={locale}
      direction={direction}
      languageHref={`/${other}/preview/${direction}`}
    />
  );
}
