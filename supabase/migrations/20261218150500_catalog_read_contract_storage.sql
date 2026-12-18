-- =============================================================================
-- 0006 Catalog read contract v1 (ADR-12) and product-media storage.
-- Clients (web, Android) never read catalog tables directly: they call these
-- versioned functions, which return only published data and never exact stock
-- counts, costs or supplier data. A breaking change ships as catalog_v2_*.
-- =============================================================================

create or replace function private.pick_locale(p_locale text)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select code from public.locales where code = p_locale and is_enabled),
    (select code from public.locales where is_default));
$$;

create or replace function private.stock_state(p_variant_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when coalesce(il.available, 0) <= 0 then 'out_of_stock'
    when il.available <= il.low_stock_threshold then 'low_stock'
    else 'in_stock' end
  from (select 1) one
  left join public.inventory_levels il on il.variant_id = p_variant_id and il.location_id = private.default_location();
$$;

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

-- Categories (flat list with parent ids; the client builds the tree).
create or replace function public.catalog_v1_categories(p_locale text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  with l as (select private.pick_locale(p_locale) as code)
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'parent_id', c.parent_id, 'slug', c.slug, 'position', c.position,
      'name', coalesce(t.name, td.name)) order by c.parent_id nulls first, c.position, c.slug), '[]'::jsonb)
  from public.categories c
  cross join l
  left join public.category_translations t on t.category_id = c.id and t.locale = l.code
  left join public.category_translations td on td.category_id = c.id
    and td.locale = (select code from public.locales where is_default)
  where c.is_active;
$$;

-- Product listing with filters, search, sorting and pagination.
create or replace function public.catalog_v1_products(
  p_locale text default null,
  p_category_slug text default null,
  p_gender text default null,
  p_query text default null,
  p_sort text default 'newest',
  p_limit integer default 24,
  p_offset integer default 0
)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_locale text := private.pick_locale(p_locale);
  v_limit integer := least(greatest(coalesce(p_limit, 24), 1), 60);
  v_offset integer := least(greatest(coalesce(p_offset, 0), 0), 10000);
  v_query text := nullif(trim(left(p_query, 100)), '');
  v_total integer;
  v_items jsonb;
