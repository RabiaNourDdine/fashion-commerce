import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { brand } from '@fc/design-system';
import './globals.css';

export const metadata: Metadata = {
  title: `Admin · ${brand.name}`,
  robots: { index: false, follow: false, nocache: true },
};

// Staff UI language selection arrives with authentication in Phase 5.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
