import type { ReactNode } from 'react';
import { brand } from '@fc/design-system';

/** Centered card for sign-in and two-factor steps. */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <p className="fc-display text-2xl text-ink">{brand.name}</p>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-ink" data-testid="admin-title">
            {title}
          </h1>
          {subtitle ? <p className="text-ink-muted">{subtitle}</p> : null}
        </div>
        {children}
      </div>
    </main>
  );
}
