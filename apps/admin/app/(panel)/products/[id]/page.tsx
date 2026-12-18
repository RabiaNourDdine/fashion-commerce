import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  SelectField,
  TextAreaField,
  TextField,
} from '@fc/design-system';
import { ActionFeedback } from '../../../../components/Feedback';
import { PageHeader } from '../../../../components/PageHeader';
import { categoryOptions, nameIn } from '../../../../lib/catalog';
import { dzd, fromMinor } from '../../../../lib/format';
import { adminText } from '../../../../lib/locale';
import { requirePermission } from '../../../../lib/session';
import { setProductStatus, updateProduct } from '../actions';

export const metadata: Metadata = { title: 'Product' };

export default async function ProductDetail({ params, searchParams }: PageProps<'/products/[id]'>) {
  const { supabase, permissions } = await requirePermission('catalog.view');
  const { t, locale } = await adminText();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: p } = await supabase
    .from('products')
    .select(
      '*, product_translations(locale, name, description), product_variants(id, sku, status, price_override_minor, position, inventory_levels(available, on_hand, reserved))',
    )
    .eq('id', id)
    .maybeSingle();
  if (!p) notFound();
  const categories = await categoryOptions(supabase, locale);
  const tr = (l: string) => p.product_translations.find((x) => x.locale === l);
  const statusLabel = t.products.status as Record<string, string>;
  const g = t.products.genders as Record<string, string>;
  const canEdit = permissions.has('catalog.edit');
  const canPublish = permissions.has('catalog.publish');
  const storeUrl = process.env.NEXT_PUBLIC_STORE_URL || 'http://localhost:3000';
  const variants = [...p.product_variants].sort((a, b) => a.position - b.position);

  const statusButton = (
    to: 'published' | 'draft' | 'archived',
    label: string,
    variant: 'primary' | 'secondary' | 'danger',
  ) => (
    <form action={setProductStatus}>
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="status" value={to} />
      <Button type="submit" variant={variant} size="sm" data-testid={`status-${to}`}>
        {label}
      </Button>
    </form>
  );

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/products" className="underline">
          {t.nav.products}
        </Link>
      </p>
      <PageHeader
        title={nameIn(p.product_translations, locale, p.slug)}
        description={p.slug}
        actions={
          <>
            <Badge
              tone={
                p.status === 'published' ? 'success' : p.status === 'draft' ? 'warning' : 'neutral'
              }
            >
              {statusLabel[p.status]}
            </Badge>
            {p.status === 'published' ? (
              <a
                className="text-sm underline"
                target="_blank"
                rel="noreferrer"
                href={`${storeUrl}/${locale}/p/${p.slug}`}
              >
                {t.products.viewInStore}
              </a>
            ) : null}
          </>
        }
      />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={await searchParams} />
      </div>

      {canPublish ? (
        <div className="mb-8 flex flex-wrap items-center gap-2 border border-line bg-surface p-4">
          <span className="me-2 text-sm text-ink-muted">{t.products.visibility}</span>
          {p.status !== 'published'
            ? statusButton('published', t.products.publish, 'primary')
            : null}
          {p.status !== 'draft' ? statusButton('draft', t.products.toDraft, 'secondary') : null}
          {p.status !== 'archived' ? statusButton('archived', t.products.archive, 'danger') : null}
          <p className="w-full text-xs text-ink-muted">{t.products.archiveNote}</p>
        </div>
      ) : null}

      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form action={updateProduct} className="flex flex-col gap-4">
          <input type="hidden" name="id" value={p.id} />
          <h2 className="text-lg font-semibold">{t.products.details}</h2>
          <fieldset disabled={!canEdit} className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t.products.nameAr}
                name="name_ar"
                required
                lang="ar"
                dir="rtl"
                defaultValue={tr('ar')?.name ?? ''}
              />
              <TextField
                label={t.products.nameEn}
                name="name_en"
                lang="en"
                dir="ltr"
                optionalLabel={t.optional}
                defaultValue={tr('en')?.name ?? ''}
              />
              <TextField
                label={t.products.priceDa}
                name="base_price"
                required
                inputMode="decimal"
                dir="ltr"
                defaultValue={fromMinor(p.base_price_minor)}
              />
              <TextField
                label={t.products.compareAtDa}
                name="compare_at_price"
                inputMode="decimal"
                dir="ltr"
                optionalLabel={t.optional}
                defaultValue={fromMinor(p.compare_at_price_minor)}
              />
              <SelectField label={t.products.gender} name="gender" defaultValue={p.gender}>
                {['women', 'men', 'unisex'].map((v) => (
                  <option key={v} value={v}>
                    {g[v]}
                  </option>
                ))}
              </SelectField>
              <Checkbox
                label={t.products.newArrival}
                name="is_new_arrival"
                defaultChecked={p.is_new_arrival}
              />
            </div>
            <TextAreaField
              label={t.products.descriptionAr}
              name="description_ar"
              lang="ar"
              dir="rtl"
              optionalLabel={t.optional}
              defaultValue={tr('ar')?.description ?? ''}
            />
            <TextAreaField
              label={t.products.descriptionEn}
              name="description_en"
              lang="en"
              dir="ltr"
              optionalLabel={t.optional}
              defaultValue={tr('en')?.description ?? ''}
            />
            {canEdit ? (
              <div>
                <Button type="submit" data-testid="save-product">
                  {t.save}
                </Button>
              </div>
            ) : (
              <p className="text-sm text-ink-muted">{t.readOnly}</p>
            )}
          </fieldset>
        </form>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">{t.products.variants}</h2>
          <DataTable
            caption={t.products.variants}
            rows={variants}
            rowKey={(v) => v.id}
            empty={t.products.noVariants}
            columns={[
              { key: 's', header: 'SKU', cell: (v) => <span dir="ltr">{v.sku}</span> },
              { key: 'st', header: t.products.statusLabel, cell: (v) => v.status },
              {
                key: 'p',
                header: t.products.price,
                cell: (v) => dzd(v.price_override_minor ?? p.base_price_minor, locale),
                align: 'end',
              },
              {
                key: 'a',
                header: t.inventory.available,
                cell: (v) => v.inventory_levels.reduce((n, l) => n + (l.available ?? 0), 0),
                align: 'end',
              },
              {
                key: 'i',
                header: '',
                cell: (v) => (
                  <Link className="text-sm underline" href={`/inventory?variant=${v.id}`}>
                    {t.products.stock}
                  </Link>
                ),
              },
            ]}
          />
          <p className="text-xs text-ink-muted">{t.products.variantsNote}</p>
        </section>
      </div>
    </>
  );
}
