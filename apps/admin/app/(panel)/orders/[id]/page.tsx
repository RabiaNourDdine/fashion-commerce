import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button, DataTable, SelectField, TextAreaField, TextField } from '@fc/design-system';
import { ActionFeedback } from '../../../../components/Feedback';
import { PageHeader } from '../../../../components/PageHeader';
import { OrderStatusBadge } from '../../../../components/StatusBadge';
import { dateTime, dzd } from '../../../../lib/format';
import { adminText } from '../../../../lib/locale';
import { requirePermission } from '../../../../lib/session';
import { addNote, changeStatus } from '../actions';

export const metadata: Metadata = { title: 'Order' };

const OUTCOMES = [
  'confirmed',
  'no_answer',
  'refused',
  'wrong_number',
  'callback_requested',
] as const;

export default async function OrderDetail({ params, searchParams }: PageProps<'/orders/[id]'>) {
  const { supabase, permissions } = await requirePermission('orders.view');
  const { t, m, locale } = await adminText();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const { data: order } = await supabase.from('orders').select('*').eq('id', id).maybeSingle();
  if (!order) notFound();
  const [
    { data: items },
    { data: history },
    { data: notes },
    { data: transitions },
    { data: pickup },
  ] = await Promise.all([
    supabase.from('order_items').select('*').eq('order_id', id).order('line_no'),
    supabase.from('order_status_history').select('*').eq('order_id', id).order('created_at'),
    supabase
      .from('order_notes')
      .select('*')
      .eq('order_id', id)
      .order('created_at', { ascending: false }),
    supabase
      .from('order_status_transitions')
      .select('to_status, required_permission')
      .eq('from_status', order.status),
    order.pickup_point_id
      ? supabase
          .from('pickup_points')
          .select('name, address')
          .eq('id', order.pickup_point_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const labels = m.orderStatus as Record<string, string>;
  const allowed = (transitions ?? []).filter((tr) => permissions.has(tr.required_permission));
  const outcomes = t.orders.outcomes as Record<string, string>;

  const facts: [string, React.ReactNode][] = [
    [t.orders.customer, order.recipient_name],
    [
      t.orders.phone,
      <a key="p" href={`tel:${order.phone}`} dir="ltr" className="underline">
        {order.phone}
      </a>,
    ],
    [t.orders.wilaya, `${order.region_name} · ${order.municipality_name}`],
    [t.orders.address, [order.address_line, order.landmark].filter(Boolean).join(' — ')],
    [
      t.orders.method,
      order.shipping_method_code === 'stop_desk'
        ? `${m.shop.stopDesk}${pickup ? `: ${pickup.name}` : ''}`
        : m.shop.homeDelivery,
    ],
    [t.orders.payment, m.shop.cod],
    [t.orders.channel, order.channel],
    [t.orders.placed, dateTime(order.placed_at, locale)],
  ];

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/orders" className="underline">
          {t.nav.orders}
        </Link>
      </p>
      <PageHeader
        title={order.order_number}
        actions={<OrderStatusBadge status={order.status} locale={locale} />}
      />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={await searchParams} />
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-8">
          <dl className="grid gap-px border border-line bg-line sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k} className="bg-surface p-3">
                <dt className="text-xs text-ink-muted">{k}</dt>
                <dd className="text-sm text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          {order.customer_note ? (
            <p className="border-s-4 border-accent bg-surface p-3 text-sm">
              <span className="font-medium">{t.orders.customerNote}: </span>
              {order.customer_note}
            </p>
          ) : null}

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{t.orders.items}</h2>
            <DataTable
              caption={t.orders.items}
              rows={items ?? []}
              rowKey={(i) => i.id}
              columns={[
                {
                  key: 'p',
                  header: t.orders.product,
                  cell: (i) => (
                    <span className="flex flex-col">
                      <span>{i.product_name}</span>
                      <span className="text-xs text-ink-muted">
                        {i.variant_label} · <span dir="ltr">{i.sku}</span>
                      </span>
                    </span>
                  ),
                },
                { key: 'q', header: t.orders.qty, cell: (i) => i.quantity, align: 'end' },
                {
                  key: 'u',
                  header: t.orders.unitPrice,
                  cell: (i) => dzd(i.unit_price_minor, locale),
                  align: 'end',
                  hideOnMobile: true,
                },
                {
                  key: 't',
                  header: t.orders.total,
                  cell: (i) => dzd(i.line_total_minor, locale),
                  align: 'end',
                },
              ]}
            />
            <dl className="ms-auto grid w-full max-w-xs grid-cols-2 gap-1 text-sm">
              <dt className="text-ink-muted">{m.shop.subtotal}</dt>
              <dd className="text-end">{dzd(order.subtotal_minor, locale)}</dd>
              {order.discount_minor > 0 ? (
                <>
                  <dt className="text-ink-muted">
                    {m.shop.discount}
                    {order.coupon_code ? ` (${order.coupon_code})` : ''}
                  </dt>
                  <dd className="text-end">−{dzd(order.discount_minor, locale)}</dd>
                </>
              ) : null}
              <dt className="text-ink-muted">{m.shop.deliveryFee}</dt>
              <dd className="text-end">{dzd(order.shipping_minor, locale)}</dd>
              <dt className="border-t border-line pt-1 font-semibold">{m.shop.total}</dt>
              <dd className="border-t border-line pt-1 text-end font-semibold">
                {dzd(order.total_minor, locale)}
              </dd>
            </dl>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{t.orders.history}</h2>
            <ol className="flex flex-col gap-2 border-s border-line ps-4 text-sm">
              {(history ?? []).map((h) => (
                <li key={h.id}>
                  <span className="font-medium">{labels[h.to_status] ?? h.to_status}</span>
                  <span className="text-ink-muted"> · {dateTime(h.created_at, locale)}</span>
                  {h.reason ? <span className="block text-ink-muted">{h.reason}</span> : null}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="flex flex-col gap-8">
          <section className="flex flex-col gap-3 border border-line bg-surface p-4">
            <h2 className="font-semibold">{t.orders.changeStatus}</h2>
            {allowed.length === 0 ? (
              <p className="text-sm text-ink-muted">{t.orders.noTransitions}</p>
            ) : (
              <form action={changeStatus} className="flex flex-col gap-3">
                <input type="hidden" name="order_id" value={order.id} />
                <SelectField
                  label={t.orders.newStatus}
                  name="to_status"
                  required
                  defaultValue={allowed[0]!.to_status}
                >
                  {allowed.map((tr) => (
                    <option key={tr.to_status} value={tr.to_status}>
                      {labels[tr.to_status] ?? tr.to_status}
                    </option>
                  ))}
                </SelectField>
                <TextField
                  label={t.orders.reason}
                  name="reason"
                  optionalLabel={t.optional}
                  hint={t.orders.reasonHint}
                />
                <Button type="submit" data-testid="apply-status">
                  {t.orders.applyStatus}
                </Button>
              </form>
            )}
          </section>

          <section className="flex flex-col gap-3 border border-line bg-surface p-4">
            <h2 className="font-semibold">{t.orders.notes}</h2>
            <form action={addNote} className="flex flex-col gap-3">
              <input type="hidden" name="order_id" value={order.id} />
              <SelectField label={t.orders.noteKind} name="kind" defaultValue="confirmation_call">
                <option value="confirmation_call">{t.orders.kindCall}</option>
                <option value="internal">{t.orders.kindInternal}</option>
              </SelectField>
              <SelectField
                label={t.orders.callOutcome}
                name="call_outcome"
                defaultValue="confirmed"
              >
                {OUTCOMES.map((o) => (
                  <option key={o} value={o}>
                    {outcomes[o]}
                  </option>
                ))}
              </SelectField>
              <TextAreaField label={t.orders.noteBody} name="body" required maxLength={2000} />
              <Button type="submit" variant="secondary">
                {t.orders.addNote}
              </Button>
            </form>
            <ul className="flex flex-col gap-3 text-sm">
              {(notes ?? []).map((n) => (
                <li key={n.id} className="border-t border-line pt-2">
                  <p className="text-xs text-ink-muted">
                    {n.kind === 'confirmation_call' ? t.orders.kindCall : t.orders.kindInternal}
                    {n.call_outcome
                      ? ` · ${outcomes[n.call_outcome] ?? n.call_outcome}`
                      : ''} · {dateTime(n.created_at, locale)}
                  </p>
                  <p>{n.body}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
