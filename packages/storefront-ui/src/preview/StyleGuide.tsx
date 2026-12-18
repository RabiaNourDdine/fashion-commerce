'use client';

import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  ChoiceGroup,
  DIRECTION_INFO,
  DataTable,
  Disclosure,
  EmptyState,
  Icon,
  SelectField,
  Skeleton,
  TextAreaField,
  TextField,
  type Direction,
  type IconName,
  VisuallyHidden,
} from '@fc/design-system';
import { getMessages, type Locale } from '@fc/i18n';
import { Price } from '../components/Price';
import { PREVIEW_COPY } from './sample-data';

const SWATCHES = [
  'canvas',
  'surface',
  'raised',
  'ink',
  'ink-muted',
  'line',
  'line-strong',
  'accent',
  'accent-soft',
  'success',
  'warning',
  'danger',
  'sale',
] as const;

const ICONS: IconName[] = [
  'bag',
  'search',
  'user',
  'menu',
  'close',
  'chevron',
  'truck',
  'check',
  'phone',
  'cash',
  'return',
  'filter',
];

const SAMPLE_ORDERS = [
  {
    number: 'FC-2026-000131',
    customer: 'Yacine M.',
    wilaya: '31',
    status: 'pending',
    total: 1_310_000,
  },
  {
    number: 'FC-2026-000130',
    customer: 'Sara K.',
    wilaya: '16',
    status: 'confirmed',
    total: 2_510_000,
  },
  {
    number: 'FC-2026-000129',
    customer: 'Nadia B.',
    wilaya: '25',
    status: 'shipped',
    total: 950_000,
  },
  {
    number: 'FC-2026-000128',
    customer: 'Amine T.',
    wilaya: '09',
    status: 'delivered',
    total: 3_270_000,
  },
];

const STATUS_TONE = {
  pending: 'warning',
  confirmed: 'accent',
  shipped: 'neutral',
  delivered: 'success',
} as const;

