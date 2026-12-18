import Link from 'next/link';
import type { ReactNode } from 'react';
import { brand, Icon } from '@fc/design-system';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import { NavLinks } from '../../components/NavLinks';
import { SignOutButton } from '../../components/SignOutButton';
import { adminText } from '../../lib/locale';
import { NAV } from '../../lib/nav';
import { staffSession } from '../../lib/session';

// Staff screens always show live data.
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const session = await staffSession();
  const { t, locale } = await adminText();
  const items = NAV.filter((n) => !n.permission || session.permissions.has(n.permission)).map(
    (n) => ({
      href: n.href,
      label: t.nav[n.label],
    }),
  );
  const { data: demo } = await session.supabase
    .from('store_settings')
    .select('value')
    .eq('key', 'store.demo_data')
    .maybeSingle();
  const storeUrl = process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000';

  const nav = (
    <nav aria-label={t.mainNav} className="flex flex-col gap-6">
      <NavLinks items={items} />
      <div className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
        <a
          href={`${storeUrl}/${locale}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 px-3 text-ink hover:underline"
          data-testid="view-store"
        >
          <Icon name="bag" className="size-4" /> {t.viewStore}
        </a>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col">
      {demo?.value === true ? (
        <p
          className="bg-ink px-4 py-2 text-center text-sm text-canvas"
          data-testid="admin-demo-notice"
        >
          {t.demoNotice}
        </p>
      ) : null}
      <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <details className="relative md:hidden">
            <summary
              className="flex size-10 cursor-pointer list-none items-center justify-center rounded-control border border-line"
              aria-label={t.menu}
            >
              <Icon name="menu" className="size-5" />
            </summary>
            <div className="absolute start-0 top-12 z-20 w-64 border border-line bg-surface p-3 shadow-lg">
              {nav}
            </div>
          </details>
          <Link href="/" className="fc-display text-xl text-ink">
            {brand.name}
          </Link>
          <span className="hidden text-sm text-ink-muted sm:inline">{t.title}</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-ink-muted lg:inline" data-testid="staff-name">
            {session.fullName}
          </span>
          <LanguageSwitch locale={locale} />
          <SignOutButton label={t.signOut} />
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 border-e border-line bg-surface p-4 md:block">
          {nav}
        </aside>
        <main id="main" className="min-w-0 flex-1 px-4 py-6 md:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
