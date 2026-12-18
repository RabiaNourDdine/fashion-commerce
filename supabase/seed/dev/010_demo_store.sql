-- =============================================================================
-- DEMO DATA — local development only (supabase/config.jsonc loads seed/dev on
-- `supabase db reset`). Never load into staging or production.
-- Everything here is an example: products, prices, delivery fees, pickup offices,
-- accounts and orders. The store and the admin show a "demo data" banner while
-- the setting `store.demo_data` is true.
-- =============================================================================

insert into public.store_settings (key, value, is_public, description)
values ('store.demo_data', 'true', true, 'Demo data is loaded: show a banner in the store and the admin')
on conflict (key) do update set value = excluded.value;

-- Accounts (local passwords, documented in docs/LOCAL_DEVELOPMENT.md) -------------
create or replace function pg_temp.demo_user(p_id uuid, p_email text, p_password text, p_name text)
returns void language plpgsql as $$
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current,
    phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p_name), now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), p_id, p_id::text, 'email',
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true), now(), now(), now());
end;
$$;

select pg_temp.demo_user('d0000000-0000-4000-8000-000000000001', 'owner@demo.local', 'Demo-Owner-2026!', 'Demo owner');
select pg_temp.demo_user('d0000000-0000-4000-8000-000000000002', 'customer@demo.local', 'Demo-Customer-2026!', 'Amina Benali');
select private.bootstrap_owner('d0000000-0000-4000-8000-000000000001', 'Demo owner');

-- Colours used by demo products (the starter dictionary has five) ---------------------
insert into public.option_values (option_type_id, code, labels, swatch_hex, position)
select t.id, v.code, v.labels::jsonb, v.hex, v.pos
from public.option_types t
join (values
  ('olive', '{"ar":"زيتي","en":"Olive"}', '#6B6B3A', 6),
  ('terracotta', '{"ar":"آجري","en":"Terracotta"}', '#A65A3D', 7),
  ('indigo', '{"ar":"نيلي","en":"Indigo"}', '#2E3A6B', 8),
  ('sand', '{"ar":"رملي","en":"Sand"}', '#C9B48E', 9)
) as v(code, labels, hex, pos) on t.key = 'color'
on conflict do nothing;

-- Categories -------------------------------------------------------------------------
insert into public.categories (slug, position) values
  ('dresses', 1), ('tops', 2), ('shirts', 3), ('knitwear', 4), ('trousers', 5), ('outerwear', 6), ('shoes', 7);
insert into public.category_translations (category_id, locale, name)
select c.id, v.locale, v.name
from public.categories c
join (values
  ('dresses', 'ar', 'فساتين'), ('dresses', 'en', 'Dresses'),
  ('tops', 'ar', 'بلوزات'), ('tops', 'en', 'Tops'),
  ('shirts', 'ar', 'قمصان'), ('shirts', 'en', 'Shirts'),
  ('knitwear', 'ar', 'تريكو'), ('knitwear', 'en', 'Knitwear'),
  ('trousers', 'ar', 'سراويل'), ('trousers', 'en', 'Trousers'),
  ('outerwear', 'ar', 'معاطف وجاكيتات'), ('outerwear', 'en', 'Coats and jackets'),
  ('shoes', 'ar', 'أحذية'), ('shoes', 'en', 'Shoes')
) as v(slug, locale, name) on v.slug = c.slug;

insert into public.collections (slug, position) values ('new-season', 1);
insert into public.collection_translations (collection_id, locale, name, description)
select id, 'ar', 'الموسم الجديد', 'قطع مختارة لهذا الموسم' from public.collections where slug = 'new-season'
union all
select id, 'en', 'New season', 'Pieces picked for this season' from public.collections where slug = 'new-season';

-- Products: one colour, several sizes, stock received through the inventory ledger ----
create or replace function pg_temp.demo_product(
  p_slug text, p_gender text, p_category text, p_price bigint, p_compare bigint,
  p_name_ar text, p_name_en text, p_desc_ar text, p_desc_en text,
  p_colour text, p_sizes text[], p_stock integer[], p_new boolean, p_featured boolean
) returns void language plpgsql as $$
declare
  v_product uuid;
  v_size_type uuid := (select id from public.option_types where key = 'size');
  v_colour_type uuid := (select id from public.option_types where key = 'color');
  v_colour uuid := (select id from public.option_values where option_type_id = v_colour_type and code = p_colour);
  v_variant uuid;
  i integer;
