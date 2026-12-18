import type { Metadata } from 'next';
import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { Badge, Button, DataTable, TextField, cx } from '@fc/design-system';
import { ActionFeedback } from '../../../components/Feedback';
import { PageHeader } from '../../../components/PageHeader';
import { nameIn } from '../../../lib/catalog';
import { done } from '../../../lib/feedback';
import { dateTime, toMinor } from '../../../lib/format';
import { adminText } from '../../../lib/locale';
import { requirePermission, staffSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Inventory' };

const int = (v: FormDataEntryValue | null) =>
  /^-?\d+$/.test(String(v ?? '').trim()) ? Number(v) : NaN;

/** Every stock change goes through the ledger functions, with a reason (never a silent edit). */
async function receiveStock(form: FormData) {
  'use server';
  const variant = String(form.get('variant_id'));
  const back = `/inventory?variant=${variant}`;
  const qty = int(form.get('quantity'));
  const cost = toMinor(form.get('unit_cost'));
  const reason = String(form.get('reason') ?? '').trim();
  if (!(qty > 0) || cost === null || !reason) done(back, { message: 'invalid_request' });
  const { supabase } = await staffSession();
  const { error } = await supabase.rpc('inventory_receive', {
    p_variant_id: variant,
    p_quantity: qty,
    p_unit_cost_minor: cost!,
    p_reason: reason,
  });
  revalidatePath('/inventory');
  done(back, error);
}

async function adjustStock(form: FormData) {
  'use server';
  const variant = String(form.get('variant_id'));
  const back = `/inventory?variant=${variant}`;
  const onHand = int(form.get('on_hand_delta') || '0');
  const damaged = int(form.get('damaged_delta') || '0');
  const reason = String(form.get('reason') ?? '').trim();
  if (Number.isNaN(onHand) || Number.isNaN(damaged) || (onHand === 0 && damaged === 0) || !reason)
    done(back, { message: 'invalid_request' });
  const { supabase } = await staffSession();
  const { error } = await supabase.rpc('inventory_adjust', {
    p_variant_id: variant,
    p_on_hand_delta: onHand,
    p_damaged_delta: damaged,
    p_reason: reason,
  });
  revalidatePath('/inventory');
  done(back, error);
}

const FILTERS = ['all', 'low', 'out'] as const;

export default async function Inventory({ searchParams }: PageProps<'/inventory'>) {
  const { supabase, permissions } = await requirePermission('inventory.view');
  const { t, locale } = await adminText();
  const sp = await searchParams;
  const filter = FILTERS.includes(sp.filter as (typeof FILTERS)[number])
    ? (sp.filter as (typeof FILTERS)[number])
    : 'all';
  const selected =
    typeof sp.variant === 'string' && /^[0-9a-f-]{36}$/.test(sp.variant) ? sp.variant : null;

  const { data } = await supabase
    .from('product_variants')
    .select(
      'id, sku, status, products!inner(slug, status, product_translations(locale, name)), inventory_levels(on_hand, reserved, available, damaged, quarantine, low_stock_threshold)',
    )
    .neq('status', 'archived')
    .order('sku')
    .limit(500);
  const rows = (data ?? []).map((v) => {
    const lv = v.inventory_levels;
    const sum = (k: 'on_hand' | 'reserved' | 'available' | 'damaged') =>
      lv.reduce((n, l) => n + (l[k] ?? 0), 0);
    const threshold = lv[0]?.low_stock_threshold ?? 3;
    const available = sum('available');
    return {
      id: v.id,
      sku: v.sku,
      name: nameIn(v.products.product_translations, locale, v.products.slug),
      onHand: sum('on_hand'),
      reserved: sum('reserved'),
      available,
      damaged: sum('damaged'),
      state: available <= 0 ? 'out' : available <= threshold ? 'low' : 'ok',
    };
  });
  const shown = rows.filter((r) => filter === 'all' || r.state === filter);
  const current = selected ? rows.find((r) => r.id === selected) : undefined;
  const { data: moves } = selected
    ? await supabase
        .from('inventory_movements')
        .select(
          'id, occurred_at, movement_type, on_hand_delta, reserved_delta, damaged_delta, reason',
        )
        .eq('variant_id', selected)
        .order('occurred_at', { ascending: false })
        .limit(15)
    : { data: null };
  const stateLabel = t.inventory.states as Record<string, string>;

  return (
    <>
      <PageHeader title={t.nav.inventory} description={t.inventory.intro} />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={sp} />
      </div>
      <nav className="mb-4 flex flex-wrap gap-2" aria-label={t.inventory.filter}>
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === 'all' ? '/inventory' : `/inventory?filter=${f}`}
            aria-current={f === filter ? 'page' : undefined}
            className={cx(
              'rounded-control border px-3 py-1.5 text-sm',
              f === filter
                ? 'border-ink bg-ink text-canvas'
                : 'border-line bg-surface hover:border-ink',
            )}
          >
            {f === 'all' ? t.all : stateLabel[f]}
          </Link>
        ))}
      </nav>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <DataTable
          caption={t.nav.inventory}
          rows={shown}
          rowKey={(r) => r.id}
          empty={t.inventory.empty}
          columns={[
            {
              key: 'n',
              header: t.products.name,
              cell: (r) => (
                <Link
                  href={`/inventory?variant=${r.id}${filter !== 'all' ? `&filter=${filter}` : ''}`}
                  className={cx(
                    'flex flex-col hover:underline',
                    r.id === selected && 'font-semibold',
                  )}
                >
                  <span>{r.name}</span>
                  <span className="text-xs text-ink-muted" dir="ltr">
                    {r.sku}
                  </span>
                </Link>
              ),
            },
            {
              key: 'o',
              header: t.inventory.onHand,
              cell: (r) => r.onHand,
              align: 'end',
              hideOnMobile: true,
            },
            {
              key: 'r',
              header: t.inventory.reserved,
              cell: (r) => r.reserved,
              align: 'end',
              hideOnMobile: true,
            },
            { key: 'a', header: t.inventory.available, cell: (r) => r.available, align: 'end' },
            {
              key: 's',
              header: '',
              cell: (r) =>
                r.state === 'ok' ? null : (
                  <Badge tone={r.state === 'out' ? 'danger' : 'warning'}>
                    {stateLabel[r.state]}
                  </Badge>
                ),
            },
          ]}
        />
        <aside className="flex flex-col gap-6 self-start">
          {!current ? (
            <p className="border border-dashed border-line p-4 text-sm text-ink-muted">
              {t.inventory.pick}
            </p>
          ) : (
            <>
              <div className="border border-line bg-surface p-4">
                <p className="font-semibold">{current.name}</p>
                <p className="text-xs text-ink-muted" dir="ltr">
                  {current.sku}
                </p>
                <p className="mt-2 text-sm">
                  {t.inventory.available}: <strong>{current.available}</strong> ·{' '}
                  {t.inventory.onHand}: {current.onHand} · {t.inventory.reserved}:{' '}
                  {current.reserved}
                </p>
              </div>
              {permissions.has('inventory.receive') ? (
                <form
                  action={receiveStock}
                  className="flex flex-col gap-3 border border-line bg-surface p-4"
                >
                  <h2 className="font-semibold">{t.inventory.receive}</h2>
                  <input type="hidden" name="variant_id" value={current.id} />
                  <TextField
                    label={t.inventory.quantity}
                    name="quantity"
                    inputMode="numeric"
                    required
                    dir="ltr"
                  />
                  <TextField
                    label={t.inventory.unitCost}
                    name="unit_cost"
                    inputMode="decimal"
                    required
                    dir="ltr"
                    hint={t.inventory.unitCostHint}
                  />
                  <TextField
                    label={t.inventory.reason}
                    name="reason"
                    required
                    defaultValue={t.inventory.receiveReason}
                  />
                  <Button type="submit" data-testid="receive-stock">
                    {t.inventory.receive}
                  </Button>
                </form>
              ) : null}
              {permissions.has('inventory.adjust') ? (
                <form
                  action={adjustStock}
                  className="flex flex-col gap-3 border border-line bg-surface p-4"
                >
                  <h2 className="font-semibold">{t.inventory.adjust}</h2>
                  <input type="hidden" name="variant_id" value={current.id} />
                  <TextField
                    label={t.inventory.onHandDelta}
                    name="on_hand_delta"
                    inputMode="numeric"
                    dir="ltr"
                    hint={t.inventory.deltaHint}
                  />
                  <TextField
                    label={t.inventory.damagedDelta}
                    name="damaged_delta"
                    inputMode="numeric"
                    dir="ltr"
                    optionalLabel={t.optional}
                  />
                  <TextField label={t.inventory.reason} name="reason" required />
                  <Button type="submit" variant="secondary">
                    {t.inventory.adjust}
                  </Button>
                </form>
              ) : null}
              <section className="flex flex-col gap-2">
                <h2 className="font-semibold">{t.inventory.movements}</h2>
                <ul className="flex flex-col gap-2 text-sm">
                  {(moves ?? []).map((mv) => (
                    <li key={mv.id} className="border-t border-line pt-2">
                      <span dir="ltr">
                        {mv.on_hand_delta > 0 ? '+' : ''}
                        {mv.on_hand_delta}
                      </span>{' '}
                      {mv.movement_type}
                      <span className="block text-xs text-ink-muted">
                        {mv.reason} · {dateTime(mv.occurred_at, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
