'use client';

import type { QuoteResponse } from '@fc/validation';
import { getMessages, type Locale } from '@fc/i18n';
import { OrderSummary } from '@fc/storefront-ui';

/** Totals exactly as the server priced them. */
export function QuoteSummary({ locale, quote }: { locale: Locale; quote: QuoteResponse }) {
  const t = getMessages(locale).shop;
  return (
    <OrderSummary
      locale={locale}
      lines={[
        { label: t.subtotal, amountMinor: quote.subtotal_minor },
        ...(quote.discount_minor > 0
          ? [{ label: t.discount, amountMinor: quote.discount_minor, negative: true }]
          : []),
        ...(quote.shipping
          ? [
              {
                label: t.deliveryFee,
                amountMinor: quote.shipping_minor,
                free: quote.shipping_minor === 0,
              },
            ]
          : []),
        { label: t.total, amountMinor: quote.total_minor, emphasis: true },
      ]}
    />
  );
}
