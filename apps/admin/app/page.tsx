import { brand } from '@fc/design-system';
import { getMessages } from '@fc/i18n';

export default function AdminHome() {
  const en = getMessages('en').admin;
  const ar = getMessages('ar').admin;
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-3 px-6">
      <p className="text-sm uppercase tracking-widest text-ink-muted">{brand.name}</p>
      <h1 className="text-3xl font-semibold" data-testid="admin-title">
        {en.title}
      </h1>
      <p className="text-ink-muted">{en.restricted}</p>
      <p dir="rtl" lang="ar" className="text-ink-muted">
        {ar.title} — {ar.restricted}
      </p>
      <p className="mt-6 border-t border-line pt-4 text-sm text-ink-muted">
        Staff sign-in with mandatory two-factor authentication is built in Phase 5.
      </p>
    </main>
  );
}
