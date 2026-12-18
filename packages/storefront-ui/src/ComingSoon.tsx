import { brand } from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';

/**
 * Phase 1 placeholder screen, rendered by BOTH the website and the Android app to prove
 * that customer UI is written once and shared. Replaced by real screens in Phase 4.
 */
export function ComingSoon({ locale }: { locale: Locale }) {
  const t = getMessages(locale).common;
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-4xl tracking-wide text-ink">{brand.name}</h1>
      <p className="text-lg text-ink-muted">{t.brandTagline}</p>
      <p
        className="rounded-control border border-line px-4 py-2 text-sm text-ink-muted"
        data-testid="coming-soon"
      >
        {t.comingSoon}
      </p>
    </section>
  );
}
