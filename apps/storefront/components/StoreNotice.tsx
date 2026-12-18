import { getMessages, type Locale } from '@fc/i18n';

/** Shown while the database holds demo data, or when the store has no backend configured. */
export function StoreNotice({ locale, kind }: { locale: Locale; kind: 'demo' | 'offline' }) {
  const t = getMessages(locale).store;
  return (
    <p
      role="note"
      data-testid={`notice-${kind}`}
      className="bg-ink px-4 py-2 text-center text-sm text-canvas"
    >
      {kind === 'demo' ? t.demoNotice : t.offlineNotice}
    </p>
  );
}
