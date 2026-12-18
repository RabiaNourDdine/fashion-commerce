'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { QuoteResponse } from '@fc/validation';
import { Alert, Button, EmptyState, Skeleton, TextField, buttonClasses } from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';
import { GarmentArt, Price, QuantityStepper, garmentKindFor } from '@fc/storefront-ui';
import { errorCode, problemMessage, storeApi } from '../lib/api';
import { CART_MAX_PER_LINE, cart, useCart, type CartLine } from '../lib/cart';
import { sessionValue, useHydrated } from '../lib/hydrated';
import { QuoteSummary } from './QuoteSummary';

export const COUPON_KEY = 'fc.coupon.v1';

/** Asks the server to price the bag. Recomputed whenever lines or the coupon change. */
export function useQuote(
  lines: CartLine[],
  locale: Locale,
  extra: { coupon?: string; regionId?: number; method?: string; nonce?: number } = {},
) {
  const [state, setState] = useState<{ key: string; quote?: QuoteResponse; failure?: string }>();
  const key = JSON.stringify([
    lines.map((l) => [l.variantId, l.quantity]),
    extra.coupon,
    extra.regionId,
    extra.method,
    extra.nonce,
  ]);
  const empty = lines.length === 0;
  useEffect(() => {
    if (empty) return;
    let live = true;
    const timer = setTimeout(() => {
      storeApi()
        .quote({
          locale,
          items: lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
          coupon_code: extra.coupon || undefined,
          address: extra.regionId ? { region_id: extra.regionId } : undefined,
          shipping_method: extra.method || undefined,
        })
        .then((quote) => live && setState({ key, quote }))
        .catch(
          (e: unknown) =>
            live && setState((s) => ({ key, quote: s?.quote, failure: errorCode(e) })),
        );
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // `key` captures every input that changes the price.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return {
    quote: empty ? undefined : state?.quote,
    failure: state?.key === key ? state.failure : undefined,
    loading: !empty && state?.key !== key,
  };
}

export function lineProblem(locale: Locale, quote: QuoteResponse | undefined, variantId: string) {
  const p = quote?.errors.find((e) => e.variant_id === variantId);
  if (!p) return undefined;
  const t = getMessages(locale).errors as Record<string, string>;
  if (p.code === 'insufficient_stock') {
    return interpolate(t.insufficient_stock_left!, { count: Number(p.available ?? 0) });
  }
  return problemMessage(locale, p.code);
}

export function CartView({ locale }: { locale: Locale }) {
  const t = getMessages(locale);
  const lines = useCart();
  const hydrated = useHydrated();
  const [couponInput, setCouponInput] = useState(() => sessionValue(COUPON_KEY) ?? '');
  const [coupon, setCoupon] = useState(() => sessionValue(COUPON_KEY) ?? '');
  const { quote, failure, loading } = useQuote(lines, locale, { coupon });

  if (!hydrated) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <EmptyState
        title={t.shop.emptyBagTitle}
        body={t.shop.emptyBagBody}
        action={
          <Link href={`/${locale}/shop`} className={buttonClasses('primary')}>
            {t.shop.continueShopping}
          </Link>
        }
      />
    );
  }

  const blocking = (quote?.errors.length ?? 0) > 0;
  const generalProblems = quote?.errors.filter((e) => !e.variant_id) ?? [];

  function applyCoupon(code: string) {
    const value = code.trim().toUpperCase();
    setCoupon(value);
    if (value) sessionStorage.setItem(COUPON_KEY, value);
    else sessionStorage.removeItem(COUPON_KEY);
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <ul
        className="flex flex-col divide-y divide-line border-y border-line"
        data-testid="cart-lines"
      >
        {lines.map((line) => {
          const priced = quote?.lines.find((q) => q.variant_id === line.variantId);
          const problem = lineProblem(locale, quote, line.variantId);
          return (
            <li key={line.variantId} className="flex gap-4 py-5">
              <Link
                href={`/${locale}/p/${line.slug}`}
                className="w-20 shrink-0 bg-raised sm:w-24"
                tabIndex={-1}
                aria-hidden
              >
                <GarmentArt
                  kind={garmentKindFor(line.categorySlug, line.gender)}
                  colour={line.colourHex ?? '#8a8378'}
                  label=""
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/${locale}/p/${line.slug}`}
                      className="font-medium text-ink hover:underline"
                    >
                      {priced?.name ?? line.name}
                    </Link>
                    <p className="text-sm text-ink-muted">{line.optionsLabel}</p>
                  </div>
                  <Price
                    amountMinor={priced?.line_total_minor ?? line.priceMinor * line.quantity}
                    locale={locale}
                  />
                </div>
                {problem ? <p className="text-sm font-medium text-danger">{problem}</p> : null}
                <div className="flex items-center justify-between gap-3">
                  <QuantityStepper
                    locale={locale}
                    value={line.quantity}
                    max={CART_MAX_PER_LINE}
                    onChange={(q) => cart.setQuantity(line.variantId, q)}
                  />
                  <Button variant="quiet" size="sm" onClick={() => cart.remove(line.variantId)}>
                    {t.shop.remove}
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <aside
        className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start"
        aria-label={t.store.summary}
      >
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyCoupon(couponInput);
          }}
        >
          <div className="flex-1">
            <TextField
              label={t.shop.couponLabel}
              optionalLabel={t.shop.optional}
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              autoCapitalize="characters"
              maxLength={32}
            />
          </div>
          <Button type="submit" variant="secondary">
            {t.shop.apply}
          </Button>
        </form>
        {quote?.coupon?.status === 'applied' ? (
          <Alert
            tone="success"
            title={interpolate(t.store.couponApplied, { code: quote.coupon.code })}
          >
            <button
              type="button"
              className="underline"
              onClick={() => {
                setCouponInput('');
                applyCoupon('');
              }}
            >
              {t.shop.remove}
            </button>
          </Alert>
        ) : null}
        {quote?.coupon?.status === 'rejected' ? (
          <Alert tone="warning" title={t.store.couponRejected}>
            {quote.coupon.reason ? problemMessage(locale, `coupon_${quote.coupon.reason}`) : null}
          </Alert>
        ) : null}

        {failure ? (
          <Alert tone="danger" title={problemMessage(locale, failure)} />
        ) : quote ? (
          <div aria-busy={loading} className={loading ? 'opacity-60' : undefined}>
            <QuoteSummary locale={locale} quote={quote} />
            <p className="mt-2 text-xs text-ink-muted">{t.store.deliveryAtCheckout}</p>
          </div>
        ) : (
          <Skeleton className="h-32" />
        )}
        {generalProblems.map((p) => (
          <Alert key={p.code} tone="danger" title={problemMessage(locale, p.code)} />
        ))}

        {blocking || !quote ? (
          <span className={buttonClasses('primary', 'lg', true)} aria-disabled>
            {t.shop.checkout}
          </span>
        ) : (
          <Link
            href={`/${locale}/checkout`}
            className={buttonClasses('primary', 'lg', true)}
            data-testid="go-checkout"
          >
            {t.shop.checkout}
          </Link>
        )}
        <Link href={`/${locale}/shop`} className={buttonClasses('quiet', 'md', true)}>
          {t.shop.continueShopping}
        </Link>
      </aside>
    </div>
  );
}
