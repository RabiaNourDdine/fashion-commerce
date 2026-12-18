import type { Metadata } from 'next';
import { revalidatePath } from 'next/cache';
import { Badge, Button, DataTable, TextField } from '@fc/design-system';
import { ActionFeedback } from '../../../components/Feedback';
import { PageHeader } from '../../../components/PageHeader';
import { done } from '../../../lib/feedback';
import { adminText } from '../../../lib/locale';
import { requirePermission, staffSession } from '../../../lib/session';

export const metadata: Metadata = { title: 'Categories' };

async function createCategory(form: FormData) {
  'use server';
  const { supabase } = await staffSession();
  const slug = String(form.get('slug') ?? '')
    .trim()
    .toLowerCase();
  const nameAr = String(form.get('name_ar') ?? '').trim();
  const nameEn = String(form.get('name_en') ?? '').trim();
  const { data, error } = await supabase
    .from('categories')
    .insert({ slug, position: 100 })
    .select('id')
    .single();
  if (error || !data) done('/categories', error);
  const rows = [
    { category_id: data.id, locale: 'ar', name: nameAr },
    ...(nameEn ? [{ category_id: data.id, locale: 'en', name: nameEn }] : []),
  ];
  const { error: tErr } = await supabase.from('category_translations').insert(rows);
  revalidatePath('/categories');
  done('/categories', tErr);
}

async function toggleCategory(form: FormData) {
  'use server';
  const { supabase } = await staffSession();
  const { error } = await supabase
    .from('categories')
    .update({ is_active: form.get('active') === 'true' })
    .eq('id', String(form.get('id')));
  revalidatePath('/categories');
  done('/categories', error);
}

export default async function Categories({ searchParams }: PageProps<'/categories'>) {
  const { supabase, permissions } = await requirePermission('catalog.view');
  const { t, locale } = await adminText();
  const { data } = await supabase
    .from('categories')
    .select(
      'id, slug, is_active, position, category_translations(locale, name), product_categories(product_id)',
    )
    .order('position');
  const canEdit = permissions.has('catalog.edit');
  const canCreate = permissions.has('catalog.create');

  return (
    <>
      <PageHeader title={t.nav.categories} description={t.categories.intro} />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={await searchParams} />
      </div>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <DataTable
          caption={t.nav.categories}
          rows={data ?? []}
          rowKey={(c) => c.id}
          empty={t.categories.empty}
          columns={[
            {
              key: 'ar',
              header: t.categories.nameAr,
              cell: (c) => c.category_translations.find((x) => x.locale === 'ar')?.name ?? '—',
            },
            {
              key: 'en',
              header: t.categories.nameEn,
              cell: (c) => c.category_translations.find((x) => x.locale === 'en')?.name ?? '—',
              hideOnMobile: true,
            },
            {
              key: 's',
              header: t.products.slug,
              cell: (c) => <span dir="ltr">{c.slug}</span>,
              hideOnMobile: true,
            },
            {
              key: 'n',
              header: t.nav.products,
              cell: (c) => c.product_categories.length,
              align: 'end',
            },
            {
              key: 'a',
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
              cell: (c) =>
                canEdit ? (
                  <form action={toggleCategory}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="active" value={String(!c.is_active)} />
                    <Button type="submit" variant="quiet" size="sm">
                      {c.is_active ? t.deactivate : t.activate}
                    </Button>
                  </form>
                ) : null,
            },
          ]}
        />
        {canCreate ? (
          <form
            action={createCategory}
            className="flex flex-col gap-4 self-start border border-line bg-surface p-4"
          >
            <h2 className="font-semibold">{t.categories.new}</h2>
            <TextField label={t.categories.nameAr} name="name_ar" required lang="ar" dir="rtl" />
            <TextField
              label={t.categories.nameEn}
              name="name_en"
              lang="en"
              dir="ltr"
              optionalLabel={t.optional}
            />
            <TextField
              label={t.products.slug}
              name="slug"
              required
              dir="ltr"
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              hint={t.products.slugHint}
            />
            <Button type="submit">{t.categories.create}</Button>
          </form>
        ) : null}
      </div>
    </>
  );
}
