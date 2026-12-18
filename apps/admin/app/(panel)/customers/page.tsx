import type { Metadata } from 'next';
import { Alert, Badge, Button, DataTable, TextField } from '@fc/design-system';
import { PageHeader } from '../../../components/PageHeader';
import { dateTime } from '../../../lib/format';
import { adminText } from '../../../lib/locale';
import { requirePermission } from '../../../lib/session';

export const metadata: Metadata = { title: 'Customers' };

export default async function Customers({ searchParams }: PageProps<'/customers'>) {
  const { supabase, permissions } = await requirePermission('customers.view');
  const { t, locale } = await adminText();
  const sp = await searchParams;
  const q =
    typeof sp.q === 'string'
      ? sp.q
          .trim()
          .replace(/[%,()]/g, '')
          .slice(0, 40)
      : '';
  // Names and phones are personal data: they need customers.view_pii (enforced by RLS too).
  const pii = permissions.has('customers.view_pii');
  let query = supabase
    .from('customers')
    .select('id, full_name, phone, email, status, created_at, user_id, orders(id)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (q) query = query.or(`full_name.ilike.%${q}%,phone.ilike.%${q.replace(/^0/, '')}%`);
  const { data, error } = pii ? await query : { data: [], error: null };
  const statusLabel = t.customers.status as Record<string, string>;

  return (
    <>
      <PageHeader title={t.nav.customers} description={t.customers.intro} />
      {!pii ? <Alert tone="warning" title={t.customers.needPii} /> : null}
      <form className="mb-4 flex max-w-xl items-end gap-2" role="search">
        <div className="flex-1">
          <TextField label={t.customers.search} name="q" defaultValue={q} />
        </div>
        <Button type="submit" variant="secondary">
          {t.search}
        </Button>
      </form>
      {error ? <Alert tone="danger" title={t.loadError} /> : null}
      <DataTable
        caption={t.nav.customers}
        rows={data ?? []}
        rowKey={(c) => c.id}
        empty={t.customers.empty}
        columns={[
          { key: 'n', header: t.customers.name, cell: (c) => c.full_name },
          { key: 'p', header: t.orders.phone, cell: (c) => <span dir="ltr">{c.phone}</span> },
          {
            key: 'a',
            header: t.customers.account,
            cell: (c) => (c.user_id ? t.customers.registered : t.customers.guest),
            hideOnMobile: true,
          },
          { key: 'o', header: t.nav.orders, cell: (c) => c.orders.length, align: 'end' },
          {
            key: 's',
            header: t.products.statusLabel,
            cell: (c) => (
              <Badge tone={c.status === 'active' ? 'success' : 'danger'}>
                {statusLabel[c.status] ?? c.status}
              </Badge>
            ),
          },
          {
            key: 'd',
            header: t.customers.since,
            cell: (c) => dateTime(c.created_at, locale),
            hideOnMobile: true,
          },
        ]}
      />
    </>
  );
}
