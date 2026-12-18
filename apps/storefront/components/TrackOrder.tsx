'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { TrackOrderResponse } from '@fc/validation';
import { Alert, Badge, Button, TextField } from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';
import { Price, TrackingTimeline } from '@fc/storefront-ui';
import { normalizeAlgerianMobile } from '@fc/validation';
import { errorCode, problemMessage, storeApi } from '../lib/api';

const FLOW = [
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'out_for_delivery',
  'delivered',
] as const;
const ORDER_NUMBER = /^[A-Z]{1,6}-\d{4}-\d{6}$/;

export function TrackOrder({
  locale,
  initialOrder,
  initialPhone,
}: {
  locale: Locale;
  initialOrder: string;
  initialPhone: string;
}) {
  const t = getMessages(locale);
  const status = t.orderStatus as Record<string, string>;
  const [order, setOrder] = useState(initialOrder);
  const [phone, setPhone] = useState(initialPhone);
  const [result, setResult] = useState<TrackOrderResponse>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-DZ' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  async function lookup(orderNumber: string, phoneNumber: string) {
    setError(undefined);
    setResult(undefined);
    if (!ORDER_NUMBER.test(orderNumber.trim().toUpperCase()))
      return setError(t.store.orderNumberInvalid);
    if (!normalizeAlgerianMobile(phoneNumber)) return setError(t.shop.phoneError);
    setBusy(true);
    try {
      setResult(
        await storeApi().trackOrder({ order_number: orderNumber.trim(), phone: phoneNumber }),
      );
    } catch (e) {
      const code = errorCode(e);
      setError(code === 'not_found' ? t.store.trackNotFound : problemMessage(locale, code));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!initialOrder || !initialPhone) return;
    const timer = setTimeout(() => void lookup(initialOrder, initialPhone), 0);
    return () => clearTimeout(timer);
    // Runs once for links from the confirmation page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    void lookup(order, phone);
  }

  const reached = new Map((result?.history ?? []).map((h) => [h.status, h.at]));
  const offFlow = result && !FLOW.includes(result.status as (typeof FLOW)[number]);
  const currentIndex = result ? FLOW.indexOf(result.status as (typeof FLOW)[number]) : -1;

  return (
    <div className="grid gap-10 md:grid-cols-[22rem_minmax(0,1fr)]">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <TextField
          label={t.shop.orderNumber}
          name="order"
          dir="ltr"
          placeholder="FC-2026-000123"
          autoCapitalize="characters"
          required
          value={order}
          onChange={(e) => setOrder(e.target.value.toUpperCase())}
        />
        <TextField
          label={t.shop.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          dir="ltr"
          required
          hint={t.store.trackPhoneHint}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Button type="submit" loading={busy} loadingLabel={t.store.loading}>
          {t.shop.track}
        </Button>
        {error ? <Alert tone="danger" title={error} /> : null}
      </form>

      <div aria-live="polite">
        {result ? (
          <section
            className="flex flex-col gap-6 border border-line bg-surface p-6"
            data-testid="track-result"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="fc-display text-2xl text-ink" dir="ltr">
                {result.order_number}
              </h2>
              <Badge
                tone={offFlow ? 'warning' : result.status === 'delivered' ? 'success' : 'accent'}
              >
                {status[result.status] ?? result.status}
              </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-ink-muted">{t.store.placedOn}</dt>
                <dd className="text-ink">{date.format(new Date(result.placed_at))}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">{t.shop.total}</dt>
                <dd className="text-ink">
                  <Price amountMinor={result.total_minor} locale={locale} />
                </dd>
              </div>
              {result.item_count !== null ? (
                <div>
                  <dt className="text-ink-muted">{t.store.items}</dt>
                  <dd className="text-ink">
                    {interpolate(t.shop.results, { count: result.item_count })}
                  </dd>
                </div>
              ) : null}
              {result.tracking_numbers?.length ? (
                <div>
                  <dt className="text-ink-muted">{t.store.trackingNumber}</dt>
                  <dd className="text-ink" dir="ltr">
                    {result.tracking_numbers.join(', ')}
                  </dd>
                </div>
              ) : null}
            </dl>
            {offFlow ? (
              <Alert tone="warning" title={status[result.status] ?? result.status}>
                {t.store.offFlowBody}
              </Alert>
            ) : (
              <TrackingTimeline
                locale={locale}
                steps={FLOW.map((s, i) => ({
                  label: status[s]!,
                  done: i <= currentIndex,
                  at: reached.get(s) ? date.format(new Date(reached.get(s)!)) : undefined,
                }))}
              />
            )}
          </section>
        ) : (
          <p className="border border-dashed border-line p-6 text-ink-muted">
            {t.store.trackIntro}
          </p>
        )}
      </div>
    </div>
  );
}
