import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { Badge, Button, Checkbox, TextField } from '@fc/design-system';
import { ActionFeedback } from '../../../components/Feedback';
import { PageHeader } from '../../../components/PageHeader';
import { done } from '../../../lib/feedback';
import { dzd, fromMinor, toMinor } from '../../../lib/format';
import { adminText } from '../../../lib/locale';
import { requirePermission, staffSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Delivery' };

/** Changing a rate never changes past orders: each order keeps the fee it was charged. */
async function updateRate(form: FormData) {
  'use server';
  const id = String(form.get('id'));
  const price = toMinor(form.get('price'));
  const freeOver = String(form.get('free_over') ?? '').trim()
    ? toMinor(form.get('free_over'))
    : null;
  const min = Number(form.get('days_min'));
  const max = Number(form.get('days_max'));
  if (price === null || !(min >= 0) || !(max >= min))
    done('/shipping', { message: 'invalid_request' });
  const { supabase } = await staffSession();
  const { error } = await supabase
    .from('shipping_rates')
    .update({
      price_minor: price!,
      free_over_minor: freeOver,
      est_days_min: min,
      est_days_max: max,
      is_active: form.get('is_active') === 'on',
    })
    .eq('id', id);
  revalidatePath('/shipping');
  done('/shipping', error);
}

export default async function Shipping({ searchParams }: PageProps<'/shipping'>) {
  const { supabase } = await requirePermission('shipping.manage');
  const { t, m, locale } = await adminText();
  const [{ data: zones }, { count: pickups }] = await Promise.all([
    supabase
      .from('shipping_zones')
      .select(
        'id, code, name, is_active, shipping_zone_regions(region_id), shipping_rates(id, price_minor, free_over_minor, est_days_min, est_days_max, is_active, shipping_methods(code, labels))',
      )
      .order('code'),
    supabase
      .from('pickup_points')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
  ]);

  return (
    <>
      <PageHeader title={t.nav.shipping} description={t.shipping.intro} />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={await searchParams} />
      </div>
      <p className="mb-6 text-sm text-ink-muted">
        {t.shipping.pickupCount.replace('{count}', String(pickups ?? 0))}
      </p>
      {(zones ?? []).length === 0 ? <p className="text-ink-muted">{t.shipping.empty}</p> : null}
      <div className="flex flex-col gap-8">
        {(zones ?? []).map((z) => (
          <section key={z.id} className="border border-line bg-surface">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
              <div>
                <h2 className="font-semibold">{z.name}</h2>
                <p className="text-xs text-ink-muted">
                  {t.shipping.regions.replace('{count}', String(z.shipping_zone_regions.length))}
                </p>
              </div>
              <Badge tone={z.is_active ? 'success' : 'neutral'}>
                {z.is_active ? t.active : t.inactive}
              </Badge>
            </header>
            <ul className="divide-y divide-line">
              {z.shipping_rates.map((r) => {
                const method = r.shipping_methods;
                const label = method?.code === 'stop_desk' ? m.shop.stopDesk : m.shop.homeDelivery;
                return (
                  <li key={r.id} className="p-4">
                    <form
                      action={updateRate}
                      className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[10rem_repeat(4,minmax(0,1fr))_auto_auto]"
                    >
                      <input type="hidden" name="id" value={r.id} />
                      <div className="text-sm">
                        <p className="font-medium">{label}</p>
                        <p className="text-ink-muted">{dzd(r.price_minor, locale)}</p>
                      </div>
                      <TextField
                        label={t.shipping.price}
                        name="price"
                        inputMode="decimal"
                        dir="ltr"
                        required
                        defaultValue={fromMinor(r.price_minor)}
                      />
                      <TextField
                        label={t.shipping.freeOver}
                        name="free_over"
                        inputMode="decimal"
                        dir="ltr"
                        optionalLabel={t.optional}
                        defaultValue={fromMinor(r.free_over_minor)}
                      />
                      <TextField
                        label={t.shipping.daysMin}
                        name="days_min"
                        inputMode="numeric"
                        dir="ltr"
                        required
                        defaultValue={String(r.est_days_min ?? 1)}
                      />
                      <TextField
                        label={t.shipping.daysMax}
                        name="days_max"
                        inputMode="numeric"
                        dir="ltr"
                        required
                        defaultValue={String(r.est_days_max ?? 3)}
                      />
                      <Checkbox label={t.active} name="is_active" defaultChecked={r.is_active} />
                      <Button type="submit" variant="secondary" size="sm">
                        {t.save}
                      </Button>
                    </form>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-6 text-xs text-ink-muted">{t.shipping.note}</p>
    </>
  );
}
