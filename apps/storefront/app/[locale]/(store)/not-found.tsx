'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { EmptyState, buttonClasses } from '@fc/design-system';
import { getMessages, isLocale } from '@fc/i18n';

export default function NotFound() {
  const params = useParams<{ locale: string }>();
  const locale = isLocale(params.locale) ? params.locale : 'ar';
  const t = getMessages(locale);
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        title={t.store.notFoundTitle}
        body={t.store.notFoundBody}
        action={
          <Link href={`/${locale}/shop`} className={buttonClasses('primary')}>
            {t.shop.continueShopping}
          </Link>
        }
      />
    </div>
  );
}
