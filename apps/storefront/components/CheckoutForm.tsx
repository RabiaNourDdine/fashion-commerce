'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ApiClientError } from '@fc/api-client';
import {
  Alert,
  Button,
  ChoiceGroup,
  EmptyState,
  SelectField,
  Skeleton,
  TextAreaField,
  TextField,
  buttonClasses,
} from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';
import { CheckoutSteps, Price } from '@fc/storefront-ui';
import { normalizeAlgerianMobile } from '@fc/validation';
import { errorCode, problemMessage, storeApi } from '../lib/api';
import { cart, useCart } from '../lib/cart';
import { sessionValue, useHydrated } from '../lib/hydrated';
import { browserSupabase } from '../lib/supabase-browser';
import { COUPON_KEY, lineProblem, useQuote } from './CartView';
import { QuoteSummary } from './QuoteSummary';

interface Region {
  id: number;
  code: string;
  name_ar: string;
  name_latin: string;
}
interface Municipality {
  id: number;
  name_ar: string;
  name_latin: string;
}
interface PickupPoint {
  id: string;
  name: string;
  address: string | null;
}
interface ShippingOption {
  method: string;
  label: string;
  requires_pickup_point: boolean;
  price_minor: number;
  free_over_minor: number | null;
  est_days_min: number | null;
  est_days_max: number | null;
  pickup_points: PickupPoint[] | null;
}

export const LAST_ORDER_KEY = 'fc.lastOrder.v1';

