-- Checkout, pricing, idempotency, inventory effects and order transitions.
-- Runs inside one transaction that is rolled back: fixtures never persist.
begin;
create extension if not exists pgtap with schema extensions;
select plan(42);

-- Fixtures ---------------------------------------------------------------------------
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'guest@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000f1', 'staff@test.local', 'authenticated', 'authenticated');
insert into public.staff_members (user_id, full_name) values ('00000000-0000-0000-0000-0000000000f1', 'Order Manager');
insert into public.staff_roles (user_id, role_id)
  select '00000000-0000-0000-0000-0000000000f1', id from public.roles where key = 'order_manager';

insert into public.categories (id, slug) values ('10000000-0000-0000-0000-000000000001', 'shirts');
insert into public.products (id, slug, gender, primary_category_id, base_price_minor, compare_at_price_minor) values
  ('20000000-0000-0000-0000-000000000001', 'linen-shirt', 'men', '10000000-0000-0000-0000-000000000001', 450000, null),
  ('20000000-0000-0000-0000-000000000002', 'sale-dress', 'women', '10000000-0000-0000-0000-000000000001', 300000, 500000);
insert into public.product_translations (product_id, locale, name) values
  ('20000000-0000-0000-0000-000000000001', 'ar', 'قميص كتان'),
  ('20000000-0000-0000-0000-000000000002', 'ar', 'فستان');
update public.products set status = 'published' where id::text like '20000000-%';
insert into public.product_variants (id, product_id, sku) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'SHIRT-M'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'DRESS-S');
select private.apply_movement('30000000-0000-0000-0000-000000000001', private.default_location(), 'receipt', 5, 0, 0, 0, 'test', 'receipt', null);
select private.apply_movement('30000000-0000-0000-0000-000000000002', private.default_location(), 'receipt', 3, 0, 0, 0, 'test', 'receipt', null);
insert into private.variant_costs (variant_id, unit_cost_minor) values ('30000000-0000-0000-0000-000000000001', 200000);

insert into public.shipping_zones (id, code, name) values ('40000000-0000-0000-0000-000000000001', 'north', 'North');
insert into public.shipping_zone_regions (zone_id, region_id) values ('40000000-0000-0000-0000-000000000001', 16);
insert into public.shipping_rates (zone_id, method_id, price_minor, free_over_minor)
  select '40000000-0000-0000-0000-000000000001', id, 50000, 1500000 from public.shipping_methods where code = 'home';
insert into public.coupons (code, kind, percent_bps) values ('TEN', 'percentage', 1000);

create temp table req as select jsonb_build_object(
  'idempotency_key', '50000000-0000-0000-0000-000000000001',
  'channel', 'web', 'locale', 'ar',
  'items', jsonb_build_array(jsonb_build_object('variant_id', '30000000-0000-0000-0000-000000000001', 'quantity', 2)),
  'contact', jsonb_build_object('full_name', 'Amina Test', 'phone', '+213551234567'),
  'address', jsonb_build_object('region_id', 16,
     'municipality_id', (select id from public.municipalities where region_id = 16 order by id limit 1),
     'address_line', '12 rue Test'),
  'shipping_method', 'home'
) as r;
grant select on req to authenticated, anon;

-- Quote (anon) -------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((public.checkout_quote((select r from req)) ->> 'subtotal_minor')::bigint, 900000::bigint, 'quote: subtotal = 2 x 4500 DZD');
select is((public.checkout_quote((select r from req)) ->> 'shipping_minor')::bigint, 50000::bigint, 'quote: home delivery fee from the zone rate');
select is((public.checkout_quote((select r from req)) ->> 'total_minor')::bigint, 950000::bigint, 'quote: total');
select is((public.checkout_quote((select r || '{"coupon_code":"ten"}' from req)) ->> 'discount_minor')::bigint, 90000::bigint,
  'quote: 10% coupon, case-insensitive code');
select is(public.checkout_quote((select jsonb_set(r, '{items,0,quantity}', '6') from req)) -> 'errors' -> 0 ->> 'code',
  'insufficient_stock', 'quote: more than available stock is reported');
select is(public.checkout_quote((select jsonb_set(r, '{items,0,quantity}', '11') from req)) -> 'errors' -> 0 ->> 'code',
  'quantity_limit', 'quote: per-line quantity limit (Q11)');
select is(public.checkout_quote((select jsonb_set(r, '{items}',
  '[{"variant_id":"30000000-0000-0000-0000-000000000002","quantity":1}]') || '{"coupon_code":"TEN"}' from req)) #>> '{coupon,reason}',
  'no_eligible_items', 'quote: coupon does not apply to sale items by default (Q15)');
select is(public.checkout_quote((select jsonb_set(r, '{address,region_id}', '1') from req)) -> 'errors' -> 0 ->> 'code',
  'shipping_unavailable', 'quote: wilaya without a delivery zone has no shipping');
select is(public.checkout_quote((select jsonb_set(r, '{items}', '[]') from req)) -> 'errors' -> 0 ->> 'code',
  'empty_cart', 'quote: empty cart');
select throws_ok($$ select public.checkout_place_order((select r from req)) $$, '42501', null,
  'anon (no session) cannot call place_order');
reset role;

-- Place order as an anonymous (guest) session ------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":true}';
select throws_ok($$ select public.checkout_place_order((select r from req)) $$, 'P0001', 'price_changed: the total changed; request a new quote',
  'place_order without the quoted total is refused');
