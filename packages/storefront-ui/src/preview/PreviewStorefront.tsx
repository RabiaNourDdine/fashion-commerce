'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  ChoiceGroup,
  DIRECTION_INFO,
  Disclosure,
  Icon,
  SelectField,
  TextField,
  buttonClasses,
  type Direction,
} from '@fc/design-system';
import { getMessages, interpolate, type Locale } from '@fc/i18n';
import { normalizeAlgerianMobile } from '@fc/validation';
import { CheckoutSteps, OrderSummary, TrackingTimeline } from '../components/Checkout';
import { SiteFooter, SiteHeader } from '../components/Chrome';
import { GarmentArt } from '../components/GarmentArt';
import { ColourPicker, QuantityStepper, SizePicker } from '../components/Pickers';
import { Price } from '../components/Price';
import { ProductCard } from '../components/ProductCard';
import { PREVIEW_COPY, SAMPLE_PRODUCTS, SAMPLE_SIZES, SAMPLE_WILAYAS } from './sample-data';

/**
 * Phase 3 design preview: one long page showing the key storefront moments in a visual
 * direction. Same component code as the real screens of Phase 4; content is sample data.
 */
export function PreviewStorefront({
  locale,
  direction,
  languageHref,
}: {
  locale: Locale;
  direction: Direction;
  languageHref?: string;
}) {
  const t = getMessages(locale).shop;
  const copy = PREVIEW_COPY[locale];
  const product = SAMPLE_PRODUCTS[0]!;
  const coat = SAMPLE_PRODUCTS[1]!;
  const [colour, setColour] = useState(product.colours[0]!.code);
  const [size, setSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState<string | undefined>();
  const [qty, setQty] = useState(1);
  const [bag, setBag] = useState(2);
  const [delivery, setDelivery] = useState('home');
  const [phone, setPhone] = useState('0551 23 45');
  const phoneValid = normalizeAlgerianMobile(phone) !== null;
  const colourHex = product.colours.find((c) => c.code === colour)!.hex;

  const fee = delivery === 'home' ? 60_000 : 40_000;
  const subtotal = product.priceMinor * qty + coat.priceMinor;

  return (
    <div data-direction={direction} className="min-h-screen bg-canvas text-ink">
      <p role="note" className="bg-ink px-4 py-2 text-center text-sm text-canvas">
        {interpolate(copy.notice, { direction: DIRECTION_INFO[direction][locale] })}
      </p>
      <SiteHeader locale={locale} bagCount={bag} languageHref={languageHref} />

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-end gap-8 px-4 pt-8 md:grid-cols-[5fr_7fr] md:gap-16 md:px-8 md:pt-16">
          <div className="fc-frame aspect-[3/4] bg-raised">
            <GarmentArt kind="coat" colour={coat.colours[0]!.hex} label={coat.name[locale]} />
          </div>
          <div className="flex flex-col gap-6 pb-4 md:pb-16">
            <h1 className="fc-display max-w-[14ch] text-4xl text-ink md:text-5xl">
              {copy.heroTitle}
            </h1>
            <p className="max-w-[52ch] text-lg text-ink-muted">{copy.heroBody}</p>
            <div className="flex flex-wrap gap-3">
              <a href="#new" className={buttonClasses('primary', 'lg')}>
                {copy.shopWomen}
              </a>
              <a href="#new" className={buttonClasses('secondary', 'lg')}>
                {copy.shopMen}
              </a>
            </div>
          </div>
        </section>

        {/* Listing */}
        <section
          id="new"
          className="mx-auto mt-24 max-w-7xl px-4 md:px-8"
          aria-labelledby="new-title"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 id="new-title" className="fc-display text-3xl text-ink">
                {copy.newIn}
              </h2>
              <p className="text-sm text-ink-muted">
                {interpolate(t.results, { count: SAMPLE_PRODUCTS.length })}
              </p>
            </div>
            <div className="flex items-end gap-3">
              <Button variant="secondary" size="sm">
                <Icon name="filter" className="size-4" />
                {t.filters}
              </Button>
              <label className="flex items-center gap-2 text-sm text-ink-muted">
                {t.sortBy}
                <select className="min-h-9 rounded-control border border-line-strong bg-surface px-2 text-ink">
                  <option>{t.sortNewest}</option>
                  <option>{t.sortPriceAsc}</option>
                  <option>{t.sortPriceDesc}</option>
                </select>
              </label>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {SAMPLE_PRODUCTS.map((p) => (
              <ProductCard
                key={p.slug}
                locale={locale}
                product={{
                  name: p.name[locale],
                  href: '#',
                  kind: p.kind,
                  colourHexes: p.colours.map((c) => c.hex),
                  colourNames: p.colours.map((c) => c.name[locale]),
                  priceMinor: p.priceMinor,
                  compareAtMinor: p.compareAtMinor,
                  isNew: p.isNew,
                  stock: p.stock,
                }}
              />
            ))}
          </div>
        </section>

        {/* Product page */}
        <section className="mx-auto mt-28 max-w-7xl px-4 md:px-8" aria-labelledby="product-title">
          <p className="mb-6 text-sm text-ink-muted">{copy.productSection}</p>
          <div className="grid gap-10 md:grid-cols-[7fr_5fr] md:gap-16">
            <div className="grid grid-cols-[1fr_5rem] gap-3 md:grid-cols-[1fr_6rem]">
              <div className="fc-frame aspect-[3/4] bg-raised">
                <GarmentArt kind={product.kind} colour={colourHex} label={product.name[locale]} />
              </div>
              <div className="flex flex-col gap-3">
                {(['shirt', 'tee'] as const).map((k) => (
                  <div key={k} className="aspect-[3/4] overflow-hidden bg-raised">
                    <GarmentArt kind={k} colour={colourHex} label="" />
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2 id="product-title" className="fc-display text-3xl text-ink">
                  {product.name[locale]}
                </h2>
                <Price amountMinor={product.priceMinor} locale={locale} size="lg" />
              </div>
              <ColourPicker
                locale={locale}
                colours={product.colours}
                value={colour}
                onChange={setColour}
              />
              <div className="flex flex-col gap-1">
                <SizePicker
                  locale={locale}
                  sizes={SAMPLE_SIZES}
                  value={size}
                  onChange={(s) => {
                    setSize(s);
                    setSizeError(undefined);
                  }}
                  error={sizeError}
                />
                <a href="#" className="w-fit py-1 text-sm text-ink underline">
                  {t.sizeGuide}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <QuantityStepper locale={locale} value={qty} onChange={setQty} />
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={() => (size ? setBag(bag + qty) : setSizeError(t.selectSize))}
                >
                  {t.addToBag}
                </Button>
              </div>
              <ul className="flex flex-col gap-3 border-y border-line py-4 text-sm">
                <li className="flex gap-3">
                  <Icon name="cash" className="text-accent" />
                  {t.codNote}
                </li>
                <li className="flex gap-3">
                  <Icon name="truck" className="text-accent" />
                  {t.deliveryNote}
                </li>
              </ul>
              <div>
                <Disclosure summary={t.details} defaultOpen>
                  <p className="max-w-prose">{copy.details}</p>
                </Disclosure>
                <Disclosure summary={t.delivery}>
                  <p className="max-w-prose">{copy.deliveryDetails}</p>
                </Disclosure>
              </div>
            </div>
          </div>
        </section>

        {/* Bag and checkout */}
        <section className="mx-auto mt-28 max-w-7xl px-4 md:px-8" aria-labelledby="checkout-title">
          <p className="mb-6 text-sm text-ink-muted">{copy.checkoutSection}</p>
          <div className="grid gap-10 md:grid-cols-[7fr_5fr] md:gap-16">
            <form className="flex flex-col gap-8" noValidate onSubmit={(e) => e.preventDefault()}>
              <div className="flex flex-col gap-4">
                <h2 id="checkout-title" className="fc-display text-3xl text-ink">
                  {t.checkout}
                </h2>
                <CheckoutSteps locale={locale} current={1} />
              </div>
              <Alert tone="warning" title={t.priceChangedTitle}>
                {t.priceChangedBody}
              </Alert>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={t.fullName}
                  required
                  autoComplete="name"
                  defaultValue="Amina Benali"
                />
                <TextField
                  label={t.phone}
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  hint={t.phoneHint}
                  error={phoneValid ? undefined : t.phoneError}
                />
                <SelectField label={t.wilaya} required defaultValue="16">
                  {SAMPLE_WILAYAS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w[locale]}
                    </option>
                  ))}
                </SelectField>
                <SelectField label={t.commune} required defaultValue="a">
                  <option value="a">{locale === 'ar' ? 'باب الوادي' : 'Bab El Oued'}</option>
                  <option value="b">{locale === 'ar' ? 'القبة' : 'Kouba'}</option>
                </SelectField>
                <div className="sm:col-span-2">
                  <TextField label={t.address} required autoComplete="street-address" />
                </div>
                <div className="sm:col-span-2">
                  <TextField label={t.landmark} optionalLabel={t.optional} />
                </div>
              </div>
              <ChoiceGroup
                legend={t.deliveryMethod}
                name="delivery"
                value={delivery}
                onChange={setDelivery}
                options={[
                  {
                    value: 'home',
                    label: t.homeDelivery,
                    description: interpolate(t.homeDeliveryDesc, { min: 2, max: 4 }),
                    aside: <Price amountMinor={60_000} locale={locale} />,
                  },
                  {
                    value: 'desk',
                    label: t.stopDesk,
                    description: t.stopDeskDesc,
                    aside: <Price amountMinor={40_000} locale={locale} />,
                  },
                ]}
              />
              <ChoiceGroup
                legend={t.payment}
                name="payment"
                value="cod"
                options={[{ value: 'cod', label: t.cod, description: t.codNote }]}
              />
            </form>

            <aside
              className="flex h-fit flex-col gap-6 border border-line bg-surface p-6"
              aria-labelledby="bag-title"
            >
              <h3 id="bag-title" className="fc-display text-2xl text-ink">
                {t.yourBag}
              </h3>
              <ul className="flex flex-col gap-4">
                {[
                  { p: product, q: qty, hex: colourHex, detail: `${size?.toUpperCase() ?? 'M'}` },
                  { p: coat, q: 1, hex: coat.colours[0]!.hex, detail: 'L' },
                ].map(({ p, q, hex, detail }) => (
                  <li key={p.slug} className="flex gap-4">
                    <div className="w-16 shrink-0 overflow-hidden bg-raised">
                      <GarmentArt kind={p.kind} colour={hex} label="" />
                    </div>
                    <div className="flex flex-1 flex-col gap-1 text-sm">
                      <span className="text-ink">{p.name[locale]}</span>
                      <span className="flex gap-3 text-ink-muted">
                        <span>
                          {t.size} {detail}
                        </span>
                        <span>
                          {t.quantity} {q}
                        </span>
                      </span>
                      <Price
                        amountMinor={p.priceMinor * q}
                        compareAtMinor={p.compareAtMinor ? p.compareAtMinor * q : null}
                        locale={locale}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <TextField label={t.couponLabel} optionalLabel={t.optional} />
                </div>
                <Button variant="secondary">{t.apply}</Button>
              </div>
              <OrderSummary
                locale={locale}
                lines={[
                  { label: t.subtotal, amountMinor: subtotal },
                  { label: t.deliveryFee, amountMinor: fee },
                  { label: t.total, amountMinor: subtotal + fee, emphasis: true },
                ]}
              />
              <Button size="lg" block>
                {t.placeOrder}
              </Button>
              <p className="flex gap-2 text-sm text-ink-muted">
                <Icon name="phone" className="size-4" />
                {t.phoneHint}
              </p>
            </aside>
          </div>
        </section>

        {/* Tracking */}
        <section className="mx-auto mt-28 max-w-3xl px-4 md:px-8" aria-labelledby="track-title">
          <p className="mb-6 text-sm text-ink-muted">{copy.trackSection}</p>
          <h2 id="track-title" className="fc-display text-3xl text-ink">
            {t.trackTitle}
          </h2>
          <form
            className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            onSubmit={(e) => e.preventDefault()}
          >
            <TextField label={t.orderNumber} defaultValue={copy.sampleOrder} dir="ltr" />
            <TextField label={t.phone} type="tel" defaultValue="0551 23 45 67" dir="ltr" />
            <Button type="submit" variant="secondary">
              {t.track}
            </Button>
          </form>
          <div className="mt-8">
            <TrackingTimeline
              locale={locale}
              steps={[
                { label: t.statusPending, at: '12/12/2026 10:42', done: true },
                { label: t.statusConfirmed, at: '12/12/2026 14:05', done: true },
                { label: t.statusShipped, at: '13/12/2026 09:30', done: true },
                { label: t.statusDelivered, done: false },
              ]}
            />
          </div>
        </section>
      </main>

      <SiteFooter locale={locale} />
    </div>
  );
}
