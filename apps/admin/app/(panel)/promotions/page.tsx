import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { Badge, Button, DataTable, SelectField, TextField } from '@fc/design-system';
import { ActionFeedback } from '../../../components/Feedback';
import { PageHeader } from '../../../components/PageHeader';
import { done } from '../../../lib/feedback';
import { dateTime, dzd, toMinor } from '../../../lib/format';
import { adminText } from '../../../lib/locale';
import { requirePermission, staffSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Offers' };

async function createCoupon(form: FormData) {
  'use server';
  const kind = form.get('kind') === 'fixed' ? 'fixed' : 'percentage';
  const value = String(form.get('value') ?? '').trim();
  const percent = Number(value);
  const amount = toMinor(value);
  const min = String(form.get('min_order') ?? '').trim() ? toMinor(form.get('min_order')) : 0;
  const limit = String(form.get('usage_limit') ?? '').trim();
  const ends = String(form.get('ends_at') ?? '').trim();
  if (
    (kind === 'percentage' && !(percent >= 1 && percent <= 100)) ||
    (kind === 'fixed' && !amount) ||
    min === null
  ) {
    done('/promotions', { message: 'invalid_request' });
  }
  const { supabase } = await staffSession();
  const { error } = await supabase.from('coupons').insert({
    code: String(form.get('code') ?? '')
      .trim()
      .toUpperCase(),
    kind,
    percent_bps: kind === 'percentage' ? Math.round(percent * 100) : null,
    amount_minor: kind === 'fixed' ? amount : null,
    currency: 'DZD',
    min_order_minor: min,
    usage_limit: limit ? Number(limit) : null,
    ends_at: ends ? new Date(ends).toISOString() : null,
    scope: 'all',
    is_active: true,
  });
  revalidatePath('/promotions');
  done('/promotions', error);
}

async function toggleCoupon(form: FormData) {
  'use server';
  const { supabase } = await staffSession();
  const { error } = await supabase
    .from('coupons')
    .update({ is_active: form.get('active') === 'true' })
    .eq('id', String(form.get('id')));
  revalidatePath('/promotions');
  done('/promotions', error);
}

export default async function Promotions({ searchParams }: PageProps<'/promotions'>) {
  const { supabase } = await requirePermission('marketing.manage');
  const { t, locale } = await adminText();
  const { data } = await supabase
    .from('coupons')
    .select(
      'id, code, kind, percent_bps, amount_minor, min_order_minor, usage_limit, ends_at, is_active, coupon_redemptions(id)',
    )
    .order('created_at', { ascending: false });

  return (
    <>
      <PageHeader title={t.nav.promotions} description={t.promotions.intro} />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={await searchParams} />
      </div>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <DataTable
          caption={t.nav.promotions}
          rows={data ?? []}
          rowKey={(c) => c.id}
          empty={t.promotions.empty}
          columns={[
            {
              key: 'c',
              header: t.promotions.code,
              cell: (c) => (
                <span dir="ltr" className="font-medium">
                  {c.code}
                </span>
              ),
            },
            {
              key: 'v',
              header: t.promotions.value,
              cell: (c) =>
                c.kind === 'percentage'
                  ? `${(c.percent_bps ?? 0) / 100}%`
                  : dzd(c.amount_minor, locale),
            },
            {
              key: 'm',
              header: t.promotions.minOrder,
              cell: (c) => (c.min_order_minor ? dzd(c.min_order_minor, locale) : '—'),
              hideOnMobile: true,
            },
            {
              key: 'u',
              header: t.promotions.used,
              cell: (c) =>
                `${c.coupon_redemptions.length}${c.usage_limit ? ` / ${c.usage_limit}` : ''}`,
              align: 'end',
            },
            {
              key: 'e',
              header: t.promotions.ends,
              cell: (c) => (c.ends_at ? dateTime(c.ends_at, locale) : '—'),
              hideOnMobile: true,
            },
            {
              key: 's',
              header: t.products.statusLabel,
              cell: (c) => (
                <Badge tone={c.is_active ? 'success' : 'neutral'}>
                  {c.is_active ? t.active : t.inactive}
                </Badge>
              ),
            },
            {
              key: 'x',
              header: '',
              cell: (c) => (
                <form action={toggleCoupon}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="active" value={String(!c.is_active)} />
                  <Button type="submit" variant="quiet" size="sm">
                    {c.is_active ? t.deactivate : t.activate}
                  </Button>
                </form>
              ),
            },
          ]}
        />
        <form
          action={createCoupon}
          className="flex flex-col gap-4 self-start border border-line bg-surface p-4"
        >
          <h2 className="font-semibold">{t.promotions.new}</h2>
          <TextField
            label={t.promotions.code}
            name="code"
            required
            dir="ltr"
            pattern="[A-Za-z0-9_-]{3,32}"
            hint={t.promotions.codeHint}
          />
          <SelectField label={t.promotions.kind} name="kind" defaultValue="percentage">
            <option value="percentage">{t.promotions.percentage}</option>
            <option value="fixed">{t.promotions.fixed}</option>
          </SelectField>
          <TextField
            label={t.promotions.value}
            name="value"
            required
            inputMode="decimal"
            dir="ltr"
            hint={t.promotions.valueHint}
          />
          <TextField
            label={t.promotions.minOrderDa}
            name="min_order"
            inputMode="decimal"
            dir="ltr"
            optionalLabel={t.optional}
          />
          <TextField
            label={t.promotions.usageLimit}
            name="usage_limit"
            inputMode="numeric"
            dir="ltr"
            optionalLabel={t.optional}
          />
          <TextField
            label={t.promotions.ends}
            name="ends_at"
            type="date"
            dir="ltr"
            optionalLabel={t.optional}
          />
          <Button type="submit">{t.promotions.create}</Button>
        </form>
      </div>
    </>
  );
}
