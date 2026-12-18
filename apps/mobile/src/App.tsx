import { useEffect, useState } from 'react';
import { createApiClient } from '@fc/api-client';
import { DEFAULT_LOCALE, directionOf, getMessages, type Locale } from '@fc/i18n';
import { ComingSoon } from '@fc/storefront-ui';

type ApiState = 'checking' | 'online' | 'offline' | 'not-configured';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

export function App() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const [api, setApi] = useState<ApiState>(apiBaseUrl ? 'checking' : 'not-configured');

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
      <p className="text-center text-xs text-ink-muted" data-testid="api-state">
        API: {api}
      </p>
    </main>
  );
}
