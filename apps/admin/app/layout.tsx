import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { brand } from '@fc/design-system';
import { directionOf } from '@fc/i18n';
import { adminLocale } from '../lib/locale';
import './globals.css';

export const metadata: Metadata = {
  title: { default: `Admin · ${brand.name}`, template: `%s · Admin · ${brand.name}` },
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const locale = await adminLocale();
  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body className="min-h-screen bg-canvas text-ink antialiased">{children}</body>
    </html>
  );
}
