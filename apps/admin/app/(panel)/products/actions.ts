'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { done, errorCodeOf } from '../../../lib/feedback';
import { toMinor } from '../../../lib/format';
import { staffSession } from '../../../lib/session';

const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export async function createProduct(form: FormData) {
  const { supabase } = await staffSession();
  const price = toMinor(form.get('base_price'));
  const compare = text(form, 'compare_at_price') ? toMinor(form.get('compare_at_price')) : null;
  if (price === null || price <= 0) redirect('/products/new?error=invalid_price');
  const { data, error } = await supabase.rpc('admin_product_create', {
    p_input: {
      slug: text(form, 'slug').toLowerCase(),
      gender: text(form, 'gender'),
      category_id: text(form, 'category_id') || null,
      base_price_minor: price,
      compare_at_price_minor: compare,
      is_new_arrival: form.get('is_new_arrival') === 'on',
      name_ar: text(form, 'name_ar'),
      name_en: text(form, 'name_en') || null,
      description_ar: text(form, 'description_ar') || null,
      description_en: text(form, 'description_en') || null,
      sizes: form.getAll('sizes').map(String),
      sku_prefix: text(form, 'sku_prefix').toUpperCase(),
    },
  });
  if (error) redirect(`/products/new?error=${errorCodeOf(error)}`);
  revalidatePath('/products');
  redirect(`/products/${data}?ok=1`);
}

export async function updateProduct(form: FormData) {
  const id = text(form, 'id');
  const { supabase } = await staffSession();
  const price = toMinor(form.get('base_price'));
  const compare = text(form, 'compare_at_price') ? toMinor(form.get('compare_at_price')) : null;
  if (price === null || price <= 0) done(`/products/${id}`, { message: 'invalid_price' });
  const { error } = await supabase
    .from('products')
    .update({
      base_price_minor: price,
      compare_at_price_minor: compare,
      gender: text(form, 'gender') as 'men' | 'women' | 'unisex',
      is_new_arrival: form.get('is_new_arrival') === 'on',
      ...(text(form, 'category_id') ? { primary_category_id: text(form, 'category_id') } : {}),
    })
    .eq('id', id);
  if (error) done(`/products/${id}`, error);
  if (text(form, 'category_id')) {
    const { error: cErr } = await supabase
      .from('product_categories')
      .upsert(
        { product_id: id, category_id: text(form, 'category_id') },
        { onConflict: 'product_id,category_id', ignoreDuplicates: true },
      );
    if (cErr) done(`/products/${id}`, cErr);
  }
  for (const locale of ['ar', 'en'] as const) {
    const name = text(form, `name_${locale}`);
    const description = text(form, `description_${locale}`) || null;
    if (!name) continue;
    const { error: tErr } = await supabase
      .from('product_translations')
      .upsert({ product_id: id, locale, name, description }, { onConflict: 'product_id,locale' });
    if (tErr) done(`/products/${id}`, tErr);
  }
  revalidatePath(`/products/${id}`);
  done(`/products/${id}`);
}

/** Publish / back to draft / archive. The database checks catalog.publish and the default-language name. */
export async function setProductStatus(form: FormData) {
  const id = text(form, 'id');
  const status = text(form, 'status') as 'draft' | 'published' | 'archived';
  const { supabase } = await staffSession();
  const { error } = await supabase.from('products').update({ status }).eq('id', id);
  revalidatePath(`/products/${id}`);
  done(`/products/${id}`, error);
}