begin
  if p_sort not in ('newest', 'price_asc', 'price_desc', 'relevance') then
    raise exception using errcode = 'P0001', message = 'invalid_request: unknown sort';
  end if;

  with hits as (
    select p.id as product_id,
           (select min(coalesce(v.price_override_minor, p.base_price_minor)) from public.product_variants v
            where v.product_id = p.id and v.status = 'active') as price,
           p.published_at,
           case when v_query is null then 0
                else (select max(extensions.similarity(t.name, v_query)) from public.product_translations t
                      where t.product_id = p.id) end as rank
    from public.products p
    where p.status = 'published'
      and exists (select 1 from public.product_variants v where v.product_id = p.id and v.status = 'active')
      and (p_gender is null or p.gender::text = p_gender or (p.gender::text = 'unisex' and p_gender in ('men', 'women')))
      and (p_category_slug is null or exists (
            with recursive tree as (
              select c.id from public.categories c where c.slug = p_category_slug and c.is_active
              union all
              select c.id from public.categories c join tree on c.parent_id = tree.id where c.is_active)
            select 1 from tree
            where tree.id = p.primary_category_id
               or exists (select 1 from public.product_categories pc where pc.product_id = p.id and pc.category_id = tree.id)))
      and (v_query is null or exists (
            select 1 from public.product_translations t where t.product_id = p.id
            and (t.search_vector @@ plainto_tsquery('simple', v_query)
                 or t.name operator(extensions.%) v_query
                 or t.name ilike '%' || replace(replace(replace(v_query, '\', ''), '%', ''), '_', '') || '%')))
  ),
  page as (
    select h.*, row_number() over (order by
        case when p_sort = 'price_asc' then h.price end asc,
        case when p_sort = 'price_desc' then h.price end desc,
        case when p_sort = 'relevance' then h.rank end desc,
        h.published_at desc, h.product_id) as n
    from hits h
  )
  select (select count(*) from hits),
         coalesce((select jsonb_agg(private.product_card(pg.product_id, v_locale) order by pg.n)
                   from page pg where pg.n > v_offset and pg.n <= v_offset + v_limit), '[]'::jsonb)
  into v_total, v_items;

  return jsonb_build_object('items', v_items, 'total', v_total, 'limit', v_limit, 'offset', v_offset, 'locale', v_locale);
end;
$$;

-- Product detail: options, variants with a stock state (never a count), media.
create or replace function public.catalog_v1_product(p_slug text, p_locale text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  with l as (select private.pick_locale(p_locale) as code),
  p as (select * from public.products where slug = p_slug and status = 'published')
  select private.product_card(p.id, l.code) || jsonb_build_object(
    'short_description', coalesce(t.short_description, td.short_description),
    'description', coalesce(t.description, td.description),
    'seo_title', coalesce(t.seo_title, td.seo_title),
    'seo_description', coalesce(t.seo_description, td.seo_description),
    'brand', (select jsonb_build_object('slug', b.slug, 'name', b.name) from public.brands b where b.id = p.brand_id and b.is_active),
    'category', (select jsonb_build_object('slug', c.slug, 'name', coalesce(ct.name, c.slug))
                 from public.categories c
                 left join public.category_translations ct on ct.category_id = c.id and ct.locale = l.code
                 where c.id = p.primary_category_id),
    'options', (select coalesce(jsonb_agg(jsonb_build_object(
                  'type', ot.key, 'position', po.position, 'label', private.localized(ot.labels, l.code),
                  'values', (select coalesce(jsonb_agg(distinct jsonb_build_object('code', ov.code,
                               'label', private.localized(ov.labels, l.code), 'position', ov.position)), '[]'::jsonb)
                             from public.variant_option_values vov
                             join public.option_values ov on ov.id = vov.option_value_id
                             join public.product_variants v on v.id = vov.variant_id and v.status = 'active'
                             where v.product_id = p.id and vov.option_type_id = ot.id)
                ) order by po.position), '[]'::jsonb)
                from public.product_options po join public.option_types ot on ot.id = po.option_type_id
                where po.product_id = p.id),
    'variants', (select coalesce(jsonb_agg(jsonb_build_object(
                   'id', v.id, 'sku', v.sku,
                   'price_minor', coalesce(v.price_override_minor, p.base_price_minor),
                   'stock_state', private.stock_state(v.id),
                   'options', (select coalesce(jsonb_object_agg(ot.key, ov.code), '{}'::jsonb)
                               from public.variant_option_values vov
                               join public.option_types ot on ot.id = vov.option_type_id
                               join public.option_values ov on ov.id = vov.option_value_id
                               where vov.variant_id = v.id)
                 ) order by v.position, v.sku), '[]'::jsonb)
                 from public.product_variants v where v.product_id = p.id and v.status = 'active'),
    'media', (select coalesce(jsonb_agg(jsonb_build_object(
                'path', m.storage_path, 'alt', coalesce(m.alt ->> l.code, m.alt ->> 'ar'),
                'width', m.width, 'height', m.height, 'variant_id', m.variant_id,
                'option_value', (select ov.code from public.option_values ov where ov.id = m.option_value_id)
              ) order by m.position), '[]'::jsonb)
              from public.product_media m where m.product_id = p.id)
  )
  from p cross join l
  left join public.product_translations t on t.product_id = p.id and t.locale = l.code
  left join public.product_translations td on td.product_id = p.id
    and td.locale = (select code from public.locales where is_default);
$$;

-- Delivery options for a wilaya (shown before checkout).
create or replace function public.catalog_v1_shipping_options(p_region_id smallint, p_locale text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'method', sm.code, 'label', private.localized(sm.labels, private.pick_locale(p_locale)),
      'requires_pickup_point', sm.requires_pickup_point,
      'price_minor', sr.price_minor, 'free_over_minor', sr.free_over_minor, 'currency', sr.currency,
      'est_days_min', sr.est_days_min, 'est_days_max', sr.est_days_max,
      'pickup_points', case when sm.requires_pickup_point then (
        select coalesce(jsonb_agg(jsonb_build_object('id', pp.id, 'name', pp.name, 'address', pp.address,
                 'municipality_id', pp.municipality_id) order by pp.name), '[]'::jsonb)
        from public.pickup_points pp where pp.region_id = p_region_id and pp.is_active) end
    ) order by sm.position), '[]'::jsonb)
  from public.shipping_zone_regions szr
  join public.shipping_zones z on z.id = szr.zone_id and z.is_active
  join public.shipping_rates sr on sr.zone_id = z.id and sr.is_active
    and sr.valid_from <= now() and (sr.valid_to is null or sr.valid_to > now())
  join public.shipping_methods sm on sm.id = sr.method_id and sm.is_active
  where szr.region_id = p_region_id;
$$;

grant execute on function public.catalog_v1_categories(text) to anon, authenticated;
grant execute on function public.catalog_v1_products(text, text, text, text, text, integer, integer) to anon, authenticated;
grant execute on function public.catalog_v1_product(text, text) to anon, authenticated;
grant execute on function public.catalog_v1_shipping_options(smallint, text) to anon, authenticated;

-- Product media bucket: public read (images are public anyway), staff-only write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media', 'product-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy product_media_staff_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-media' and private.has_permission('catalog.edit'));
create policy product_media_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'product-media' and private.has_permission('catalog.edit'))
  with check (bucket_id = 'product-media' and private.has_permission('catalog.edit'));
create policy product_media_staff_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and private.has_permission('catalog.delete'));