begin
  insert into public.products (slug, gender, primary_category_id, base_price_minor, compare_at_price_minor,
                               is_new_arrival, is_featured, status)
  values (p_slug, p_gender::public.product_gender, (select id from public.categories where slug = p_category),
          p_price, p_compare, p_new, p_featured, 'draft')
  returning id into v_product;
  insert into public.product_translations (product_id, locale, name, short_description, description) values
    (v_product, 'ar', p_name_ar, p_desc_ar, p_desc_ar || E'\n\nمنتج تجريبي: الصور والأسعار أمثلة.'),
    (v_product, 'en', p_name_en, p_desc_en, p_desc_en || E'\n\nDemo product: pictures and prices are examples.');
  insert into public.product_categories (product_id, category_id)
  select v_product, id from public.categories where slug = p_category;
  insert into public.product_options (product_id, option_type_id, position) values
    (v_product, v_size_type, 1), (v_product, v_colour_type, 2);
  for i in 1 .. array_length(p_sizes, 1) loop
    insert into public.product_variants (product_id, sku, position)
    values (v_product, 'DEMO-' || upper(replace(p_slug, '-', '')) || '-' || upper(p_sizes[i]), i)
    returning id into v_variant;
    insert into public.variant_option_values (variant_id, option_type_id, option_value_id) values
      (v_variant, v_size_type, (select id from public.option_values where option_type_id = v_size_type and code = p_sizes[i])),
      (v_variant, v_colour_type, v_colour);
    if p_stock[i] > 0 then
      perform private.apply_movement(v_variant, private.default_location(), 'receipt', p_stock[i], 0, 0, 0,
        'Demo stock (seed)', 'receipt', null, (p_price * 45 / 100));
      insert into private.variant_costs (variant_id, unit_cost_minor) values (v_variant, p_price * 45 / 100);
    end if;
  end loop;
  update public.products set status = 'published' where id = v_product;
end;
$$;

select pg_temp.demo_product('linen-shirt-dress', 'women', 'dresses', 890000, null,
  'فستان قميص من الكتان', 'Linen shirt dress', 'فستان واسع بأزرار وحزام، كتان خفيف.',
  'Relaxed button-through dress with a belt, in light linen.', 'sand', array['s','m','l','xl'], array[4,6,0,3], true, true);
select pg_temp.demo_product('pleated-midi-dress', 'women', 'dresses', 1150000, 1390000,
  'فستان ميدي بثنيات', 'Pleated midi dress', 'فستان طويل بثنيات ناعمة وأكمام طويلة.',
  'Long-sleeved midi dress with soft pleats.', 'terracotta', array['s','m','l'], array[2,1,2], false, true);
select pg_temp.demo_product('embroidered-blouse', 'women', 'tops', 520000, null,
  'بلوزة مطرزة', 'Embroidered blouse', 'بلوزة قطنية بتطريز على الياقة.',
  'Cotton blouse with an embroidered collar.', 'white', array['xs','s','m','l'], array[5,8,8,2], true, false);
select pg_temp.demo_product('wrap-top', 'women', 'tops', 450000, 560000,
  'بلوزة ملفوفة', 'Wrap top', 'بلوزة ملفوفة من الفسكوز.',
  'Viscose wrap top.', 'olive', array['s','m','l'], array[3,0,4], false, false);
select pg_temp.demo_product('wool-wrap-coat', 'women', 'outerwear', 2450000, null,
  'معطف صوف ملفوف', 'Wool wrap coat', 'معطف طويل من مزيج الصوف بحزام.',
  'Long belted coat in a wool blend.', 'beige', array['s','m','l'], array[2,3,1], true, true);
