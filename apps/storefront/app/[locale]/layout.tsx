import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import '../globals.css';
import { brand } from '@fc/design-system';
import { LOCALES, directionOf, getMessages, isLocale } from '@fc/i18n';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: { default: brand.name, template: `%s · ${brand.name}` },
    description: getMessages(locale).common.brandTagline,
    // Placeholder site: keep out of search engines until launch (Phase 8).
    robots: { index: false, follow: false },
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body className="min-h-screen antialiased">{children as ReactNode}</body>
    </html>
  );
}
