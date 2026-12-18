import 'server-only';
import type { Locale } from '@fc/i18n';
import { garmentKindFor, type ProductCardData } from '@fc/storefront-ui';
import { publicSupabase } from './supabase-public';

/** Shapes returned by the catalog_v1_* functions (supabase/migrations/…_catalog_read_contract). */
export interface CatalogCard {
  id: string;
  slug: string;
  gender: 'men' | 'women' | 'unisex';
  name: string;
  price_minor: number;
  compare_at_price_minor: number | null;
  currency: string;
  is_new_arrival: boolean;
  category_slug: string | null;
  colors: string[];
  in_stock: boolean;
}

export interface CatalogPage {
  items: CatalogCard[];
  total: number;
  limit: number;
  offset: number;
}

export interface CatalogCategory {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
}

export interface CatalogVariant {
  id: string;
  sku: string;
  price_minor: number;
  stock_state: 'in_stock' | 'low_stock' | 'out_of_stock';
  options: Record<string, string>;
}

export interface CatalogOption {
  type: string;
  label: string;
  values: { code: string; label: string; position: number }[];
}

export interface CatalogProduct extends CatalogCard {
  short_description: string | null;
  description: string | null;
  category: { slug: string; name: string } | null;
  options: CatalogOption[];
  variants: CatalogVariant[];
}

export class CatalogUnavailableError extends Error {
  override name = 'CatalogUnavailableError';
}

function client() {
  const supabase = publicSupabase();
  if (!supabase) throw new CatalogUnavailableError('The store is not connected to its database.');
  return supabase;
}

export const SORTS = ['newest', 'price_asc', 'price_desc'] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 12;

export async function listProducts(params: {
  locale: Locale;
  gender?: 'men' | 'women';
  category?: string;
  query?: string;
  sort?: Sort;
  page?: number;
  limit?: number;
}): Promise<CatalogPage> {
  const limit = params.limit ?? PAGE_SIZE;
  const { data, error } = await client().rpc('catalog_v1_products', {
    p_locale: params.locale,
    p_gender: params.gender,
    p_category_slug: params.category,
    p_query: params.query,
    p_sort: params.query && !params.sort ? 'relevance' : (params.sort ?? 'newest'),
    p_limit: limit,
    p_offset: Math.max(0, (params.page ?? 1) - 1) * limit,
  });
  if (error) throw new CatalogUnavailableError(error.message);
  return data as unknown as CatalogPage;
}

export async function listCategories(locale: Locale): Promise<CatalogCategory[]> {
  const { data, error } = await client().rpc('catalog_v1_categories', { p_locale: locale });
  if (error) throw new CatalogUnavailableError(error.message);
  return data as unknown as CatalogCategory[];
}

/** `undefined` when no published product has this slug. */
export async function getProduct(
  slug: string,
  locale: Locale,
): Promise<CatalogProduct | undefined> {
  const { data, error } = await client().rpc('catalog_v1_product', {
    p_slug: slug,
    p_locale: locale,
  });
  if (error) throw new CatalogUnavailableError(error.message);
  return (data as unknown as CatalogProduct | null) ?? undefined;
}

export async function isDemoData(): Promise<boolean> {
  const supabase = publicSupabase();
  if (!supabase) return false;
  const { data } = await supabase
    .from('store_settings')
    .select('value')
    .eq('key', 'store.demo_data')
    .maybeSingle();
  return data?.value === true;
}

export function toCard(p: CatalogCard, locale: Locale): ProductCardData {
  return {
    name: p.name,
    href: `/${locale}/p/${p.slug}`,
    kind: garmentKindFor(p.category_slug, p.gender),
    colourHexes: p.colors,
    priceMinor: p.price_minor,
    compareAtMinor: p.compare_at_price_minor,
    currency: p.currency,
    isNew: p.is_new_arrival,
    stock: p.in_stock ? 'in_stock' : 'out_of_stock',
  };
}
