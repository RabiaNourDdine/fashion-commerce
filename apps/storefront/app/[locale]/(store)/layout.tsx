import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getMessages, isLocale } from '@fc/i18n';
import { SiteFooter, SiteHeader } from '@fc/storefront-ui';
import { CartBagLink } from '../../../components/CartBagLink';
import { StoreNotice } from '../../../components/StoreNotice';
import { isDemoData } from '../../../lib/catalog';
import { storeLinks } from '../../../lib/links';
import { publicSupabase } from '../../../lib/supabase-public';

// Catalog, stock and prices change from the admin: always render fresh.
export const dynamic = 'force-dynamic';

export default async function StoreLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const links = storeLinks(locale);
  const connected = publicSupabase() !== null;
  const demo = connected && (await isDemoData());
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-30 focus:bg-surface focus:p-2"
      >
        {getMessages(locale).store.skipToContent}
      </a>
      {!connected ? <StoreNotice locale={locale} kind="offline" /> : null}
      {demo ? <StoreNotice locale={locale} kind="demo" /> : null}
      <SiteHeader
        locale={locale}
        links={links}
        languageHref={`/${locale === 'ar' ? 'en' : 'ar'}`}
        bag={<CartBagLink locale={locale} />}
      />
      <main id="main" className="flex-1">
        {children as ReactNode}
      </main>
      <SiteFooter locale={locale} links={links} />
    </div>
  );
}