select throws_ok($$ select public.checkout_place_order((select r || '{"expected_total_minor": 100}' from req)) $$, 'P0001',
  'price_changed: the total changed; request a new quote', 'place_order with a stale (client) total is refused');
select throws_ok($$ select public.checkout_place_order((select jsonb_set(r, '{contact,phone}', '"0551234567"') || '{"expected_total_minor":950000}' from req)) $$,
  'P0001', 'invalid_phone: expected an Algerian mobile in E.164 format', 'phone must be normalized E.164');

create temp table placed as select public.checkout_place_order((select r || '{"expected_total_minor":950000}' from req)) as o;
reset role;
grant select on placed to authenticated, anon;

select ok((select o ->> 'order_number' from placed) ~ '^FC-[0-9]{4}-[0-9]{6}$', 'order number format FC-YYYY-NNNNNN');
select is((select status::text from public.orders where id = (select (o ->> 'order_id')::uuid from placed)), 'pending', 'new order is pending');
select is((select total_minor from public.orders where id = (select (o ->> 'order_id')::uuid from placed)), 950000::bigint, 'stored total is the server total');
select is((select reserved from public.inventory_levels where variant_id = '30000000-0000-0000-0000-000000000001'), 2, 'stock reserved on placement');
select is((select on_hand from public.inventory_levels where variant_id = '30000000-0000-0000-0000-000000000001'), 5, 'on_hand unchanged until shipped');
select is((select count(*)::int from public.inventory_movements where reference_id = (select (o ->> 'order_id')::uuid from placed)), 1,
  'reservation written to the stock ledger');
select is((select unit_cost_minor from private.order_item_costs c join public.order_items i on i.id = c.order_item_id
           where i.order_id = (select (o ->> 'order_id')::uuid from placed)), 200000::bigint, 'cost captured at sale time (private)');
select is((select product_name from public.order_items where order_id = (select (o ->> 'order_id')::uuid from placed)), 'قميص كتان',
  'line keeps a product-name snapshot');
select is((select status from public.payments where order_id = (select (o ->> 'order_id')::uuid from placed)), 'pending', 'COD payment pending');
select is((select count(*)::int from private.outbox_messages where topic = 'order.placed'
  and payload ->> 'order_id' = (select o ->> 'order_id' from placed)), 1, 'order.placed written to the outbox');
select is((select user_id from public.customers where phone = '+213551234567'), null::uuid, 'guest customer is not linked to the anonymous user');

-- Idempotency
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":true}';
select is(public.checkout_place_order((select r || '{"expected_total_minor":950000}' from req)) ->> 'order_id',
  (select o ->> 'order_id' from placed), 'same idempotency key + same request returns the same order');
select throws_ok($$ select public.checkout_place_order((select jsonb_set(r, '{items,0,quantity}', '1') || '{"expected_total_minor":500000}' from req)) $$,
  'P0001', 'idempotency_conflict: this key was already used for a different request', 'same key + different request is refused');
select is((select count(*)::int from public.orders), 1, 'still exactly one order');
-- The guest sees their own order; another user does not.
select is((select count(*)::int from public.orders), 1, 'guest can read own order');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from public.orders), 0, 'another customer cannot read it');
select is((select count(*)::int from public.order_items), 0, 'another customer cannot read its lines');
select throws_ok($$ select public.order_transition((select (o ->> 'order_id')::uuid from placed), 'cancelled') $$, 'P0001', 'forbidden',
  'another customer cannot cancel it');

-- Staff: confirmation needs aal2 (MFA).
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated","aal":"aal1"}';
select throws_ok($$ select public.order_transition((select (o ->> 'order_id')::uuid from placed), 'confirmed') $$, 'P0001', 'forbidden',
  'staff without MFA (aal1) is treated as a customer and refused');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated","aal":"aal2"}';
select is(public.order_transition((select (o ->> 'order_id')::uuid from placed), 'confirmed') ->> 'status', 'confirmed', 'order manager confirms');
select throws_ok($$ select public.order_transition((select (o ->> 'order_id')::uuid from placed), 'delivered') $$, 'P0001',
  'invalid_transition: confirmed -> delivered', 'transitions follow the table (no skipping)');
select lives_ok($$ select public.order_transition((select (o ->> 'order_id')::uuid from placed), 'preparing') $$, 'confirmed -> preparing');
select lives_ok($$ select public.order_transition((select (o ->> 'order_id')::uuid from placed), 'shipped') $$, 'preparing -> shipped');
reset role;
select is((select (on_hand, reserved)::text from public.inventory_levels where variant_id = '30000000-0000-0000-0000-000000000001'), '(3,0)',
  'shipping commits the sale: on_hand and reserved both decrease');
set local role authenticated;
select lives_ok($$ select public.order_transition((select (o ->> 'order_id')::uuid from placed), 'delivered') $$, 'shipped -> delivered');
reset role;
select is((select payment_status::text from public.orders where id = (select (o ->> 'order_id')::uuid from placed)), 'paid',
  'COD marked paid at delivery');
select is((select count(*)::int from public.order_status_history where order_id = (select (o ->> 'order_id')::uuid from placed)), 5,
  'every change is in the status history');
select throws_ok($$ delete from public.order_status_history $$, 'P0001', null, 'status history is append-only');

-- Tracking by number + phone (anon)
set local role anon;
select is(public.order_track((select o ->> 'order_number' from placed), '+213551234567') ->> 'status', 'delivered', 'tracking with the right phone');
reset role;

select * from finish();
rollback;