select pg_temp.demo_product('wide-leg-trousers', 'women', 'trousers', 640000, null,
  'سروال واسع', 'Wide-leg trousers', 'سروال واسع بخصر عالٍ.',
  'High-waisted wide-leg trousers.', 'black', array['xs','s','m','l','xl'], array[3,5,5,4,2], false, false);
select pg_temp.demo_product('oxford-shirt', 'men', 'shirts', 480000, null,
  'قميص أكسفورد', 'Oxford shirt', 'قميص قطني كلاسيكي بياقة بأزرار.',
  'Classic cotton shirt with a button-down collar.', 'white', array['s','m','l','xl','xxl'], array[6,10,10,6,3], false, true);
select pg_temp.demo_product('linen-overshirt', 'men', 'shirts', 590000, 720000,
  'قميص كتان خارجي', 'Linen overshirt', 'قميص كتان سميك بجيبين.',
  'Heavy linen overshirt with two pockets.', 'olive', array['m','l','xl'], array[2,2,1], true, false);
select pg_temp.demo_product('merino-crewneck', 'men', 'knitwear', 760000, null,
  'كنزة ميرينو', 'Merino crewneck', 'كنزة خفيفة من صوف الميرينو.',
  'Lightweight merino wool sweater.', 'navy', array['s','m','l','xl'], array[4,6,6,3], true, false);
select pg_temp.demo_product('pleated-chinos', 'men', 'trousers', 560000, null,
  'سروال شينو بثنيات', 'Pleated chinos', 'سروال قطني بثنية أمامية.',
  'Cotton trousers with a front pleat.', 'sand', array['s','m','l','xl'], array[5,7,7,4], false, false);
select pg_temp.demo_product('field-jacket', 'men', 'outerwear', 1690000, null,
  'جاكيت ميداني', 'Field jacket', 'جاكيت قطني بأربعة جيوب.',
  'Cotton field jacket with four pockets.', 'olive', array['m','l','xl'], array[2,3,2], false, true);
select pg_temp.demo_product('suede-loafers', 'men', 'shoes', 1290000, null,
  'حذاء لوفر من الشمواه', 'Suede loafers', 'حذاء لوفر جلدي بنعل مريح.',
  'Suede loafers with a cushioned sole.', 'terracotta', array['eu-40','eu-41','eu-42','eu-43','eu-44'], array[1,2,3,2,0], false, false);

insert into public.collection_products (collection_id, product_id, position)
select (select id from public.collections where slug = 'new-season'), id, row_number() over (order by slug)
from public.products where is_new_arrival;

-- Delivery: two demo zones, home delivery and stop desk -----------------------------
insert into public.shipping_zones (code, name) values ('demo-north', 'DEMO — North'), ('demo-south', 'DEMO — South');
insert into public.shipping_zone_regions (zone_id, region_id)
select case when r.code in ('01','08','11','30','33','37','39','47','49','50','51','52','53','54','55','56','57','58')
            then (select id from public.shipping_zones where code = 'demo-south')
            else (select id from public.shipping_zones where code = 'demo-north') end, r.id
from public.regions r where r.country_code = 'DZ';
insert into public.shipping_rates (zone_id, method_id, price_minor, free_over_minor, est_days_min, est_days_max)
select z.id, m.id, v.price, v.free_over, v.dmin, v.dmax
from (values
  ('demo-north', 'home', 60000, 1500000, 1, 3), ('demo-north', 'stop_desk', 40000, 1500000, 1, 3),
  ('demo-south', 'home', 120000, null, 3, 7), ('demo-south', 'stop_desk', 80000, null, 3, 6)
) as v(zone, method, price, free_over, dmin, dmax)
join public.shipping_zones z on z.code = v.zone
join public.shipping_methods m on m.code = v.method;
-- One demo pickup office per wilaya, in its first commune.
insert into public.pickup_points (region_id, municipality_id, name, address)
select r.id, m.id, 'مكتب تجريبي — ' || r.name_ar, 'عنوان تجريبي، ' || m.name_ar
from public.regions r
join lateral (select id, name_ar from public.municipalities where region_id = r.id order by id limit 1) m on true;

