import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Button, DataTable, TextField, cx } from '@fc/design-system';
import { PageHeader } from '../../../components/PageHeader';
import { OrderStatusBadge } from '../../../components/StatusBadge';
import { dateTime, dzd } from '../../../lib/format';
import { adminText } from '../../../lib/locale';
import { requirePermission } from '../../../lib/session';

export const metadata: Metadata = { title: 'Orders' };

const FILTERS = [
  'all',
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'failed_delivery',
  'cancelled',
  'returned',
] as const;
type Filter = (typeof FILTERS)[number];

export default async function Orders({ searchParams }: PageProps<'/orders'>) {
  const { supabase } = await requirePermission('orders.view');
  const { t, m, locale } = await adminText();
  const sp = await searchParams;
  const status: Filter = FILTERS.includes(sp.status as Filter) ? (sp.status as Filter) : 'all';
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 40) : '';

  let query = supabase
    .from('orders')
    .select(
      'id, order_number, recipient_name, phone, region_name, status, total_minor, placed_at, shipping_method_code',
    )
    .order('placed_at', { ascending: false })
    .limit(100);
  if (status !== 'all') query = query.eq('status', status);
  if (q) {
    const safe = q.replace(/[%,()]/g, '');
    const digits = safe.replace(/\D/g, '').replace(/^0/, '');
    query = query.or(
      [
        `order_number.ilike.%${safe}%`,
        `recipient_name.ilike.%${safe}%`,
        digits.length >= 4 ? `phone.ilike.%${digits}%` : null,
      ]
        .filter(Boolean)
        .join(','),
    );
  }
  const { data: orders, error } = await query;
  const labels = m.orderStatus as Record<string, string>;

  return (
    <>
      <PageHeader title={t.nav.orders} description={t.orders.intro} />
      <form className="mb-4 flex max-w-xl items-end gap-2" role="search">
        {status !== 'all' ? <input type="hidden" name="status" value={status} /> : null}
        <div className="flex-1">
          <TextField
            label={t.orders.search}
            name="q"
            defaultValue={q}
            placeholder={t.orders.searchPlaceholder}
          />
        </div>
        <Button type="submit" variant="secondary">
          {t.search}
        </Button>
      </form>
      <nav aria-label={t.orders.filter} className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={`/orders${f === 'all' ? '' : `?status=${f}`}${q ? `${f === 'all' ? '?' : '&'}q=${encodeURIComponent(q)}` : ''}`}
            aria-current={f === status ? 'page' : undefined}
            className={cx(
              'rounded-control border px-3 py-1.5 text-sm',
              f === status
                ? 'border-ink bg-ink text-canvas'
                : 'border-line bg-surface text-ink hover:border-ink',
            )}
          >
            {f === 'all' ? t.all : labels[f]}
          </Link>
        ))}
      </nav>
      {error ? <Alert tone="danger" title={t.loadError} /> : null}
      <DataTable
        caption={t.nav.orders}
        rows={orders ?? []}
        rowKey={(o) => o.id}
        empty={q || status !== 'all' ? t.orders.noMatch : t.orders.empty}
        columns={[
          {
            key: 'n',
            header: t.orders.number,
            cell: (o) => (
              <Link
                className="font-medium hover:underline"
                dir="ltr"
                href={`/orders/${o.id}`}
                data-testid="order-link"
              >
                {o.order_number}
              </Link>
            ),
          },
          {
            key: 'c',
            header: t.orders.customer,
            cell: (o) => (
              <span className="flex flex-col">
                <span>{o.recipient_name}</span>
                <span className="text-xs text-ink-muted" dir="ltr">
                  {o.phone}
                </span>
              </span>
            ),
          },
          { key: 'r', header: t.orders.wilaya, cell: (o) => o.region_name, hideOnMobile: true },
          {
            key: 's',
            header: t.orders.status,
            cell: (o) => <OrderStatusBadge status={o.status} locale={locale} />,
          },
          {
            key: 'd',
            header: t.orders.placed,
            cell: (o) => dateTime(o.placed_at, locale),
            hideOnMobile: true,
          },
          {
            key: 't',
            header: t.orders.total,
            cell: (o) => dzd(o.total_minor, locale),
            align: 'end',
          },
        ]}
      />
    </>
  );
}
