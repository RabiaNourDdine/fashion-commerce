-- Catalog read contract v1: only published data, no stock counts, filters, search, storage policies.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

-- Isolate from rows other test runs left in a local database (rolled back at the end).
update public.products set status = 'archived' where status <> 'archived';
update public.categories set is_active = false;

insert into public.categories (id, slug) values
  ('10000000-0000-0000-0000-000000000001', 'women'),
  ('10000000-0000-0000-0000-000000000002', 'dresses');
update public.categories set parent_id = '10000000-0000-0000-0000-000000000001' where id = '10000000-0000-0000-0000-000000000002';
insert into public.category_translations (category_id, locale, name) values
  ('10000000-0000-0000-0000-000000000001', 'ar', 'نساء'), ('10000000-0000-0000-0000-000000000001', 'en', 'Women');
insert into public.products (id, slug, gender, primary_category_id, base_price_minor) values
  ('20000000-0000-0000-0000-000000000001', 'silk-dress', 'women', '10000000-0000-0000-0000-000000000002', 800000),
  ('20000000-0000-0000-0000-000000000002', 'wool-coat', 'women', '10000000-0000-0000-0000-000000000001', 1200000),
  ('20000000-0000-0000-0000-000000000003', 'draft-item', 'men', '10000000-0000-0000-0000-000000000001', 100000);
insert into public.product_translations (product_id, locale, name) values
  ('20000000-0000-0000-0000-000000000001', 'ar', 'فستان حرير'), ('20000000-0000-0000-0000-000000000001', 'en', 'Silk dress'),
  ('20000000-0000-0000-0000-000000000002', 'ar', 'معطف صوف'), ('20000000-0000-0000-0000-000000000002', 'en', 'Wool coat'),
  ('20000000-0000-0000-0000-000000000003', 'ar', 'مسودة');
update public.products set status = 'published'
  where id in ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002');
insert into public.product_options (product_id, option_type_id, position)
  select '20000000-0000-0000-0000-000000000001', id, 1 from public.option_types where key = 'size';
insert into public.product_variants (id, product_id, sku, price_override_minor) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'DRESS-S', null),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'DRESS-M', 850000),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', 'COAT-M', null),
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000003', 'DRAFT-1', null);
insert into public.variant_option_values (variant_id, option_type_id, option_value_id)
  select '30000000-0000-0000-0000-000000000001', ov.option_type_id, ov.id from public.option_values ov
  join public.option_types ot on ot.id = ov.option_type_id where ot.key = 'size' and ov.code = 's';
insert into public.variant_option_values (variant_id, option_type_id, option_value_id)
  select '30000000-0000-0000-0000-000000000002', ov.option_type_id, ov.id from public.option_values ov
  join public.option_types ot on ot.id = ov.option_type_id where ot.key = 'size' and ov.code = 'm';
select private.apply_movement('30000000-0000-0000-0000-000000000001', private.default_location(), 'receipt', 10, 0, 0, 0, 'test', 'receipt', null);
select private.apply_movement('30000000-0000-0000-0000-000000000002', private.default_location(), 'receipt', 1, 0, 0, 0, 'test', 'receipt', null);
insert into private.variant_costs (variant_id, unit_cost_minor) values ('30000000-0000-0000-0000-000000000001', 312347);

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select * from public.products $$, '42501', null, 'anon cannot read the products table directly');
select is((public.catalog_v1_products() ->> 'total')::int, 2, 'listing shows only published products');
select is((public.catalog_v1_products(p_category_slug => 'women') ->> 'total')::int, 2, 'parent category includes child categories');
select is((public.catalog_v1_products(p_category_slug => 'dresses') ->> 'total')::int, 1, 'child category filter');
select is((public.catalog_v1_products(p_gender => 'men') ->> 'total')::int, 0, 'gender filter');
select is(public.catalog_v1_products(p_sort => 'price_asc') -> 'items' -> 0 ->> 'slug', 'silk-dress', 'sort by price ascending');
select is(public.catalog_v1_products(p_sort => 'price_desc') -> 'items' -> 0 ->> 'slug', 'wool-coat', 'sort by price descending');
select is((public.catalog_v1_products(p_limit => 1, p_offset => 1) -> 'items' -> 0 ->> 'slug') is not null, true, 'pagination');
select is((public.catalog_v1_products(p_query => 'silk', p_locale => 'en') ->> 'total')::int, 1, 'search in English');
select is((public.catalog_v1_products(p_query => 'حرير') ->> 'total')::int, 1, 'search in Arabic');
select throws_ok($$ select public.catalog_v1_products(p_sort => 'cost') $$, 'P0001', 'invalid_request: unknown sort', 'unknown sort refused');
select is(public.catalog_v1_product('silk-dress', 'en') ->> 'name', 'Silk dress', 'detail in English');
select is(public.catalog_v1_product('silk-dress', 'xx') ->> 'name', 'فستان حرير', 'unknown locale falls back to Arabic');
select is(public.catalog_v1_product('draft-item'), null, 'draft product is not served');
select is((select jsonb_agg(v ->> 'stock_state' order by v ->> 'sku') from jsonb_array_elements(public.catalog_v1_product('silk-dress') -> 'variants') v),
  '["low_stock", "in_stock"]'::jsonb, 'variants carry a stock state, not a count');
select ok(public.catalog_v1_product('silk-dress')::text !~ '(on_hand|reserved|available"|cost|312347|supplier)',
  'detail exposes no stock counts, costs or supplier data');
select is(jsonb_array_length(public.catalog_v1_categories('en')), 2, 'categories listed');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('product-media', 'x.jpg') $$, '42501', null,
  'anon cannot upload product media');
reset role;

select * from finish();
rollback;
