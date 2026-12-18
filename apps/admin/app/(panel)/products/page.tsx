import type { Metadata } from 'next';
import Link from 'next/link';
import { Alert, Badge, Button, DataTable, TextField, buttonClasses, cx } from '@fc/design-system';
import { PageHeader } from '../../../components/PageHeader';
import { nameIn } from '../../../lib/catalog';
import { dzd } from '../../../lib/format';
import { adminText } from '../../../lib/locale';
import { requirePermission } from '../../../lib/session';

export const metadata: Metadata = { title: 'Products' };

const STATUSES = ['all', 'published', 'draft', 'archived'] as const;

export default async function Products({ searchParams }: PageProps<'/products'>) {
  const { supabase, permissions } = await requirePermission('catalog.view');
  const { t, locale } = await adminText();
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as (typeof STATUSES)[number])
    ? (sp.status as (typeof STATUSES)[number])
    : 'all';
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 60) : '';

  let query = supabase
    .from('products')
    .select(
      'id, slug, gender, status, base_price_minor, compare_at_price_minor, is_new_arrival, updated_at, product_translations(locale, name), product_variants(id)',
    )
    .order('updated_at', { ascending: false })
    .limit(200);
  if (status !== 'all') query = query.eq('status', status);
  if (q) query = query.ilike('slug', `%${q.replace(/[%,()]/g, '')}%`);
  const { data, error } = await query;
  const statusLabel = t.products.status as Record<string, string>;
  const genderLabel = t.products.genders as Record<string, string>;

  return (
    <>
      <PageHeader
        title={t.nav.products}
        description={t.products.intro}
        actions={
          permissions.has('catalog.create') ? (
            <Link
              href="/products/new"
              className={buttonClasses('primary')}
              data-testid="new-product"
            >
              {t.products.new}
            </Link>
          ) : null
        }
      />
      <form className="mb-4 flex max-w-xl items-end gap-2" role="search">
        {status !== 'all' ? <input type="hidden" name="status" value={status} /> : null}
        <div className="flex-1">
          <TextField label={t.products.searchSlug} name="q" defaultValue={q} dir="ltr" />
        </div>
        <Button type="submit" variant="secondary">
          {t.search}
        </Button>
      </form>
      <nav className="mb-4 flex flex-wrap gap-2" aria-label={t.products.filter}>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === 'all' ? '/products' : `/products?status=${s}`}
            aria-current={s === status ? 'page' : undefined}
            className={cx(
              'rounded-control border px-3 py-1.5 text-sm',
              s === status
                ? 'border-ink bg-ink text-canvas'
                : 'border-line bg-surface hover:border-ink',
            )}
          >
            {s === 'all' ? t.all : statusLabel[s]}
          </Link>
        ))}
      </nav>
      {error ? <Alert tone="danger" title={t.loadError} /> : null}
      <DataTable
        caption={t.nav.products}
        rows={data ?? []}
        rowKey={(p) => p.id}
        empty={t.products.empty}
        columns={[
          {
            key: 'n',
            header: t.products.name,
            cell: (p) => (
              <Link href={`/products/${p.id}`} className="flex flex-col hover:underline">
                <span className="font-medium">
                  {nameIn(p.product_translations, locale, p.slug)}
                </span>
                <span className="text-xs text-ink-muted" dir="ltr">
                  {p.slug}
                </span>
              </Link>
            ),
          },
          {
            key: 'g',
            header: t.products.gender,
            cell: (p) => genderLabel[p.gender],
            hideOnMobile: true,
          },
          {
            key: 's',
            header: t.products.statusLabel,
            cell: (p) => (
              <Badge
                tone={
                  p.status === 'published'
                    ? 'success'
                    : p.status === 'draft'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {statusLabel[p.status]}
              </Badge>
            ),
          },
          {
            key: 'v',
            header: t.products.variants,
            cell: (p) => p.product_variants.length,
            align: 'end',
            hideOnMobile: true,
          },
          {
            key: 'p',
            header: t.products.price,
            cell: (p) => dzd(p.base_price_minor, locale),
            align: 'end',
          },
        ]}
      />
    </>
  );
}
