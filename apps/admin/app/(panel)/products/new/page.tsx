import type { Metadata } from 'next';
import Link from 'next/link';
import { Button, Checkbox, SelectField, TextAreaField, TextField } from '@fc/design-system';
import { ActionFeedback } from '../../../../components/Feedback';
import { PageHeader } from '../../../../components/PageHeader';
import { categoryOptions } from '../../../../lib/catalog';
import { adminText } from '../../../../lib/locale';
import { requirePermission } from '../../../../lib/session';
import { createProduct } from '../actions';

export const metadata: Metadata = { title: 'New product' };

const CLOTHING = ['xs', 's', 'm', 'l', 'xl', 'xxl', 'one-size'];
const SHOES = [
  'eu-36',
  'eu-37',
  'eu-38',
  'eu-39',
  'eu-40',
  'eu-41',
  'eu-42',
  'eu-43',
  'eu-44',
  'eu-45',
];

export default async function NewProduct({ searchParams }: PageProps<'/products/new'>) {
  const { supabase } = await requirePermission('catalog.create');
  const { t, locale } = await adminText();
  const categories = await categoryOptions(supabase, locale);
  const g = t.products.genders as Record<string, string>;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/products" className="underline">
          {t.nav.products}
        </Link>
      </p>
      <PageHeader title={t.products.new} description={t.products.newIntro} />
      <div className="mb-4">
        <ActionFeedback locale={locale} params={await searchParams} />
      </div>
      <form action={createProduct} className="flex max-w-3xl flex-col gap-8">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">{t.products.basics}</legend>
          <TextField label={t.products.nameAr} name="name_ar" required lang="ar" dir="rtl" />
          <TextField
            label={t.products.nameEn}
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
          <TextField
            label={t.products.skuPrefix}
            name="sku_prefix"
            required
            dir="ltr"
            pattern="[A-Za-z0-9-]{2,20}"
            hint={t.products.skuHint}
          />
          <SelectField label={t.products.gender} name="gender" required defaultValue="women">
            {['women', 'men', 'unisex'].map((v) => (
              <option key={v} value={v}>
                {g[v]}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t.products.category}
            name="category_id"
            optionalLabel={t.optional}
            defaultValue=""
          >
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">{t.products.pricing}</legend>
          <TextField
            label={t.products.priceDa}
            name="base_price"
            required
            inputMode="decimal"
            dir="ltr"
          />
          <TextField
            label={t.products.compareAtDa}
            name="compare_at_price"
            inputMode="decimal"
            dir="ltr"
            optionalLabel={t.optional}
            hint={t.products.compareHint}
          />
          <Checkbox label={t.products.newArrival} name="is_new_arrival" defaultChecked />
        </fieldset>
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 font-semibold">{t.products.sizes}</legend>
          <p className="text-sm text-ink-muted">{t.products.sizesHint}</p>
          {[CLOTHING, SHOES].map((group, i) => (
            <div key={i} className="flex flex-wrap gap-x-4">
              {group.map((s) => (
                <Checkbox
                  key={s}
                  label={<span dir="ltr">{s.replace('eu-', 'EU ').toUpperCase()}</span>}
                  name="sizes"
                  value={s}
                  defaultChecked={i === 0 && ['s', 'm', 'l'].includes(s)}
                />
              ))}
            </div>
          ))}
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 font-semibold">{t.products.description}</legend>
          <TextAreaField
            label={t.products.descriptionAr}
            name="description_ar"
            lang="ar"
            dir="rtl"
            optionalLabel={t.optional}
          />
          <TextAreaField
            label={t.products.descriptionEn}
            name="description_en"
            lang="en"
            dir="ltr"
            optionalLabel={t.optional}
          />
        </fieldset>
        <p className="text-sm text-ink-muted">{t.products.draftNote}</p>
        <div>
          <Button type="submit" data-testid="create-product">
            {t.products.createDraft}
          </Button>
        </div>
      </form>
    </>
  );
}