/** Tokens and every component state for one direction (Phase 3 review page). */
export function StyleGuide({ locale, direction }: { locale: Locale; direction: Direction }) {
  const t = getMessages(locale).shop;
  const info = DIRECTION_INFO[direction];
  const [delivery, setDelivery] = useState('home');
  const statusLabel = {
    pending: t.statusPending,
    confirmed: t.statusConfirmed,
    shipped: t.statusShipped,
    delivered: t.statusDelivered,
  };

  return (
    <div data-direction={direction} className="min-h-screen bg-canvas px-4 py-10 text-ink md:px-10">
      <main className="mx-auto flex max-w-6xl flex-col gap-16">
        <header className="flex flex-col gap-3">
          <p className="text-sm text-ink-muted">{PREVIEW_COPY[locale].styleGuide}</p>
          <h1 className="fc-display text-5xl text-ink">{info[locale]}</h1>
          <p className="max-w-[60ch] text-lg text-ink-muted">
            {locale === 'ar' ? info.summaryAr : info.summaryEn}
          </p>
        </header>

        <section aria-labelledby="sg-colour" className="flex flex-col gap-4">
          <h2 id="sg-colour" className="fc-display text-2xl">
            {locale === 'ar' ? 'الألوان' : 'Colour'}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {SWATCHES.map((s) => (
              <li key={s} className="flex flex-col gap-2 text-xs">
                <span
                  className="h-16 border border-line"
                  style={{ background: `var(--fc-${s})` }}
                />
                <code dir="ltr" className="text-ink-muted">
                  {s}
                </code>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="sg-type" className="flex flex-col gap-4">
          <h2 id="sg-type" className="fc-display text-2xl">
            {locale === 'ar' ? 'الخطوط' : 'Typography'}
          </h2>
          <div className="grid gap-8 md:grid-cols-2">
            {(['ar', 'en'] as const).map((l) => (
              <div
                key={l}
                lang={l}
                dir={l === 'ar' ? 'rtl' : 'ltr'}
                className="flex flex-col gap-3 border-t border-line pt-4"
              >
                <p className="fc-display text-5xl">
                  {l === 'ar' ? 'أناقة كل يوم' : 'Everyday elegance'}
                </p>
                <p className="fc-display text-3xl">
                  {l === 'ar' ? 'معطف صوف طويل' : 'Long wool coat'}
                </p>
                <p className="fc-display text-xl">
                  {l === 'ar' ? 'وصل حديثاً للنساء' : 'New in for women'}
                </p>
                <p className="max-w-prose text-base">
                  {l === 'ar'
                    ? 'كتان مغسول بقصّة واسعة وأزرار من الصدف. يُغسل في الماء البارد ويُجفف في الظل. نتصل بك لتأكيد الطلب قبل الشحن.'
                    : 'Washed linen in a relaxed fit with mother-of-pearl buttons. Wash cold, dry in the shade. We call to confirm the order before shipping.'}
                </p>
                <p className="text-sm text-ink-muted">
                  {l === 'ar' ? 'نص ثانوي صغير للملاحظات' : 'Small secondary text for notes'}
                </p>
                <Price amountMinor={2_450_000} compareAtMinor={2_900_000} locale={l} size="lg" />
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="sg-buttons" className="flex flex-col gap-4">
          <h2 id="sg-buttons" className="fc-display text-2xl">
            {locale === 'ar' ? 'الأزرار' : 'Buttons'}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button>{t.addToBag}</Button>
            <Button variant="secondary">{t.apply}</Button>
            <Button variant="quiet">{t.sizeGuide}</Button>
            <Button variant="danger">{t.remove}</Button>
            <Button disabled>{t.outOfStock}</Button>
            <Button loading loadingLabel={t.placing}>
              {t.placeOrder}
            </Button>
            <Button size="sm" variant="secondary">
              <Icon name="filter" className="size-4" />
              {t.filters}
            </Button>
          </div>
        </section>

        <section aria-labelledby="sg-forms" className="flex flex-col gap-4">
          <h2 id="sg-forms" className="fc-display text-2xl">
            {locale === 'ar' ? 'النماذج' : 'Forms'}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            <TextField label={t.fullName} required autoComplete="name" />
            <TextField
              label={t.phone}
              required
              type="tel"
              dir="ltr"
              defaultValue="0451 22"
              error={t.phoneError}
            />
            <TextField label={t.landmark} optionalLabel={t.optional} hint={t.phoneHint} />
            <TextField label={t.orderNumber} disabled defaultValue="FC-2026-000128" dir="ltr" />
            <SelectField label={t.wilaya} required defaultValue="16">
              <option value="16">{locale === 'ar' ? '16 - الجزائر' : '16 - Alger'}</option>
              <option value="31">{locale === 'ar' ? '31 - وهران' : '31 - Oran'}</option>
            </SelectField>
            <TextAreaField label={t.note} optionalLabel={t.optional} />
            <ChoiceGroup
              legend={t.deliveryMethod}
              name="sg-delivery"
              value={delivery}
              onChange={setDelivery}
              options={[
                {
                  value: 'home',
                  label: t.homeDelivery,
                  aside: <Price amountMinor={60_000} locale={locale} />,
                },
                {
                  value: 'desk',
                  label: t.stopDesk,
                  aside: <Price amountMinor={40_000} locale={locale} />,
                },
              ]}
            />
            <div className="flex flex-col gap-2">
              <Checkbox
                label={
                  locale === 'ar'
                    ? 'احفظ هذا العنوان لطلباتي القادمة'
                    : 'Save this address for my next orders'
                }
                defaultChecked
              />
              <Checkbox label={locale === 'ar' ? 'أرسل لي العروض الجديدة' : 'Send me new offers'} />
            </div>
          </div>
        </section>

        <section aria-labelledby="sg-feedback" className="flex flex-col gap-4">
          <h2 id="sg-feedback" className="fc-display text-2xl">
            {locale === 'ar' ? 'الحالات والرسائل' : 'Status and messages'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <Badge>{t.outOfStock}</Badge>
            <Badge tone="accent">{t.newBadge}</Badge>
            <Badge tone="success">{t.inStock}</Badge>
            <Badge tone="warning">{t.lowStock}</Badge>
            <Badge tone="danger">{locale === 'ar' ? 'فشل التوصيل' : 'Delivery failed'}</Badge>
            <Badge tone="sale">{t.saleBadge}</Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Alert
              tone="success"
              title={locale === 'ar' ? 'تم تسجيل طلبك' : 'Your order is placed'}
            >
              {t.phoneHint}
            </Alert>
            <Alert tone="warning" title={t.priceChangedTitle}>
              {t.priceChangedBody}
            </Alert>
            <Alert
              tone="danger"
              title={locale === 'ar' ? 'هذا المقاس نفد' : 'This size just sold out'}
            >
              {locale === 'ar'
                ? 'اختر مقاساً آخر أو احذف القطعة من حقيبتك.'
                : 'Choose another size or remove the piece from your bag.'}
            </Alert>
            <Alert title={t.deliveryNote} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <EmptyState
              title={t.emptyBagTitle}
              body={t.emptyBagBody}
              action={<Button variant="secondary">{t.continueShopping}</Button>}
            />
            <div className="flex flex-col gap-3" role="status">
              <VisuallyHidden>{locale === 'ar' ? 'جارٍ التحميل' : 'Loading'}</VisuallyHidden>
              <Skeleton className="aspect-[3/2] w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          </div>
          <div>
            <Disclosure summary={t.details} defaultOpen>
              {PREVIEW_COPY[locale].details}
            </Disclosure>
            <Disclosure summary={t.delivery}>{PREVIEW_COPY[locale].deliveryDetails}</Disclosure>
          </div>
        </section>

        <section aria-labelledby="sg-table" className="flex flex-col gap-4">
          <h2 id="sg-table" className="fc-display text-2xl">
            {locale === 'ar' ? 'جدول للإدارة' : 'Staff table'}
          </h2>
          <DataTable
            caption={locale === 'ar' ? 'آخر الطلبات' : 'Latest orders'}
            rowKey={(r) => r.number}
            rows={SAMPLE_ORDERS}
            columns={[
              { key: 'n', header: t.orderNumber, cell: (r) => <span dir="ltr">{r.number}</span> },
              { key: 'c', header: t.fullName, cell: (r) => r.customer, hideOnMobile: true },
              { key: 'w', header: t.wilaya, cell: (r) => r.wilaya, hideOnMobile: true },
              {
                key: 's',
                header: locale === 'ar' ? 'الحالة' : 'Status',
                cell: (r) => (
                  <Badge tone={STATUS_TONE[r.status as keyof typeof STATUS_TONE]}>
                    {statusLabel[r.status as keyof typeof statusLabel]}
                  </Badge>
                ),
              },
              {
                key: 't',
                header: t.total,
                align: 'end',
                cell: (r) => <Price amountMinor={r.total} locale={locale} />,
              },
            ]}
          />
        </section>

        <section aria-labelledby="sg-icons" className="flex flex-col gap-4">
          <h2 id="sg-icons" className="fc-display text-2xl">
            {locale === 'ar' ? 'الأيقونات' : 'Icons'}
          </h2>
          <ul className="flex flex-wrap gap-4">
            {ICONS.map((n) => (
              <li
                key={n}
                className="flex size-16 flex-col items-center justify-center gap-1 border border-line bg-surface text-xs text-ink-muted"
              >
                <Icon name={n} className="size-6 text-ink" />
                <span dir="ltr">{n}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
