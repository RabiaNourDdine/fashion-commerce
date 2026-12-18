import Link from 'next/link';
import { Alert, DataTable } from '@fc/design-system';
import { PageHeader } from '../../components/PageHeader';
import { OrderStatusBadge } from '../../components/StatusBadge';
import { dateTime, dzd } from '../../lib/format';
import { adminText } from '../../lib/locale';
import { staffSession } from '../../lib/session';

interface Tile {
  key: string;
  value: number;
  href?: string;
  money?: boolean;
  tone?: 'warning' | 'danger';
}

export default async function Dashboard() {
  const { supabase, permissions } = await staffSession();
  const { t, locale } = await adminText();
  const { data, error } = await supabase.rpc('admin_dashboard');
  const d = (data ?? {}) as Record<string, number | undefined>;

  const tiles: Tile[] = [
    {
      key: 'orders_pending',
      value: d.orders_pending!,
      href: '/orders?status=pending',
      tone: 'warning',
    },
    { key: 'orders_to_prepare', value: d.orders_to_prepare!, href: '/orders?status=confirmed' },
    { key: 'orders_in_delivery', value: d.orders_in_delivery!, href: '/orders?status=shipped' },
    { key: 'orders_today', value: d.orders_today!, href: '/orders' },
    { key: 'delivered_revenue_30d_minor', value: d.delivered_revenue_30d_minor!, money: true },
    {
      key: 'variants_low_stock',
      value: d.variants_low_stock!,
      href: '/inventory?filter=low',
      tone: 'warning',
    },
    {
      key: 'variants_out_of_stock',
      value: d.variants_out_of_stock!,
      href: '/inventory?filter=out',
      tone: 'danger',
    },
    { key: 'products_published', value: d.products_published!, href: '/products?status=published' },
    { key: 'products_draft', value: d.products_draft!, href: '/products?status=draft' },
    { key: 'customers', value: d.customers!, href: '/customers' },
  ].filter((tile) => typeof tile.value === 'number') as Tile[];

  const labels = t.dash.tiles as Record<string, string>;
  const recent = permissions.has('orders.view')
    ? ((
        await supabase
          .from('orders')
          .select('id, order_number, recipient_name, status, total_minor, placed_at')
          .order('placed_at', { ascending: false })
          .limit(6)
      ).data ?? [])
    : [];

  return (
    <>
      <PageHeader title={t.nav.dashboard} description={t.dash.intro} />
      {error ? <Alert tone="danger" title={t.loadError} /> : null}
      <ul
        className="grid grid-cols-2 gap-px overflow-hidden border border-line bg-line sm:grid-cols-3 xl:grid-cols-5"
        data-testid="dashboard-tiles"
      >
        {tiles.map((tile) => {
          const body = (
            <>
              <span className="text-sm text-ink-muted">{labels[tile.key]}</span>
              <span
                className={
                  'text-2xl font-semibold ' +
                  (tile.tone && tile.value > 0
                    ? tile.tone === 'danger'
                      ? 'text-danger'
                      : 'text-warning'
                    : 'text-ink')
                }
              >
                {tile.money
                  ? dzd(tile.value, locale)
                  : tile.value.toLocaleString(locale === 'ar' ? 'ar-DZ' : 'en-GB')}
              </span>
            </>
          );
          return (
            <li key={tile.key} className="bg-surface">
              {tile.href ? (
                <Link href={tile.href} className="flex h-full flex-col gap-2 p-4 hover:bg-raised">
                  {body}
                </Link>
              ) : (
                <div className="flex h-full flex-col gap-2 p-4">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {permissions.has('orders.view') ? (
        <section className="mt-10 flex flex-col gap-3" aria-labelledby="recent">
          <div className="flex items-baseline justify-between">
            <h2 id="recent" className="text-lg font-semibold">
              {t.dash.recentOrders}
            </h2>
            <Link href="/orders" className="text-sm underline">
              {t.viewAll}
            </Link>
          </div>
          <DataTable
            caption={t.dash.recentOrders}
            rows={recent}
            rowKey={(o) => o.id}
            empty={t.orders.empty}
            columns={[
              {
                key: 'n',
                header: t.orders.number,
                cell: (o) => (
                  <Link
                    className="font-medium underline-offset-4 hover:underline"
                    dir="ltr"
                    href={`/orders/${o.id}`}
                  >
                    {o.order_number}
                  </Link>
                ),
              },
              { key: 'c', header: t.orders.customer, cell: (o) => o.recipient_name },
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
        </section>
      ) : null}
    </>
  );
}
