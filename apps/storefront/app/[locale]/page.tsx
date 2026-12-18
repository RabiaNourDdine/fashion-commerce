import Link from 'next/link';
import { ComingSoon } from '@fc/storefront-ui';
import { getMessages, isLocale } from '@fc/i18n';
import { notFound } from 'next/navigation';

export default async function Home({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const other = locale === 'ar' ? 'en' : 'ar';
  return (
    <main>
      <nav className="flex justify-end px-6 py-4">
        <Link href={`/${other}`} hrefLang={other} className="text-sm text-ink-muted underline">
          {getMessages(locale).common.switchLanguage}
        </Link>
      </nav>
      <ComingSoon locale={locale} />
    </main>
  );
}
