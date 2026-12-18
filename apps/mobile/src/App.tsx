import { useEffect, useState } from 'react';
import { createApiClient } from '@fc/api-client';
import { DEFAULT_LOCALE, directionOf, getMessages, type Locale } from '@fc/i18n';
import { DIRECTIONS, DIRECTION_INFO, type Direction } from '@fc/design-system';
import { ComingSoon, PreviewStorefront } from '@fc/storefront-ui';

type ApiState = 'checking' | 'online' | 'offline' | 'not-configured';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

export function App() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [api, setApi] = useState<ApiState>(apiBaseUrl ? 'checking' : 'not-configured');
  // Phase 3: the same design preview as the website, rendered by the app bundle.
  const [preview, setPreview] = useState<Direction | null>(null);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = directionOf(locale);
  }, [locale]);

  useEffect(() => {
    if (!apiBaseUrl) return;
    createApiClient({ baseUrl: apiBaseUrl, timeoutMs: 8000 })
      .health()
      .then(() => setApi('online'))
      .catch(() => setApi('offline'));
  }, []);

  if (preview) {
    return (
      <>
        <nav className="flex justify-between gap-2 bg-surface px-4 py-2 text-sm">
          <button type="button" className="min-h-11 underline" onClick={() => setPreview(null)}>
            {locale === 'ar' ? 'رجوع' : 'Back'}
          </button>
          <button
            type="button"
            className="min-h-11 underline"
            onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
          >
            {getMessages(locale).common.switchLanguage}
          </button>
        </nav>
        <PreviewStorefront locale={locale} direction={preview} />
      </>
    );
  }

  return (
    <main>
      <nav className="flex justify-end px-6 py-4">
        <button
          type="button"
          className="text-sm text-ink-muted underline"
          onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
        >
          {getMessages(locale).common.switchLanguage}
        </button>
      </nav>
      <ComingSoon locale={locale} />
      <ul className="flex flex-col items-center gap-2 pb-8">
        {DIRECTIONS.map((d) => (
          <li key={d}>
            <button
              type="button"
              className="min-h-11 text-sm text-ink underline"
              onClick={() => setPreview(d)}
            >
              {locale === 'ar' ? 'معاينة التصميم: ' : 'Design preview: '}
              {DIRECTION_INFO[d][locale]}
            </button>
          </li>
        ))}
      </ul>
      <p className="text-center text-xs text-ink-muted" data-testid="api-state">
        API: {api}
      </p>
    </main>
  );
}
