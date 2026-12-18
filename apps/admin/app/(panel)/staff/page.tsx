import type { Metadata } from 'next';
import { Alert, Badge, DataTable } from '@fc/design-system';
import { PageHeader } from '../../../components/PageHeader';
import { dateTime } from '../../../lib/format';
import { adminText } from '../../../lib/locale';
import { requirePermission } from '../../../lib/session';

export const metadata: Metadata = { title: 'Staff' };

export default async function Staff() {
  const { supabase } = await requirePermission('staff.manage');
  const { t, locale } = await adminText();
  const [{ data: members }, { data: roles }] = await Promise.all([
    supabase
      .from('staff_members')
      .select('user_id, full_name, status, created_at, staff_roles(roles(key, name))')
      .order('created_at'),
    supabase
      .from('roles')
      .select('key, name, description, role_permissions(permission_code)')
      .order('name'),
  ]);

  return (
    <>
      <PageHeader title={t.nav.staff} description={t.staff.intro} />
      <Alert tone="neutral" title={t.staff.invitesLater}>
        {t.staff.invitesLaterBody}
      </Alert>
      <section className="mt-6 flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t.staff.members}</h2>
        <DataTable
          caption={t.staff.members}
          rows={members ?? []}
          rowKey={(s) => s.user_id}
          empty={t.staff.empty}
          columns={[
            { key: 'n', header: t.customers.name, cell: (s) => s.full_name },
            {
              key: 'r',
              header: t.staff.roles,
              cell: (s) =>
                s.staff_roles
                  .map((r) => r.roles?.name)
                  .filter(Boolean)
                  .join('، '),
            },
            {
              key: 's',
              header: t.products.statusLabel,
              cell: (s) => (
                <Badge tone={s.status === 'active' ? 'success' : 'neutral'}>
                  {s.status === 'active' ? t.active : t.inactive}
                </Badge>
              ),
            },
            {
              key: 'd',
              header: t.customers.since,
              cell: (s) => dateTime(s.created_at, locale),
              hideOnMobile: true,
            },
          ]}
        />
      </section>
      <section className="mt-10 flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t.staff.rolesTitle}</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {(roles ?? []).map((r) => (
            <li key={r.key} className="border border-line bg-surface p-4">
              <p className="font-medium">{r.name}</p>
              {r.description ? <p className="text-sm text-ink-muted">{r.description}</p> : null}
              <p className="mt-2 text-xs text-ink-muted" dir="ltr">
                {r.role_permissions.map((p) => p.permission_code).join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