export function CheckoutForm({ locale }: { locale: Locale }) {
  const t = getMessages(locale);
  const router = useRouter();
  const lines = useCart();
  const supabase = browserSupabase();
  const hydrated = useHydrated();
  const [coupon] = useState(() => sessionValue(COUPON_KEY) ?? '');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [regions, setRegions] = useState<Region[]>();
  const [regionId, setRegionId] = useState<number>();
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [municipalityId, setMunicipalityId] = useState<number>();
  const [options, setOptions] = useState<ShippingOption[]>();
  const [method, setMethod] = useState('');
  const [pickupId, setPickupId] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [landmark, setLandmark] = useState('');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<{ title: string; body?: string }>();
  const [placing, setPlacing] = useState(false);
  const [nonce, setNonce] = useState(0);
  const attempt = useRef<{ key: string; body: string }>(undefined);
  const latin = locale !== 'ar';

  useEffect(() => {
    supabase
      .from('regions')
      .select('id, code, name_ar, name_latin')
      .order('code')
      .then(({ data, error }) => setRegions(error ? [] : (data as Region[])));
  }, [supabase]);

  function chooseRegion(id: number | undefined) {
    setRegionId(id);
    setMunicipalities([]);
    setMunicipalityId(undefined);
    setOptions(undefined);
    setMethod('');
    setPickupId('');
  }

  useEffect(() => {
    if (!regionId) return;
    supabase
      .from('municipalities')
      .select('id, name_ar, name_latin')
      .eq('region_id', regionId)
      .order(latin ? 'name_latin' : 'name_ar')
      .then(({ data }) => setMunicipalities((data as Municipality[]) ?? []));
    supabase
      .rpc('catalog_v1_shipping_options', { p_region_id: regionId, p_locale: locale })
      .then(({ data }) => {
        const list = (data as unknown as ShippingOption[]) ?? [];
        setOptions(list);
        if (list.length === 1) setMethod(list[0]!.method);
      });
  }, [regionId, supabase, locale, latin]);

  const { quote, failure, loading } = useQuote(lines, locale, {
    coupon,
    regionId,
    method: method || undefined,
    nonce,
  });

  if (!hydrated) return <Skeleton className="h-96" />;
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

  const option = options?.find((o) => o.method === method);
  const problems = quote?.errors ?? [];
  const ready = quote && problems.length === 0 && quote.shipping && !loading;

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = t.store.nameRequired;
    if (!normalizeAlgerianMobile(phone)) e.phone = t.shop.phoneError;
    if (!regionId) e.region = t.store.chooseWilaya;
    if (!municipalityId) e.municipality = t.store.chooseCommune;
    if (!method) e.method = t.store.chooseMethod;
    if (option?.requires_pickup_point && !pickupId) e.pickup = t.store.choosePickup;
    if (!option?.requires_pickup_point && addressLine.trim().length < 3)
      e.address = t.store.addressRequired;
    return e;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitError(undefined);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    if (!quote || !ready) return;
    const body = {
      locale,
      channel: 'web' as const,
      items: lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
      contact: { full_name: name.trim(), phone },
      address: {
        region_id: regionId!,
        municipality_id: municipalityId!,
        // A pickup-point order still records the customer's commune; the office is the destination.
        address_line: option?.requires_pickup_point
          ? addressLine.trim() || option.pickup_points?.find((p) => p.id === pickupId)?.name || '-'
          : addressLine.trim(),
        landmark: landmark.trim() || undefined,
      },
      shipping_method: method,
      pickup_point_id: option?.requires_pickup_point ? pickupId : undefined,
      coupon_code: quote.coupon?.status === 'applied' ? quote.coupon.code : undefined,
      customer_note: note.trim() || undefined,
      expected_total_minor: quote.total_minor,
    };
    // Same body = same attempt = same Idempotency-Key, so a retry never creates a second order.
    const serialized = JSON.stringify(body);
    if (attempt.current?.body !== serialized) {
      attempt.current = { key: crypto.randomUUID(), body: serialized };
    }
    setPlacing(true);
    try {
      const order = await storeApi({ createGuest: true }).placeOrder(body, attempt.current.key);
      sessionStorage.setItem(
        LAST_ORDER_KEY,
        JSON.stringify({ number: order.order_number, total: order.total_minor, phone }),
      );
      sessionStorage.removeItem(COUPON_KEY);
      cart.clear();
      router.push(`/${locale}/checkout/done?order=${encodeURIComponent(order.order_number)}`);
    } catch (error) {
      const code = errorCode(error);
      if (code === 'price_changed') {
        setSubmitError({ title: t.shop.priceChangedTitle, body: t.shop.priceChangedBody });
        setNonce((n) => n + 1); // fetch the new total so the customer can review it
      } else if (code === 'invalid_phone') {
        setFieldErrors({ phone: t.shop.phoneError });
      } else {
        setSubmitError({
          title: problemMessage(locale, code),
          body:
            error instanceof ApiClientError && error.status === null
              ? t.store.retryHint
              : undefined,
        });
      }
    } finally {
      setPlacing(false);
    }
  }

  const regionLabel = (r: Region) => `${r.code} ${latin ? r.name_latin : r.name_ar}`;

  return (
    <form noValidate onSubmit={submit} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex flex-col gap-10">
        <CheckoutSteps locale={locale} current={0} />

        <section className="flex flex-col gap-4" aria-labelledby="co-contact">
          <h2 id="co-contact" className="fc-display text-2xl text-ink">
            {t.shop.stepContact}
          </h2>
          <TextField
            label={t.shop.fullName}
            name="full_name"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={fieldErrors.name}
          />
          <TextField
            label={t.shop.phone}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            placeholder="0550 12 34 56"
            required
            hint={t.shop.phoneHint}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={fieldErrors.phone}
          />
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="co-delivery">
          <h2 id="co-delivery" className="fc-display text-2xl text-ink">
            {t.shop.stepDelivery}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={t.shop.wilaya}
              name="region"
              required
              value={regionId ?? ''}
              onChange={(e) => chooseRegion(e.target.value ? Number(e.target.value) : undefined)}
              error={fieldErrors.region}
              disabled={!regions}
            >
              <option value="">{regions ? t.store.chooseWilaya : t.store.loading}</option>
              {regions?.map((r) => (
                <option key={r.id} value={r.id}>
                  {regionLabel(r)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={t.shop.commune}
              name="municipality"
              required
              value={municipalityId ?? ''}
              onChange={(e) =>
                setMunicipalityId(e.target.value ? Number(e.target.value) : undefined)
              }
              error={fieldErrors.municipality}
              disabled={!regionId || municipalities.length === 0}
            >
              <option value="">{t.store.chooseCommune}</option>
              {municipalities.map((m) => (
                <option key={m.id} value={m.id}>
                  {latin ? m.name_latin : m.name_ar}
                </option>
              ))}
            </SelectField>
          </div>

          {regionId && options === undefined ? <Skeleton className="h-24" /> : null}
          {options && options.length === 0 ? (
            <Alert tone="warning" title={t.errors.shipping_unavailable} />
          ) : null}
          {options && options.length > 0 ? (
            <div>
              <ChoiceGroup
                legend={t.shop.deliveryMethod}
                name="shipping_method"
                value={method}
                onChange={(v) => {
                  setMethod(v);
                  setPickupId('');
                }}
                options={options.map((o) => ({
                  value: o.method,
                  label: o.label,
                  description:
                    o.est_days_min !== null && o.est_days_max !== null
                      ? interpolate(t.store.etaDays, { min: o.est_days_min, max: o.est_days_max })
                      : undefined,
                  aside: <Price amountMinor={o.price_minor} locale={locale} />,
                }))}
              />
              {fieldErrors.method ? (
                <p className="mt-1 text-xs font-medium text-danger">{fieldErrors.method}</p>
              ) : null}
            </div>
          ) : null}

          {option?.requires_pickup_point ? (
            <SelectField
              label={t.shop.stopDesk}
              name="pickup_point"
              required
              value={pickupId}
              onChange={(e) => setPickupId(e.target.value)}
              error={fieldErrors.pickup}
            >
              <option value="">{t.store.choosePickup}</option>
              {(option.pickup_points ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.address ? `${p.name}، ${p.address}` : p.name}
                </option>
              ))}
            </SelectField>
          ) : null}

          <TextField
            label={t.shop.address}
            name="address_line"
            autoComplete="street-address"
            required={!option?.requires_pickup_point}
            optionalLabel={t.shop.optional}
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            error={fieldErrors.address}
          />
          <TextField
            label={t.shop.landmark}
            name="landmark"
            optionalLabel={t.shop.optional}
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
          />
          <TextAreaField
            label={t.shop.note}
            name="note"
            optionalLabel={t.shop.optional}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="co-payment">
          <h2 id="co-payment" className="fc-display text-2xl text-ink">
            {t.shop.payment}
          </h2>
          <p className="border border-line bg-surface p-4 text-ink">
            <span className="font-medium">{t.shop.cod}</span>
            <span className="block text-sm text-ink-muted">{t.shop.codNote}</span>
          </p>
        </section>
      </div>

      <aside
        className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start"
        aria-label={t.store.summary}
      >
        <h2 className="fc-display text-2xl text-ink">{t.store.summary}</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {lines.map((l) => {
            const problem = lineProblem(locale, quote, l.variantId);
            return (
              <li key={l.variantId} className="flex justify-between gap-3">
                <span className="min-w-0">
                  <span className="text-ink">{l.name}</span>
                  <span className="block text-ink-muted">
                    {l.optionsLabel} × {l.quantity}
                  </span>
                  {problem ? (
                    <span className="block font-medium text-danger">{problem}</span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
        {failure ? <Alert tone="danger" title={problemMessage(locale, failure)} /> : null}
        {quote ? (
          <div
            aria-busy={loading}
            className={loading ? 'opacity-60' : undefined}
            data-testid="checkout-summary"
          >
            <QuoteSummary locale={locale} quote={quote} />
          </div>
        ) : (
          <Skeleton className="h-32" />
        )}
        {!method ? <p className="text-xs text-ink-muted">{t.store.chooseMethodHint}</p> : null}
        {problems
          .filter((p) => !p.variant_id)
          .map((p) => (
            <Alert key={p.code} tone="danger" title={problemMessage(locale, p.code)} />
          ))}
        {submitError ? (
          <Alert tone="danger" title={submitError.title}>
            {submitError.body}
          </Alert>
        ) : null}
        <Button
          type="submit"
          size="lg"
          block
          loading={placing}
          loadingLabel={t.shop.placing}
          disabled={!ready || placing}
          data-testid="place-order"
        >
          {t.shop.placeOrder}
        </Button>
        <Link href={`/${locale}/cart`} className={buttonClasses('quiet', 'md', true)}>
          {t.store.backToBag}
        </Link>
      </aside>
    </form>
  );
}
