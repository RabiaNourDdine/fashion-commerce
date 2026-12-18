'use client';

import { useParams } from 'next/navigation';
import { Alert, Button } from '@fc/design-system';
import { getMessages, isLocale } from '@fc/i18n';

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  const params = useParams<{ locale: string }>();
  const t = getMessages(isLocale(params.locale) ? params.locale : 'ar').store;
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <Alert
        tone="danger"
        title={t.pageErrorTitle}
        action={
          <Button variant="secondary" size="sm" onClick={reset}>
            {t.retry}
          </Button>
        }
      >
        {t.pageErrorBody}
      </Alert>
    </div>
  );
}
