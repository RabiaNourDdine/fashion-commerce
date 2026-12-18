-- =============================================================================
-- 0007 Admin commands for the first admin screens, and an additive change to the
-- catalog card (ADR-12 allows adding fields to catalog_v1_*; removing or renaming
-- one needs catalog_v2_*).
-- Everything here runs as the CALLER (security invoker) unless stated: row-level
-- security on the underlying tables stays the single authorization check.
-- =============================================================================

-- Catalog card: add the primary category slug and the colour swatches of the
-- product's active variants (the storefront draws placeholder art until photos exist).
create or replace function private.product_card(p_product_id uuid, p_locale text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'slug', p.slug, 'gender', p.gender,
    'name', coalesce(t.name, td.name),
    'price_minor', (select min(coalesce(v.price_override_minor, p.base_price_minor)) from public.product_variants v
                    where v.product_id = p.id and v.status = 'active'),
    'compare_at_price_minor', p.compare_at_price_minor,
    'currency', p.currency,
    'is_new_arrival', p.is_new_arrival,
    'category_slug', (select c.slug from public.categories c where c.id = p.primary_category_id),
    'colors', (select coalesce(jsonb_agg(distinct ov.swatch_hex), '[]'::jsonb)
               from public.product_variants v
               join public.variant_option_values vov on vov.variant_id = v.id
               join public.option_values ov on ov.id = vov.option_value_id and ov.swatch_hex is not null
               where v.product_id = p.id and v.status = 'active'),
    'image', (select jsonb_build_object('path', m.storage_path, 'alt', coalesce(m.alt ->> p_locale, m.alt ->> 'ar'),
                       'width', m.width, 'height', m.height)
              from public.product_media m where m.product_id = p.id order by m.position limit 1),
    'in_stock', exists (select 1 from public.product_variants v
                        join public.inventory_levels il on il.variant_id = v.id and il.location_id = private.default_location()
                        where v.product_id = p.id and v.status = 'active' and il.available > 0)
  )
  from public.products p
  left join public.product_translations t on t.product_id = p.id and t.locale = p_locale
  left join public.product_translations td on td.product_id = p.id
    and td.locale = (select code from public.locales where is_default)
  where p.id = p_product_id;
$$;

-- Create a product with its translations and one variant per size, in one transaction.
-- Runs as the caller: the inserts need catalog.create through RLS. The product starts
-- as a draft; publishing is a separate update (guarded by catalog.publish).
create or replace function public.admin_product_create(p_input jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_product uuid;
  v_size_type uuid;
  v_size record;
  v_variant uuid;
  v_prefix text := upper(nullif(trim(p_input ->> 'sku_prefix'), ''));
  v_position integer := 0;
begin
  -- private.fail is not executable by callers; invoker code raises directly.
  if not private.has_permission('catalog.create') then
    raise exception using errcode = 'P0001', message = 'forbidden: missing permission catalog.create';
  end if;
  if v_prefix is null or v_prefix !~ '^[A-Z0-9][A-Z0-9-]{1,40}$' then
    raise exception using errcode = 'P0001', message = 'invalid_request: sku_prefix: letters, digits and dashes';
  end if;
  if jsonb_typeof(p_input -> 'sizes') <> 'array' or jsonb_array_length(p_input -> 'sizes') = 0 then
    raise exception using errcode = 'P0001', message = 'invalid_request: choose at least one size';
  end if;

  insert into public.products (slug, gender, primary_category_id, base_price_minor, compare_at_price_minor,
                               is_new_arrival, status)
  values (p_input ->> 'slug', (p_input ->> 'gender')::public.product_gender,
          nullif(p_input ->> 'category_id', '')::uuid, (p_input ->> 'base_price_minor')::bigint,
          nullif(p_input ->> 'compare_at_price_minor', '')::bigint,
          coalesce((p_input ->> 'is_new_arrival')::boolean, false), 'draft')
  returning id into v_product;

  insert into public.product_translations (product_id, locale, name, description)
  select v_product, l.locale, l.name, nullif(trim(l.description), '')
  from (values ('ar', p_input ->> 'name_ar', p_input ->> 'description_ar'),
               ('en', p_input ->> 'name_en', p_input ->> 'description_en')) as l(locale, name, description)
  where nullif(trim(l.name), '') is not null;

  if nullif(p_input ->> 'category_id', '') is not null then
    insert into public.product_categories (product_id, category_id) values (v_product, (p_input ->> 'category_id')::uuid);
  end if;

  select id into v_size_type from public.option_types where key = 'size';
  insert into public.product_options (product_id, option_type_id, position) values (v_product, v_size_type, 1);

  for v_size in
    select ov.id, ov.code from public.option_values ov
    where ov.option_type_id = v_size_type
      and ov.code in (select jsonb_array_elements_text(p_input -> 'sizes'))
    order by ov.position
  loop
    v_position := v_position + 1;
    insert into public.product_variants (product_id, sku, position)
    values (v_product, v_prefix || '-' || upper(v_size.code), v_position)
    returning id into v_variant;
    insert into public.variant_option_values (variant_id, option_type_id, option_value_id)
    values (v_variant, v_size_type, v_size.id);
  end loop;

  if v_position = 0 then
    raise exception using errcode = 'P0001', message = 'invalid_request: unknown sizes';
  end if;
  return v_product;
end;
$$;
revoke all on function public.admin_product_create(jsonb) from public, anon;
grant execute on function public.admin_product_create(jsonb) to authenticated;

-- Dashboard figures. Each block is returned only with the permission that guards it.
create or replace function public.admin_dashboard()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_result jsonb := '{}'::jsonb;
begin
  if not private.is_active_staff() then
    perform private.fail('forbidden', 'staff only');
  end if;
  if private.has_permission('orders.view') then
    v_result := v_result || jsonb_build_object(
      'orders_pending', (select count(*) from public.orders where status = 'pending'),
      'orders_to_prepare', (select count(*) from public.orders where status in ('confirmed', 'preparing')),
      'orders_in_delivery', (select count(*) from public.orders where status in ('shipped', 'out_for_delivery')),
      'orders_today', (select count(*) from public.orders where placed_at >= date_trunc('day', now())));
  end if;
  if private.has_permission('analytics.view_financials') then
    v_result := v_result || jsonb_build_object(
      'delivered_revenue_30d_minor', (select coalesce(sum(total_minor), 0) from public.orders
                                      where status = 'delivered' and delivered_at >= now() - interval '30 days'));
  end if;
  if private.has_permission('inventory.view') then
    v_result := v_result || jsonb_build_object(
      'variants_low_stock', (select count(*) from public.inventory_levels
                             where available > 0 and available <= low_stock_threshold),
      'variants_out_of_stock', (select count(*) from public.product_variants v
                                left join public.inventory_levels il on il.variant_id = v.id
                                where v.status = 'active' and coalesce(il.available, 0) <= 0));
  end if;
  if private.has_permission('catalog.view') then
    v_result := v_result || jsonb_build_object(
      'products_published', (select count(*) from public.products where status = 'published'),
      'products_draft', (select count(*) from public.products where status = 'draft'));
  end if;
  if private.has_permission('customers.view') then
    v_result := v_result || jsonb_build_object('customers', (select count(*) from public.customers));
  end if;
  return v_result;
end;
$$;
revoke all on function public.admin_dashboard() from public, anon;
grant execute on function public.admin_dashboard() to authenticated;
