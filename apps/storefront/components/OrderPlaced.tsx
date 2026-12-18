'use client';

import Link from 'next/link';
import { buttonClasses, Icon } from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';
import { Price } from '@fc/storefront-ui';
import { sessionValue, useHydrated } from '../lib/hydrated';
import { LAST_ORDER_KEY } from './CheckoutForm';

function readSaved(
  orderNumber: string,
): { number: string; total: number; phone: string } | undefined {
  try {
    const value = JSON.parse(sessionValue(LAST_ORDER_KEY) ?? 'null');
    return value?.number === orderNumber ? value : undefined;
  } catch {
    return undefined; // Nothing saved: the page still shows the order number.
  }
}

/** Confirmation after checkout. The order number comes from the URL; the total from this tab's session. */
export function OrderPlaced({ locale, orderNumber }: { locale: Locale; orderNumber: string }) {
  const t = getMessages(locale);
  const hydrated = useHydrated();
  const saved = hydrated ? readSaved(orderNumber) : undefined;
  const trackHref = `/${locale}/track?order=${encodeURIComponent(orderNumber)}${
    saved ? `&phone=${encodeURIComponent(saved.phone)}` : ''
  }`;
  return (
    <div
      className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-16 text-center"
      data-testid="order-placed"
    >
      <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
        <Icon name="check" className="size-7" />
      </span>
      <h1 className="fc-display text-4xl text-ink">{t.store.orderPlacedTitle}</h1>
      <p className="text-ink-muted">{t.store.orderPlacedBody}</p>
      <dl className="grid w-full grid-cols-2 gap-px border border-line bg-line text-start">
        <div className="bg-surface p-4">
          <dt className="text-sm text-ink-muted">{t.shop.orderNumber}</dt>
          <dd className="font-medium text-ink" dir="ltr" data-testid="order-number">
            {orderNumber}
          </dd>
        </div>
        <div className="bg-surface p-4">
          <dt className="text-sm text-ink-muted">{t.shop.total}</dt>
          <dd className="text-ink">
            {saved ? <Price amountMinor={saved.total} locale={locale} /> : '…'}
          </dd>
        </div>
      </dl>
      <p className="text-sm text-ink-muted">
        {interpolate(t.store.keepNumber, { number: orderNumber })}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href={trackHref} className={buttonClasses('primary')}>
          {t.shop.trackTitle}
        </Link>
        <Link href={`/${locale}/shop`} className={buttonClasses('secondary')}>
          {t.shop.continueShopping}
        </Link>
      </div>
    </div>
  );
}