-- Promotions ------------------------------------------------------------------------
insert into public.coupons (code, kind, percent_bps, min_order_minor) values ('DEMO10', 'percentage', 1000, 500000);

-- Orders: placed through the real checkout function, as a guest and as the demo customer.
create or replace function pg_temp.as_user(p_uid uuid, p_anonymous boolean, p_aal text default 'aal1')
returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', p_uid, 'role', 'authenticated',
    'is_anonymous', p_anonymous, 'aal', p_aal)::text, true);
$$;

create or replace function pg_temp.demo_order(
  p_uid uuid, p_anonymous boolean, p_name text, p_phone text, p_region_code text,
  p_lines jsonb, p_method text
) returns uuid language plpgsql as $$
declare
  v_region public.regions := (select r from public.regions r where r.code = p_region_code);
  v_items jsonb := (select jsonb_agg(jsonb_build_object('variant_id', v.id, 'quantity', (l ->> 'qty')::int))
                    from jsonb_array_elements(p_lines) l join public.product_variants v on v.sku = l ->> 'sku');
  v_request jsonb;
  v_quote jsonb;
  v_result jsonb;
begin
  perform pg_temp.as_user(p_uid, p_anonymous);
  v_request := jsonb_build_object(
    'locale', 'ar', 'channel', 'web', 'items', v_items,
    'contact', jsonb_build_object('full_name', p_name, 'phone', p_phone),
    'address', jsonb_build_object('region_id', v_region.id,
      'municipality_id', (select id from public.municipalities where region_id = v_region.id order by id limit 1),
      'address_line', 'عنوان تجريبي'),
    'shipping_method', p_method,
    'pickup_point_id', case when p_method = 'stop_desk'
      then (select id from public.pickup_points where region_id = v_region.id limit 1) end);
  v_quote := public.checkout_quote(v_request);
  v_result := public.checkout_place_order(v_request || jsonb_build_object(
    'idempotency_key', gen_random_uuid(), 'expected_total_minor', v_quote -> 'total_minor'));
  return (v_result ->> 'order_id')::uuid;
end;
$$;

do $$
declare
  v_guest1 uuid := 'd0000000-0000-4000-8000-0000000000a1';
  v_guest2 uuid := 'd0000000-0000-4000-8000-0000000000a2';
  v_owner uuid := 'd0000000-0000-4000-8000-000000000001';
  v_order uuid;
begin
  insert into auth.users (instance_id, id, aud, role, is_anonymous, created_at, updated_at)
  values ('00000000-0000-0000-0000-000000000000', v_guest1, 'authenticated', 'authenticated', true, now(), now()),
         ('00000000-0000-0000-0000-000000000000', v_guest2, 'authenticated', 'authenticated', true, now(), now());

  -- Waiting for the confirmation call.
  perform pg_temp.demo_order(v_guest1, true, 'Yacine Mansouri', '+213661234501', '31',
    '[{"sku":"DEMO-OXFORDSHIRT-M","qty":2}]', 'home');
  -- The demo customer's order, confirmed by the owner.
  v_order := pg_temp.demo_order('d0000000-0000-4000-8000-000000000002', false, 'Amina Benali', '+213551234502', '16',
    '[{"sku":"DEMO-LINENSHIRTDRESS-M","qty":1},{"sku":"DEMO-EMBROIDEREDBLOUSE-S","qty":1}]', 'home');
  perform pg_temp.as_user(v_owner, false, 'aal2');
  perform public.order_transition(v_order, 'confirmed', 'Demo: confirmed by phone');
  -- Shipped to the stop desk.
  v_order := pg_temp.demo_order(v_guest2, true, 'Nadia Boukhari', '+213771234503', '25',
    '[{"sku":"DEMO-WOOLWRAPCOAT-M","qty":1}]', 'stop_desk');
  perform pg_temp.as_user(v_owner, false, 'aal2');
  perform public.order_transition(v_order, 'confirmed', 'Demo: confirmed by phone');
  perform public.order_transition(v_order, 'preparing', null);
  perform public.order_transition(v_order, 'shipped', null);
  perform set_config('request.jwt.claims', '', true);
end;
$$;
